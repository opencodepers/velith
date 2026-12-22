# 18. Native memory: reference counting, cycles and leak tests (v0.17)

Status: **implemented in v0.17** (D-0040). This chapter is the reference for
the C back end memory rules: what is freed, when, how cycles are collected,
what the leak harness measures, and what is still not freed. It replaces the
old v0.5 limit "the C back end does not free heap memory".

## Managed objects

The C runtime uses a small managed header at the start of every heap object:

| Field | Purpose |
| --- | --- |
| `refs` | Reference count. `-1` means immortal (static string literal). |
| `kind` | Object kind: string, list, map/set or closure. |
| `cls` | Drop, free-storage and trace callbacks for the object. |
| `prev`, `next` | Links in the global registry of live managed objects. |
| `trial`, `mark` | Scratch fields for the cycle collector. |

Strings are `const char*` values whose bytes start right after a `Vel_Obj`
header. Static string literals are static `Vel_Obj` + bytes objects with
`refs = -1`; they are never freed, never registered and require no
retain/release work. All runtime-created strings (concatenation, `str`,
`from_int`, `trim`, `split` parts, file reads, environment copies and so on)
are heap strings with `refs = 1`.

Lists, maps/sets and closures are pointer handles to headers that begin with
`Vel_Obj`. Their fields include per-type operations:

- `Vel_ListHeader`: element size, `const Vel_TypeOps* elem_ops`, length,
  capacity and data. The list owns one reference/value per element.
- `Vel_MapHeader` (used by `Map` and `Set`): key/value sizes, key and value
  type operations, dense key/value arrays and bucket array. The table owns
  its keys and values.
- `Vel_Closure`: target function pointer, `Vel_ClosureOps*` for the captured
  environment and inline captured fields. The environment owns its captured
  values.

`Vel_TypeOps` has four entries: size, clone, drop and trace. Primitives have
no clone/drop/trace callbacks and are copied with `memcpy`; `String`, list,
map/set and closure operations retain/release handles and visit their
objects; structs and enums get generated clone/drop/trace functions that walk
their fields or active variant payload. For example, cloning a struct with
two list fields retains each list handle (it does not deep-copy list
elements), and dropping it releases each field.

## Ownership rules in generated C

Every expression produces an **owned** value. The generated code follows the
same rules as the Wasm back end:

- Reading a variable clones a value (retains handles; deep-clones struct and
  enum fields) into a temporary.
- Parameters, captured variables and `match` bindings are **borrowed**. The
  function body clones a value when it copies it to a local, stores it,
  returns it or passes it on as an owned temporary.
- `let` moves the initializer result into the local; `assign` drops the old
  value then stores the new one; field assignment drops the old field then
  stores the new value.
- Function and closure call arguments are owned temporaries; the callee
  borrows them and the caller drops them after the call. A returned value is
  owned by the caller.
- Constructors (`struct` literals, enum variants, list literals, closure
  environments) take ownership of their field/element/capture values.
- `push`, `list.insert`, `map.insert`, `set.add` and other consuming
  operations transfer ownership into the container; container copies clone
  elements and keys; `pop`/`remove_at`/`map.remove` transfer an element out
  to the caller and drop keys that are not returned.
- Local variables and expression temporaries are dropped at the end of their
  block (in reverse creation order). `break` and `continue` drop every scope
  inside the loop; `return` drops all scopes of the function. The `?`
  operator and `return` run the same cleanup before leaving.
- Structs and enums have value semantics: copying deep-clones their fields,
  and dropping releases all fields of the active value. Recursive structs use
  a handle field (`List<Node>`, `Map<String, Node>`, a function) to break the
  type recursion; copying that handle retains it, so deep clone does not
  recurse into list/map elements.

Acyclic values are freed immediately when their last reference drops:
strings, lists, maps, sets, closures and their captured environments, enum
payloads, structs that hold any of those, and nested combinations of them.

## Cycle rule (C, v0.17)

Reference counting alone cannot free a cycle, for example a `Node` whose
`children: List<Node>` list contains a copy of that node. The C runtime uses
a **trial-deletion collector over the global managed-object registry**:

1. For every registered object, save `trial = refs` and clear `mark`.
2. Walk every object's trace children (list elements, map/set keys and
   values, closure captures, struct/enum fields) and subtract one from each
   child's `trial` for every internal reference edge.
3. Any object with `trial > 0` still has an external reference (a stack,
   local, parameter or borrowed-value reference counted in `refs`). Mark it
   live and propagate live marks to all trace children.
4. Every unmarked object is reachable only from other unmarked objects, so it
   is cyclic garbage. For each edge from a garbage object to a live object,
   decrement the live child's `refs` (the garbage's reference disappears).
5. Unregister and free all garbage objects without recursively dropping their
   garbage children. The group is freed in one pass; no child is touched
   twice.

Collection points are explicitly bounded and deterministic:

- Every block exit emits `vel_cycle_maybe_collect()`. It runs the collector
  only when allocations since the last collection reach the threshold
  (`1024`, or the current live object count when that is larger), so tight
  loops still collect cycles periodically without running the collector on
  every iteration.
- Function returns and loop bodies also call `vel_cycle_maybe_collect()` after
  their scope cleanup.
- The generated C `main` calls `vel_cycle_collect()` in full after the
  Velith entry function returns, before the process exits.

**Rule in plain words:** cyclic garbage is not freed by the drop that breaks
the last external reference, but it is freed at the next block/loop exit once
the allocation threshold has passed, and always before the program exits
normally. Reachable cycles are never freed (the mark phase keeps them and
their value stays readable). A long loop that creates and drops recursive
values therefore reaches a bounded peak and ends with zero live allocations;
it does not leak forever.

