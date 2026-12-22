# 11. Tensors, automatic differentiation and training

Status: implemented in v0.9.0 for both back ends. This document is the design
and the contract. Decisions are recorded in
[DECISIONS.md](../../DECISIONS.md) (D-0031).

## Tensor type

`import tensor` loads the standard library module `stdlib/tensor.vel`.
It exports the type `tensor::Tensor` and the functions below. A `Tensor` is a
struct with two required fields:

- `data: List<Float>`: a contiguous buffer of 64-bit floats. On the Wasm back
  end the list payload is a contiguous array of 8-byte slots in linear memory.
  On the native C back end it is the list's contiguous `double` array.
- `shape: List<Int>`: the rank and dimensions, for example `[2, 3]` for a
  matrix with 2 rows and 3 columns. A scalar has shape `[]` and one element.

The struct also carries autodiff bookkeeping (`op`, `parents`, `saved`, `tag`).
Those fields are an implementation detail; user code should use the functions
and fields `data` and `shape` only.

`numel(shape)` is the product of the dimensions, and is 1 for `[]`. Every
dimension in a shape must be positive. Every op checks that the buffer length
equals `numel(shape)`.

Because the data is a `List<Float>`, a tensor uses the existing heap and
reference counting rules. On Wasm the existing reference counting frees the
data and shape when the last handle drops; the autodiff graph is also acyclic
and is freed the same way. Since v0.17 the C back end also reference-counts
lists and frees tensor data and shapes at scope end (chapter 18, D-0040);
Wasm reference cycles remain a known limit.

## Operations

All operations are in `tensor`:

| Operation | Signature | Shape rule | Result shape |
| --- | --- | --- | --- |
| `zeros` | `zeros(shape: List<Int>) -> Tensor` | all dims > 0 | `shape` |
| `ones` | `ones(shape: List<Int>) -> Tensor` | all dims > 0 | `shape` |
| `filled` | `filled(shape: List<Int>, value: Float) -> Tensor` | all dims > 0 | `shape` |
| `from_list` | `from_list(data: List<Float>, shape: List<Int>) -> Tensor` | `len(data) == numel(shape)` | `shape` |
| `variable` | `variable(data: List<Float>, shape: List<Int>, id: Int) -> Tensor` | as `from_list`; `id > 0` and unique per graph | `shape` |
| `add` / `+` | `add(a: Tensor, b: Tensor) -> Tensor` | same shape | shape of operands |
| `sub` / `-` | `sub(a: Tensor, b: Tensor) -> Tensor` | same shape | shape of operands |
| `mul` / `*` | `mul(a: Tensor, b: Tensor) -> Tensor` | same shape | shape of operands |
| `div` / `/` | `div(a: Tensor, b: Tensor) -> Tensor` | same shape | shape of operands |
| `scale` / `*` | `scale(a: Tensor, s: Float) -> Tensor` | scalar `s` | shape of `a` |
| `matmul` | `matmul(a: Tensor, b: Tensor) -> Tensor` | both rank 2; `a` is `[m, k]`, `b` is `[k, n]` | `[m, n]` |
| `relu` | `relu(a: Tensor) -> Tensor` | any shape | shape of `a` |
| `sigmoid` | `sigmoid(a: Tensor) -> Tensor` | any shape | shape of `a` |
| `tanh` | `tanh(a: Tensor) -> Tensor` | any shape | shape of `a` |
| `sum` | `sum(a: Tensor) -> Tensor` | any shape | `[]` (scalar) |
| `mean` | `mean(a: Tensor) -> Tensor` | any non-empty shape | `[]` (scalar) |
| `transpose` | `transpose(a: Tensor) -> Tensor` | rank 2 | swapped dimensions |
| `reshape` | `reshape(a: Tensor, shape: List<Int>) -> Tensor` | `numel(shape) == numel(a.shape)`; dims > 0 | `shape` |
| `shape` | `shape(a: Tensor) -> List<Int>` | any shape | not a tensor |
| `item` | `item(a: Tensor, index: Int) -> Float` | index in range | not a tensor |
| `to_float` | `to_float(a: Tensor) -> Float` | `numel(a.shape) == 1` | not a tensor |
| `shape_text` | `shape_text(shape: List<Int>) -> String` | any | not a tensor |
| `grad` | `grad(loss: Tensor, params: List<Tensor>) -> List<Tensor>` | `loss` scalar (`numel == 1`) | one gradient per param, same shape |

Operators `+ - * /` on two `Tensor` values are the element-wise operations.
`Tensor * Float` and `Float * Tensor` are scalar multiply. `Tensor / Float`
is not defined in v0.9; multiply by the reciprocal instead. Using `+ - * /`
on a `Tensor` and an `Int` other than an `Int` literal in a `Float` position
is a type error. `%` is not defined for `Tensor`.

`sum` and `mean` always produce a scalar tensor with shape `[]`.
`to_float(loss)` reads a scalar tensor as a `Float`; it is the normal way to
print a loss.

