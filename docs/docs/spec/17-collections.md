# 17. Collections: Map and Set (v0.16)

Status: **implemented in v0.16** (D-0039). Works on both the C and Wasm back
ends. This chapter is the reference for `Map<K, V>` and `Set<T>`: creation,
methods, key rules, iteration order, memory behavior and diagnostics.

## Map and Set

`Map<K, V>` is a hash table from keys of type `K` to values of type `V`.
`Set<T>` is a hash table of keys of type `T` with no separate values; it is
built on the same table implementation. Both are built-in generic collection
types like `List<T>`:

- Create an empty map with `Map::new()` and an empty set with `Set::new()`.
  A type annotation (or another expected type, such as a parameter, return
  type, struct field or list element) fixes the type arguments:
  `let counts: Map<String, Int> = Map::new()`.
- `Map` and `Set` values are heap values with reference semantics, like
  `List<T>`. Assigning one to another variable, passing it to a function or
  returning it from a function shares the same table; changes through one
  name are visible through the other.
- They can be used wherever a type is usable: locals, parameters, return
  types, struct fields, list elements and function values. `Map` and `Set`
  are reserved type names and cannot be declared as user types.
- `Map` and `Set` support `==` and `!=` since v0.19: comparison is order-
  independent and deep on keys and values, and `hash` is defined for maps and
  sets. See **Equality, hash and user keys** below.

## Key types

Keys must be `String`, `Int`, `Float` or a struct type that declares
`fn (k: K) hash() -> Int` and `fn (k: K) eq(other: K) -> Bool` (for `Set<T>`,
the element type `T`). A different key type is E0328 with the found type in
the message and a help line:

```
error[E0328]: Map keys must be `String`, `Int` or `Float`, found `Bool`
 --> app.vel:2:16
  |
2 |     let m: Map<Bool, Int> = Map::new()
  |                ^^^
  = help: use a `String`, `Int` or `Float` key type; other types do not have a stable hash
```

- `String` keys compare by UTF-8 bytes and value. On Wasm the table hashes
  those UTF-8 bytes in place (v0.24 fixed the offset to skip the 4-byte length
  header) without copying the key.
- `Int` keys compare by 64-bit value.
- `Float` keys compare by 64-bit IEEE value (bit equality).
- `Bool`, `Unit`, lists, maps, sets, enums and function values are rejected
  with E0328. A struct without both `hash` and `eq` is also E0328, and the
  message names the missing method (for example `missing method `eq``) with a
  help line showing the two signatures. The convention is trait-like: `hash`
  returns `Int` and `eq` returns `Bool`; equal keys must have equal hashes.
- `Map` needs two type arguments and `Set` needs one; wrong arity is E0323.

## Map methods

`m` has type `Map<K, V>`.

| Call | Returns | Behavior |
| --- | --- | --- |
| `m.insert(key, value)` | `Unit` | Adds the key or replaces the existing value for that key. A replaced value is dropped on Wasm; the key keeps its original position. |
| `m.get(key)` | `Option<V>` | `Some(value)` when the key exists, `None` otherwise. |
| `m.get_or(key, default)` | `V` | The stored value when the key exists, otherwise `default`. |
| `m.get_or_insert(key, default)` | `V` | v0.23: one lookup. Returns the stored value when the key exists; otherwise inserts `default` and returns it. |
| `m.update(key, default, fn)` | `V` | v0.23: one lookup. When the key exists, calls `fn(old)` and stores the result in place; when missing, calls `fn(default)` and inserts the result. `fn` is `fn(V) -> V`. Returns the new value. |
| `m.remove(key)` | `Option<V>` | Removes the key and returns its old value as `Some(value)`, or `None` when the key is missing. Later keys shift down and keep their relative order. |
| `m.contains(key)` | `Bool` | True when the key exists. |
| `m.length()` | `Int` | Number of key/value pairs. |
| `m.is_empty()` | `Bool` | True when `length() == 0`. |
| `m.clear()` | `Unit` | Removes every pair and resets the map to empty. |
| `m.keys()` | `List<K>` | New list of keys in insertion order. Strings are retained heap values. |
| `m.values()` | `List<V>` | New list of values in the same order as `keys()`. Strings and other heap values are retained heap values. |

`get` and `remove` return `Option<V>`, so they work with `match`, `?`,
`unwrap()` and `expect()` from chapter 16.

`get_or_insert` and `update` are the single-lookup entry APIs added in v0.23.
They work on C and Wasm and keep insertion order, key retention and value
drop semantics the same as `get_or`/`insert`. In `update`, an existing key is
updated in the table slot directly; a capture-free named function passed as
`fn` is called directly without allocating a closure box. Use `update(key,
default, bump)` to count in a map instead of `get_or` followed by `insert`;
`demos/wordfreq.vel`, `benchmarks/wordfreq.vel`, `demos/budget.vel` and the
collection examples use it. Capture-free example:

```vel
fn bump_count(n: Int) -> Int { return n + 1 }
let counts: Map<String, Int> = Map::new()
counts.update("fox", 0, bump_count)   // one lookup, inserts 1
counts.update("fox", 0, bump_count)   // one lookup, stores 2 in place
```

## Set methods

`s` has type `Set<T>`.

| Call | Returns | Behavior |
| --- | --- | --- |
| `s.add(value)` | `Unit` | Adds the value. Adding an existing value does nothing and keeps its original position. |
| `s.remove(value)` | `Bool` | Removes the value and returns `true`, or returns `false` when it is missing. Later values keep their relative order. |
| `s.contains(value)` | `Bool` | True when the value exists. |
| `s.length()` | `Int` | Number of values. |
| `s.clear()` | `Unit` | Removes every value. |
| `s.to_list()` | `List<T>` | New list of values in insertion order. |