The C collector lives in the C runtime (v0.17). Since v0.19 the Wasm back
end has a generated trial-deletion collector with the same rule: object headers
carry a trial/mark field in the previously reserved header word, generated
`gc_trace`/`gc_visit`/`gc_free` dispatch walks structs, enums, lists, maps, sets
and closure captures by kind id, and `gc_maybe` runs at function entry and loop
headers after 1024 allocations. Marked reachable cycles stay alive; unmarked
cycles have their payload buffers and blocks returned to the free list.

## What is freed and what is not (C v0.17, Wasm v0.19)

Freed at their last drop (or by the cycle collector for cyclic garbage):

- Heap strings made at run time by concatenation, interpolation, `str`,
  `from_int`/`from_float`, `trim`, `upper`, `lower`, `replace`, `slice`,
  `char_at`, `from_codepoint`, `split` parts, `join`, `read_file`,
  `read_line`, `env`, `args`, `list_dir`, error messages and JSON parse
  helpers.
- Lists and their element buffers, including elements that are strings,
  structs, enums, closures or nested lists/maps/sets.
- Maps and sets, their dense key/value buffers, bucket arrays, keys and
  values, including replaced values and cleared entries.
- Closures, their captured environment and all heap values captured by it.
- Enum payloads and structs that hold heap values, via generated clone/drop/
  trace operations.
- Temporary raw buffers used by the runtime (for example file-read buffers
  and the sort key) are freed with `VEL_FREE` before the function returns.
- Cyclic garbage in the C back end (rule above).

Not freed / limits:

- Static string literals are immortal and occupy static storage for the
  lifetime of the process; they are not heap allocations and never leak.
- Cyclic garbage waits for the next collection point; it is not freed
  synchronously by the single drop that makes it unreachable.
- A native program stopped by a runtime error (`panic`, failed `assert`,
  division by zero, bad index, conversion error) exits immediately without
  running cleanup; the operating system reclaims the process memory. The
  leak harness only checks normal returns.
- The C library allocator may keep freed blocks cached for reuse; `free` is
  called for every live allocation. The runtime does not force memory back to
  the OS after every drop.
- Wasm linear memory itself never shrinks; freed blocks are reused from the
  free list. Wasm reference cycles are collected since v0.19 (see chapter 04
  and `compiler/tests/v019.test.ts`); host-created lists/maps are raw values
  outside the managed kind table, while host-created strings are stamped as
  strings.
- The cycle collector visits every live managed object at a collection point.
  The allocation threshold keeps this small in normal code; programs that
  keep very large live heaps and allocate in tight loops pay a proportional
  trace cost at collection points.

## Counting-allocator leak harness

`compiler/tests/leak_harness.ts` builds the generated C with
`-DVEL_COUNTING_ALLOC` and a small counting allocator linked into the binary.
The runtime sends every `VEL_ALLOC`, `VEL_CALLOC`, `VEL_REALLOC` and
`VEL_FREE` through the harness hooks. The harness records live allocation
count, live bytes, peak bytes and total allocations, and its driver renames
the generated entry to `vel_program_main` and calls it repeatedly (default 25
times). It **fails if live allocations or live bytes grow between
iterations or if anything is live after any iteration**, and also prints a
`SUMMARY` JSON line with peak and final live bytes.

`compiler/tests/v017.test.ts` is part of normal `npm test` (so a leak fails a
PR). It runs the harness over programs covering:

- strings, lists, maps and sets in loops;
- closures with captures, `map`/`filter`/`fold`, structs and enums with
  nested heap fields and field reassignment;
- recursive `List<Node>`, `Map<String, MNode>` and closure/list cycles over
  5,000 iterations, plus a reachable-cycle/garbage-to-live-edge case;
- `std/json` parse/serialize and the real `examples/todo` CLI (`list` with
  JSON file input, 20 repeated runs);
- a 1,000,000-iteration create/drop stress case (`String`, `List<String>`,
  `Map<String, Int>`), run once in the harness.

Measured on the v0.17 build (Linux x86_64, gcc `-O2 -std=c99 -fwrapv` with the
counting allocator): the 1,000,000-iteration stress case peaked at **432
bytes** live and ended at **0 live bytes / 0 live allocations**, with
8,000,000 total allocations; every other leak-harness program also ended at
0 live bytes and 0 live allocations across its repeated runs. The same test
run includes a C/Wasm parity check for ownership, maps/sets, closures, JSON
and enums/structs.

## Not in v0.17

- Wasm cycle collection (known limit).
- `unsafe`, raw pointers, manual allocation and the C ABI layer (phase 2).
- Shrinking Wasm linear memory.
- A configurable GC threshold exposed to user programs.

## Wasm cycle collection proof (v0.19)

`compiler/tests/v019.test.ts` builds a Wasm program that creates a `Node` with
a `String` field and a `List<Node>` field, pushes a clone of itself into that
list in a loop (a real struct/list reference cycle), and repeats 1,200 and
12,000 times. The module is instantiated directly and its memory page count is
checked: both runs end at 1 page with output `1`, so the heap stays flat. A
second test keeps one reachable cycle alive while allocating 3,000 garbage
cycles; after collection the live cycle still prints its tag, name and child
values on Wasm and matches C output. Each loop also drops its locals through
normal reference counting, so the test isolates cycles rather than ordinary
scopes.