`exp` used by `sigmoid` and `tanh` is computed inside the library with a
range reduction and a Taylor polynomial, so it gives the same result on both
back ends without a new host import.

## Shape errors

Shapes are checked in two places:

1. **Compile time when the shape is static.** The checker tracks shapes of
   tensor expressions built from shape list literals, tensor constructors,
   `variable`, `from_list`, `reshape`, arithmetic, `matmul`, `transpose`,
   `relu`, `sigmoid`, `tanh`, `sum` and `mean`, through immutable `let`
   bindings. If a rule above is broken and both shapes are known, the compiler
   reports E0325 with the operation name and both shapes, for example:

   ```
   error[E0325]: tensor `matmul` shape mismatch: [2, 3] and [4, 2] (inner dimensions 3 and 4 differ)
   ```

   `reshape` and `from_list` with a static shape and a list literal also
   report the element counts. A static shape with a zero or negative
   dimension is E0325 too.
2. **Run time otherwise.** Every operation checks shapes and shape sizes and
   stops with a runtime error that names the operation and both shapes, for
   example:

   ```
   runtime error: assertion failed at line 42: tensor matmul: shape mismatch [2, 3] and [4, 2] (inner dimensions 3 and 4 differ)
   ```

   The message is built by the library with `assert` and always includes
   `tensor <op>: ...` and the shape text `[a, b]`.

The checker error code E0325 is "tensor shape error"; it is added to the
checker group in D-0005's list and documented here. Unit tests cover both the
compile-time E0325 path and the runtime path.

## Reverse-mode automatic differentiation

Each tensor value carries a node of the computation graph:

- `op`: 0 for a leaf (`zeros`, `ones`, `filled`, `from_list`, `variable`),
  then one code for each differentiable op: add, sub, mul, div, matmul, relu,
  sigmoid, tanh, scale, sum, mean, reshape, transpose, augment.
- `parents: List<Tensor>`: the one or two input nodes (empty for a leaf).
- `saved: Float`: the scalar for `scale`.
- `tag: Int`: the positive parameter id for `tensor::variable`, and 0 for
  constants.

The graph is acyclic: each node points only to its inputs, never back to its
output. It is freed by the existing Wasm reference counting when the loss,
the intermediates and the parameter handles drop.

`tensor::grad(loss, params)` does a reverse pass from the scalar loss:

- `loss` must have one element; otherwise a clear runtime error names the
  shape.
- Every item in `params` must be a tensor made with `tensor::variable`, and
  its id must occur in the loss graph; otherwise `grad` stops with a clear
  runtime error that names the parameter and its id.
- The reverse pass starts with adjoint `ones_like(loss)` and applies the
  vector-Jacobian product for each operation back to its parents. A recursive
  pullback returns `found: Bool` plus the gradient tensor; two branches are
  added when a parameter is used more than once. This is reverse mode, not
  numerical differentiation.

Differentiable operations and their rules:

| Op | Forward | Reverse (adjoint `g` of the output) |
| --- | --- | --- |
| leaf / `variable` | data as given | `d/da = g` if `tag` matches, else not found |
| `add` | `a + b` | `da = g`, `db = g` |
| `sub` | `a - b` | `da = g`, `db = -g` |
| `mul` | `a * b` | `da = g * b`, `db = g * a` |
| `div` | `a / b` | `da = g / b`, `db = -g * a / (b * b)` |
| `scale` | `a * s` | `da = g * s` |
| `matmul` | `a @ b` | `da = g @ b^T`, `db = a^T @ g` |
| `relu` | `max(a, 0)` | `da = g` where `a > 0`, else `0` |
| `sigmoid` | `1 / (1 + exp(-a))` | `da = g * out * (1 - out)` |
| `tanh` | `(exp(2a) - 1) / (exp(2a) + 1)` | `da = g * (1 - out * out)` |
| `sum` | scalar sum of all elements | `da = fill(a.shape, g[0])` |
| `mean` | `sum(a) / numel(a)` | `da = fill(a.shape, g[0] / numel(a))` |
| `reshape` | same data, new shape | `da = reshape(g, a.shape)` |
| `transpose` | matrix transpose | `da = transpose(g)` |
| `augment` | append a column of 1.0: `[r, c] -> [r, c + 1]` | `da = first c columns of g` |
| `zeros`, `ones`, `filled`, `from_list` | constant leaves (`tag = 0`) | not parameters; `grad` reports an error if one is passed as a parameter |

`augment` is an extra helper operation (`tensor::augment(x)`, shape
`[r, c] -> [r, c + 1]`) that appends a bias column of 1.0. `nn::forward` uses
it so the last row of `Linear.weight` becomes a bias term while hidden layers
stay connected in the graph.

No other operation is differentiable in v0.9. `shape`, `item`, `to_float`,
`shape_text` and `grad` return non-tensor values or are the differentiation
entry point; they are not part of the graph. Unknown op codes stop with
`tensor grad: operation <n> is not differentiable`. All listed tensor ops
above except those four are differentiable; the constructors and constants
are leaves, not differentiable parameters.