## Iteration and order

Iteration order is deterministic and stable on both back ends:

- New keys are appended at the end. Replacing an existing key keeps its
  position. Removing a key shifts later keys down and keeps their relative
  order. Adding a removed key again appends it at the end.
- `keys()`, `values()` and `to_list()` return lists in that order.
- Use `for key in map.keys() { ... }` to visit map keys, and read the value
  with `map.get_or(key, default)` or `map.get(key)`. `for value in set.to_list()`
  visits set values in insertion order.
- There is no tuple type or destructuring pattern in the grammar, so
  `for (key, value) in map` is **not** supported. Writing `for x in map` is
  E0301 and the help line says `iterate with for key in map.keys()`.
- The hash table grows by rehashing buckets, but iteration reads the dense
  key/value arrays, so bucket order never changes the visible order.

## Memory and Wasm layout

- On **Wasm**, a map is an 80-byte heap payload with a reference count in
  the standard 16-byte block header. It stores `len`, capacity, key/value
  array pointers, bucket index array pointer, bucket capacity, key kind
  (`Int`, `Float` or `String`) and scratch slots for `Option` results.
  Raw key and value arrays and the bucket array are allocated with
  `__vel_alloc` and freed on drop or clear with the free-list allocator.
- A `Set<T>` uses the same layout with a one-word value slot per element.
- `remove`, replacement in `insert`, `clear` and dropping a map or set drop
  contained heap keys and values (for example `String` keys or `List<Int>`
  values). `keys()`, `values()` and `to_list()` retain the heap elements they
  return.
- The reference-counted table and arrays are freed when the last reference
  is dropped. A Wasm program that creates, inserts, removes and drops a
  `Map<String, String>` or `Set<String>` in a loop of 100,000 iterations
  stays at a flat memory size (covered by `compiler/tests/v016.test.ts`).
- On **C**, `Vel_Map` is a generic runtime hash table (`vel_map_*` helpers)
  allocated with `malloc`. Since v0.17 the C back end reference-counts the
  headers, key/value arrays, buckets, keys and values and collects cycles
  (chapter 18, D-0040); the table contents and order match Wasm.

## Diagnostics and tools

- Unsupported key type: E0328 (message and help above).
- Wrong type argument count: E0323 (`Map` needs two type arguments, `Set`
  needs one).
- Unknown method: E0320, with the full method list for `Map` or `Set` in the
  help line. Calling `Set.insert` or `Map.push` is E0320.
- Wrong argument count or type: E0303 / E0301, naming the method and the
  expected type (`argument 1 of Map.insert has type String`).
- `for x in map` / `for x in set`: E0301 with an iteration hint.
- `velith fmt` prints `Map<K, V>`, `Set<T>`, `Map::new()`, `Set::new()` and
  method calls in canonical form; formatting is idempotent. `velith lint`
  handles map and set values and methods like any other expression.

## Real code and demos in v0.16

- `examples/todo/src/main.vel`: `id_index` builds a `Map<Int, Int>` from
  1-based item ids to list indexes and resolves `done` and `remove` ids with
  `ids.get(id)`.
- `demos/budget.vel`: `render` totals expenses per category in a
  `Map<String, Float>` with `update` (v0.23; previously `get_or` and
  `insert`), then reads the four category totals back with `get_or`.
- `demos/wordfreq.vel` and `docs/wordfreq.html`: count words in a text
  sample with `Map<String, Int>` using `update` (v0.23; one lookup per
  token), track distinct words with `Set<String>`, sort `keys()` by count
  and word, and show the totals and top eight words. The page runs
  `wordfreq.wasm` in the site design system.
- `examples/playground/collections.vel` and the playground preset **Map and
  Set**: count words with a Map, list keys in insertion order, remove
  duplicates with a Set and look up an `Int` key.

## Tests and limits

- `compiler/tests/v016.test.ts` covers all Map/Set methods and key types on
  C and Wasm, insertion order across rehash and removal, reference sharing,
  the 100,000-iteration flat-memory test, E0328/E0323/E0320/E0301/E0303
  diagnostics, formatter/linter and the updated apps/demos.
- Limits: custom hash functions on built-in key types are not built; use a
  wrapper struct with `hash` and `eq`. C runtime memory is freed since v0.17
  and Wasm cycles are collected since v0.19 (chapter 18).

## Equality, hash and user keys (v0.19)

`m1 == m2` is true when both maps have the same size and every key in `m1`
maps to an equal value in `m2`, regardless of insertion order. `s1 == s2` on
sets is true when both contain the same elements, regardless of insertion
order. Values compare deeply: a map of lists, a set of maps and a list of
tuples all compare structurally. `hash(map)` and `hash(set)` are deterministic
and equal for equal values, so collections can be compared, hashed and stored as values; key types stay
`String`, `Int`, `Float` or a user struct with `hash`/`eq`.

A user key type declares its own hash and equality as plain methods:

```vel
struct Key { a: Int, b: String }
fn (k: Key) hash() -> Int { return k.a * 31 + len(k.b) }
fn (k: Key) eq(other: Key) -> Bool { return k.a == other.a && k.b == other.b }

let m: Map<Key, String> = Map::new()
```

Both methods are required; the checker fails with E0328 naming whichever is
missing when the key type is used in `Map<K, V>` or `Set<T>`. The same struct key works in `Map` and `Set` on both C and Wasm, including `insert`, `get`,
`get_or`, `remove`, `contains` and `clear`. `examples/playground/collections.vel`
uses a `WordKey` struct key together with tuples and an anonymous function.
