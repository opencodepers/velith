# 04. Memory model

Status: v0.1 had no user-visible heap allocation. v0.2 adds `List<T>`, which
allocates on the heap. v0.5 adds reference-counted ownership and a free-list
allocator in the WebAssembly back end, so Wasm strings, lists and heap
structs/enums are freed at scope end and their blocks are reused. v0.11 adds
reference-counted closures and function-value fields to the same Wasm heap;
v0.12 moves `web::on` closure references into the loader registry (one per
element and event) and replaces/drops the old closure on rebind;
enums are also ordinary struct fields and list elements. The C back end still
does not free heap memory (known limit). The automatic manager
below is the long-term design and is marked planned where not yet built.

## Principles

1. **Safe by default.** Safe Velith code cannot read freed memory, read past
   the end of a buffer, or use a null pointer.
2. **No pauses.** Memory is freed as soon as it is no longer used. There is
   no stop-the-world garbage collector.
3. **Explicit when it matters.** Low-level control (raw pointers, manual
   allocation) lives in `unsafe` blocks and in the C ABI layer.
4. **Predictable cost.** Copying and freeing are visible in the type and in
   the generated code.

## Values in v0.1

| Type | Representation | Copy or move |
| --- | --- | --- |
| `Int` | 64-bit signed integer in a register or on the stack | copy |
| `Float` | 64-bit IEEE value | copy |
| `Bool` | 1 byte | copy |
| `Unit` | no storage | copy |
| `String` | pointer to static, immutable UTF-8 bytes plus length | copy of the reference; the bytes never change |
| Struct | its fields, laid out in order | copy of every field |
| Enum | a tag plus a union of the variant payloads | copy |
| `List<T>` | handle (pointer) to a heap block: length, capacity, element size, data | copy of the handle; the data is shared |
| A string made by `str` | heap buffer owned by the runtime | copy of the reference |
| Function value `fn(...) -> T` | Wasm: reference-counted closure block (table index, env-drop index, captured slots); C: `Vel_Closure` (function pointer plus environment copy) | copy of the reference (Wasm retains; C copies the pointer) |

- Primitive values and structs have value semantics. Assignment copies the
  value.
- `List<T>` has reference semantics: copies share the elements. `push`
  changes the shared list.
- List indexing is bounds-checked at run time. A bad index stops the program
  with a message and exit code 1.
- **Wasm (v0.5):** each heap block has a 16-byte header before the payload
  pointer: refcount `i32` at `ptr-16`, block size at `ptr-12`, kind at
  `ptr-8`, free-list next at `ptr-4`. Every expression yields an owned
  reference; copying into a `var` or passing a handle retains; parameters
  are borrowed; callers release argument temps; locals release at scope end,
  on `break`/`continue` for scopes inside the loop and on `return` for all
  scopes; field assignment drops the old field. Structs and enums clone on
  copy; Strings and Lists retain (shared handles). `__vel_alloc` is a
  best-fit free-list allocator that splits blocks and grows linear memory
  with `memory.grow` only when nothing fits. A loop that allocates strings
  and lists 100000 times stays at 65536 bytes of Wasm memory. Closures use
  the same header: copying a function value retains the closure; dropping it
  releases each captured heap value through a per-target drop function and
  frees the block when the count reaches zero (v0.11).
- **Known limit (v0.5):** reference cycles (for example a struct that holds
  a list that holds that struct) are not freed in Wasm; a cycle collector
  is planned. The C back end still does not free list, string or heap
  struct/enum memory. In Wasm, linear memory itself never shrinks.
  Reference counting with a cycle collector is planned (phase 2/3); until
  it exists, list memory support is experimental.
- A `String` is immutable. Two variables can refer to the same string. No
  code can change it, so sharing is safe.
- v0.1 has no `null`. A function that may have no result will return
  `Option<T>` (planned, phase 2).
- v0.1 has no user heap allocation. There is nothing to free.

## Planned memory management (phase 2 and later)

Heap values (lists, strings built at run time, structs with heap fields,
closures, tensors) use **automatic reference counting (ARC) with a cycle
collector**:

- Each heap object has a reference count.
- Copying a reference adds one. Dropping a reference subtracts one. When the
  count reaches zero, the object is freed at once. This is deterministic and
  has no pause.
- Reference cycles (for example, two nodes that point to each other) are not
  freed by counting. A small cycle collector runs only when the program
  allocates, and only scans objects that can form cycles. Most programs never
  trigger it.
- Unique ownership is optimized: when the compiler can prove that a value has
  one owner, it moves the value instead of changing the count. This is the
  same idea as move semantics in Rust, but it is automatic.

Why not a tracing garbage collector: a tracing GC needs a stop-the-world
pause or a complex concurrent algorithm. Velith targets apps, games, maths
and AI, where pauses hurt. Reference counting gives short, predictable
pauses.

Why not manual `free`: manual memory management is the main source of
security bugs in C and C++. Velith keeps it out of safe code.

### Ownership and borrowing (planned, phase 2)

Safe code passes values by reference when it only reads them. The compiler
checks that no reference outlives its value and that no mutable reference
aliases another reference. The rules are checked at compile time and add no
run-time cost. The exact syntax is decided in phase 2 and recorded in
DECISIONS.md.

### `unsafe` (planned, phase 2)

An `unsafe` block allows raw pointers, manual allocation and calls to
unchecked functions. The compiler does not check memory safety inside it.
The standard library uses `unsafe` internally and wraps it in safe functions.

## C ABI and FFI memory rules

Velith calls C and C calls Velith through the C ABI (phase 2). The rules:

- `Int` maps to `int64_t`, `Float` to `double`, `Bool` to `bool` (1 byte),
  `Unit` to `void`.
- A `String` passed to C is a pointer to bytes plus a length. Velith strings
  are not null-terminated. A C function that needs a null-terminated string
  gets a copy, or the Velith side uses a C string type.
- Memory allocated by C is freed by C. Memory allocated by Velith is freed
  by Velith. A function that transfers ownership says so in its type.
- A C pointer that can be null is wrapped in `Option<Ptr<T>>`. A raw `Ptr<T>`
  is never null.
- Callbacks from C into Velith must not let a C-held reference outlive the
  Velith value. The FFI layer pins the value for the duration of the call.

## Memory safety guarantees

Safe Velith code guarantees:

- No use-after-free.
- No double free.
- No null pointer dereference.
- No out-of-bounds access on lists, strings and tensors (indexing is
  checked; an unchecked index needs `unsafe`).
- No data races (see [05-concurrency.md](05-concurrency.md)).

These guarantees are UNVERIFIED until the memory manager and its tests exist
in phase 2. The v0.1 core meets them trivially because it has no heap
allocation.