`grad` does not change the parameters. Parameter update is the job of `nn`.
The graph is freed after use on Wasm when the local tensors drop; training
loops call `grad` inside a helper function so the per-step graph becomes
garbage at each call boundary.

## The `nn` module

`import nn` loads `stdlib/nn.vel`, which imports `tensor`. It provides a
small layer, loss and optimizer for readable training loops:

- `struct Linear { weight: Tensor }`. `linear(in_dim, out_dim, seed)` creates
  one weight tensor with shape `[in_dim + 1, out_dim]`. Rows are the input
  weights; the last row is the bias, so `forward` adds the bias without a
  separate broadcast op. `seed` is a positive integer used both as the
  initialization seed (a deterministic linear congruential generator with
  values in `[-0.5, 0.5]`) and as the parameter id for autodiff. Give each
  layer a different seed.
- `forward(layer: Linear, x: Tensor) -> Tensor`: `x` has shape
  `[batch, in_dim]`. It builds an augmented input `[batch, in_dim + 1]` with
  a last column of `1.0` and returns `matmul(x_aug, layer.weight)` with shape
  `[batch, out_dim]`.
- `mse(pred: Tensor, target: Tensor) -> Tensor`: `mean((pred - target) *
  (pred - target))`, a scalar tensor. Shapes must match.
- `sgd_one(param: Tensor, grad: Tensor, lr: Float) -> Tensor`: returns a new
  leaf tensor with the same shape and id, with data `param - lr * grad`.
- `sgd(params: List<Tensor>, grads: List<Tensor>, lr: Float) -> List<Tensor>`:
  applies `sgd_one` to every pair. Lengths and shapes must match; otherwise a
  clear runtime error names the mismatch.
- `predict(pred: Tensor) -> List<Float>`: reads a row tensor for display; it
  is a convenience for demos and examples.

A full training loop is a handful of lines:

```vel
import tensor
import nn

fn main() {
    let x = tensor::from_list([0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0], [4, 2])
    let y = tensor::from_list([0.0, 1.0, 1.0, 0.0], [4, 1])
    var l1 = nn::linear(2, 4, 11)
    var l2 = nn::linear(4, 1, 12)
    var epoch = 0
    while epoch < 400 {
        let h = tensor::relu(nn::forward(l1, x))
        let pred = tensor::sigmoid(nn::forward(l2, h))
        let loss = nn::mse(pred, y)
        let params = [l1.weight, l2.weight]
        let grads = tensor::grad(loss, params)
        let next = nn::sgd(params, grads, 0.8)
        l1.weight = next[0]
        l2.weight = next[1]
        epoch = epoch + 1
    }
    print(tensor::to_float(nn::mse(tensor::sigmoid(nn::forward(l2, tensor::relu(nn::forward(l1, x)))), y)))
}
```

## Example and browser demo

- `examples/train_xor.vel` trains the 2-4-1 XOR network in the CLI and prints
  the loss falling and the final predictions.
- `demos/train.vel` is the same tiny XOR training run as a Wasm demo source.
  It exports `train_report(steps: Int, lr: Float) -> String` with fixed seeds 11 and 12,
  which returns one line per checkpoint with the epoch, the MSE loss and the
  four predictions for `x = [0,0], [0,1], [1,0], [1,1]`. The page runs this
  real Wasm function, parses the result and plays the checkpoints with a
  Start/Stop control, an iteration count, the current loss and the four
  prediction values. The training is done by the `.vel` source in Wasm; the
  page only displays the computed checkpoints.
- The demo is panel 11 on the same ten-panel rail, with the same tokens and
  components. The rail and the first ten panels keep their design.

## Performance

`benchmarks/matmul.vel` contains a square matrix multiply benchmark through
`tensor::matmul`. `scripts/bench_matmul.mjs` times native and Wasm runs at
several sizes and prints milliseconds and GFLOP/s. The inner loop of
`matmul` keeps the row and column bases in locals and accumulates one scalar
per output element; it does not allocate inside the `i`, `j` or `k` loops.
The only list allocation is the output buffer, which grows by `push` capacity
doubling, so the Wasm back end does not allocate once per element multiply.
The measured numbers are recorded in `PROGRESS.md`.

## Limits

- Static shape checking is a checker pass on expressions, not a type-level
  dimension system. Shapes that depend on a function parameter, a branch or
  a loop are checked at run time.
- `Tensor` is a standard library struct, not a primitive type. It works in
  Velith programs compiled by the CLI, the test runner and the browser
  playground. Since v0.10 the playground bundles `stdlib/tensor.vel` and
  `stdlib/nn.vel` at build time, so `import tensor` and `import nn` work
  there; the bundled stdlib is a build-time snapshot. Playground project
  files are flat `identifier.vel` names.
- The native C back end keeps its v0.5 memory limit (no heap freeing).
- GPU back ends are blocked in this environment; training and the benchmark
  are CPU only.
