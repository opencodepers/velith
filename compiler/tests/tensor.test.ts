import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWasm, instantiateWasm } from "../src/driver.ts";
import { errorCode, errorMessage, example, runVelith, runVelithWasm, wasmErrorCode } from "./helpers.ts";

function nums(lines: string[]): number[] {
  return lines.map((line) => Number(line));
}

test("tensors: constructors, operators, matmul, activations, reductions and accessors", () => {
  const src = `import tensor

fn main() {
    let z = tensor::zeros([2, 2])
    print(tensor::item(z, 0))
    let o = tensor::ones([2, 2])
    print(tensor::item(o, 3))
    let f = tensor::filled([2, 2], 3.5)
    print(tensor::item(f, 2))
    let a = tensor::from_list([1.0, 2.0, 3.0, 4.0], [2, 2])
    let b = tensor::from_list([2.0, 4.0, 1.0, 3.0], [2, 2])
    print(tensor::to_float(tensor::sum(a)))
    print(tensor::to_float(tensor::mean(a)))
    print(tensor::shape_text(tensor::shape(tensor::sum(a))))
    print(tensor::shape_text(tensor::shape(tensor::mean(a))))

    let add = a + b
    print(tensor::item(add, 0))
    print(tensor::item(add, 3))
    let sub = a - b
    print(tensor::item(sub, 0))
    print(tensor::item(sub, 3))
    let mul = a * b
    print(tensor::item(mul, 0))
    print(tensor::item(mul, 3))
    let div = a / b
    print(tensor::item(div, 0))
    print(tensor::item(div, 2))
    let scaled = a * 2.0
    print(tensor::item(scaled, 0))
    let scaled_rev = 2.0 * a
    print(tensor::item(scaled_rev, 3))
    let scaled_half = 0.5 * a
    print(tensor::item(scaled_half, 0))

    let m = tensor::matmul(a, b)
    print(tensor::item(m, 0))
    print(tensor::item(m, 1))
    print(tensor::item(m, 3))
    let t = tensor::transpose(a)
    print(tensor::item(t, 1))
    print(tensor::shape_text(tensor::shape(t)))
    let r = tensor::reshape(a, [4])
    print(tensor::item(r, 3))
    print(tensor::shape_text(tensor::shape(r)))

    let neg = tensor::from_list([-2.0, 0.0, 3.5], [3])
    let act = tensor::relu(neg)
    print(tensor::item(act, 0))
    print(tensor::item(act, 1))
    print(tensor::item(act, 2))
    let half = tensor::sigmoid(tensor::zeros([1]))
    print(tensor::item(half, 0))

    let v = tensor::variable([5.0, 6.0], [2], 7)
    print(v.tag)
    print(tensor::shape_text(tensor::shape(v)))
}`;
  const expected = [
    "0", "1", "3.5", "10", "2.5", "[]", "[]",
    "3", "7", "-1", "1", "2", "12", "0.5", "3", "2", "8", "0.5",
    "4", "10", "24", "3", "[2, 2]", "4", "[4]",
    "0", "0", "3.5", "0.5", "7", "[2]",
  ];
  const wasm = runVelithWasm(src);
  assert.deepEqual(wasm.output, expected);
  const native = runVelith(src);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, expected.join("\n") + "\n");
});

test("tensors: sigmoid and tanh values are accurate", () => {
  const src = `import tensor
fn main() {
    let x = tensor::from_list([0.0, 1.5, -2.0], [3])
    let s = tensor::sigmoid(x)
    let t = tensor::tanh(x)
    print(tensor::item(s, 0))
    print(tensor::item(s, 1))
    print(tensor::item(s, 2))
    print(tensor::item(t, 0))
    print(tensor::item(t, 1))
    print(tensor::item(t, 2))
}`;
  const wasm = runVelithWasm(src);
  const got = nums(wasm.output);
  assert.equal(got.length, 6);
  const sig = (v: number) => 1 / (1 + Math.exp(-v));
  const tanh = (v: number) => Math.tanh(v);
  assert.ok(Math.abs(got[0]! - sig(0)) < 1e-12);
  assert.ok(Math.abs(got[1]! - sig(1.5)) < 1e-12);
  assert.ok(Math.abs(got[2]! - sig(-2)) < 1e-12);
  assert.ok(Math.abs(got[3]! - tanh(0)) < 1e-12);
  assert.ok(Math.abs(got[4]! - tanh(1.5)) < 1e-12);
  assert.ok(Math.abs(got[5]! - tanh(-2)) < 1e-12);
  const native = runVelith(src);
  assert.equal(native.status, 0, native.stderr);
  const nativeNums = nums(native.stdout.trim().split("\n"));
  for (let i = 0; i < 6; i++) assert.ok(Math.abs(nativeNums[i]! - got[i]!) < 1e-12);
});

test("tensors: static shape mismatches are E0325 and name the op and shapes", () => {
  const cases: [string, RegExp][] = [
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2])
    let b = tensor::zeros([3])
    let c = a + b
}`,
      /E0325[\s\S]*tensor `add` shape mismatch: \[2\] and \[3\]/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2, 3])
    let b = tensor::zeros([2, 2])
    let c = tensor::sub(a, b)
}`,
      /E0325[\s\S]*tensor `sub` shape mismatch: \[2, 3\] and \[2, 2\]/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2, 3])
    let b = tensor::zeros([4, 2])
    let c = tensor::matmul(a, b)
}`,
      /E0325[\s\S]*tensor `matmul` shape mismatch: \[2, 3\] and \[4, 2\] \(inner dimensions 3 and 4 differ\)/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2])
    let b = tensor::zeros([2, 2])
    let c = tensor::matmul(a, b)
}`,
      /E0325[\s\S]*tensor `matmul` shape mismatch: \[2\] and \[2, 2\] \(both must be rank 2\)/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2, 3])
    let b = tensor::reshape(a, [4])
}`,
      /E0325[\s\S]*tensor `reshape` shape mismatch: cannot reshape \[2, 3\] \(6 elements\) to \[4\] \(4 elements\)/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::from_list([1.0, 2.0], [3])
}`,
      /E0325[\s\S]*tensor `from_list` shape mismatch: list has 2 elements and shape \[3\] needs 3/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([0])
}`,
      /E0325[\s\S]*tensor `zeros` shape mismatch: \[0\] has a non-positive dimension/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2, 2, 2])
    let b = tensor::transpose(a)
}`,
      /E0325[\s\S]*tensor `transpose` shape mismatch: \[2, 2, 2\] is rank 3, needs rank 2/,
    ],
    [
      `import tensor
fn main() {
    let a = tensor::zeros([2])
    let b = tensor::augment(a)
}`,
      /E0325[\s\S]*tensor `augment` shape mismatch: \[2\] is rank 1, needs rank 2/,
    ],
    [
      `import tensor
fn main() {
    var a = tensor::zeros([2])
    a = tensor::zeros([3])
    let b = tensor::ones([2])
    let c = a + b
}`,
      /E0325[\s\S]*tensor `add` shape mismatch: \[3\] and \[2\]/,
    ],
  ];
  for (const [src, pattern] of cases) {
    const msg = errorMessage(src);
    assert.match(msg, pattern);
    assert.equal(errorCode(src), "E0325");
    assert.equal(wasmErrorCode(src), "E0325");
  }
});

test("tensors: operators reject non-tensor operands clearly", () => {
  const cases: [string, string][] = [
    [`import tensor\nfn main() { let a = tensor::zeros([2]); let b = a * "x" }`, "E0307"],
    [`import tensor\nfn main() { let a = tensor::zeros([2]); let b = a / 2.0 }`, "E0307"],
    [`import tensor\nfn main() { let a = tensor::zeros([2]); let b = a + 1.0 }`, "E0307"],
  ];
  for (const [src, code] of cases) assert.equal(errorCode(src), code);
});

test("tensors: runtime shape errors name the op and both shapes when shapes are not static", () => {
  const addSrc = `import tensor
fn add_one(a: tensor::Tensor) -> tensor::Tensor {
    let b = tensor::ones([2])
    return a + b
}
fn main() {
    let a = tensor::zeros([3])
    let c = add_one(a)
    print(tensor::item(c, 0))
}`;
  assert.throws(() => runVelithWasm(addSrc), /tensor add: shape mismatch \[3\] and \[2\]/);
  const addNative = runVelith(addSrc);
  assert.notEqual(addNative.status, 0);
  assert.match(addNative.stderr, /tensor add: shape mismatch \[3\] and \[2\]/);

  const matmulSrc = `import tensor
fn mul(a: tensor::Tensor, b: tensor::Tensor) -> tensor::Tensor {
    return tensor::matmul(a, b)
}
fn main() {
    let a = tensor::zeros([2, 3])
    let b = tensor::zeros([4, 2])
    let c = mul(a, b)
    print(tensor::item(c, 0))
}`;
  assert.throws(() => runVelithWasm(matmulSrc), /tensor matmul: shape mismatch \[2, 3\] and \[4, 2\] \(inner dimensions 3 and 4 differ\)/);

  const reshapeSrc = `import tensor
fn reshape_to(a: tensor::Tensor) -> tensor::Tensor {
    return tensor::reshape(a, [3])
}
fn main() {
    let a = tensor::zeros([2, 2])
    let b = reshape_to(a)
    print(tensor::item(b, 0))
}`;
  assert.throws(() => runVelithWasm(reshapeSrc), /tensor reshape: cannot reshape \[2, 2\] \(4 elements\) to \[3\] \(3 elements\)/);

  const fromListSrc = `import tensor
fn make(shape: List<Int>) -> tensor::Tensor {
    return tensor::from_list([1.0, 2.0], shape)
}
fn main() {
    let a = make([3])
    print(tensor::item(a, 0))
}`;
  assert.throws(() => runVelithWasm(fromListSrc), /tensor from_list: shape \[3\] needs 3 elements, got 2/);
});

function finiteDiffSource(lossExpr: string, shape: string, values: string): string {
  return `import tensor
fn loss_fn(x: tensor::Tensor) -> tensor::Tensor {
    return ${lossExpr}
}
fn value_at(data: List<Float>) -> Float {
    let x = tensor::from_list(data, ${shape})
    return tensor::to_float(loss_fn(x))
}
fn grad_at(data: List<Float>) -> List<Float> {
    let x = tensor::variable(data, ${shape}, 1)
    let grads = tensor::grad(loss_fn(x), [x])
    var out: List<Float> = []
    var i = 0
    while i < len(grads[0].data) {
        push(out, grads[0].data[i])
        i = i + 1
    }
    return out
}
fn max_diff(data: List<Float>) -> Float {
    let analytic = grad_at(data)
    let h = 0.00001
    var worst = 0.0
    var i = 0
    while i < len(data) {
        var plus: List<Float> = []
        var minus: List<Float> = []
        var j = 0
        while j < len(data) {
            if j == i {
                push(plus, data[j] + h)
                push(minus, data[j] - h)
            } else {
                push(plus, data[j])
                push(minus, data[j])
            }
            j = j + 1
        }
        let numeric = (value_at(plus) - value_at(minus)) / (2.0 * h)
        let d = analytic[i] - numeric
        if d < 0.0 {
            if -d > worst { worst = -d }
        } else {
            if d > worst { worst = d }
        }
        i = i + 1
    }
    return worst
}
fn main() {
    let data = ${values}
    print(max_diff(data))
    let g = grad_at(data)
    var i = 0
    while i < len(g) {
        print(g[i])
        i = i + 1
    }
}`;
}

test("tensors: gradients match finite differences for add, mul, matmul, relu and sigmoid", () => {
  const cases: { name: string; expr: string; shape: string; values: string; expected?: number[] }[] = [
    { name: "add", expr: "tensor::sum(x + tensor::from_list([1.5, -2.0], [2]))", shape: "[2]", values: "[1.0, -3.0]", expected: [1, 1] },
    { name: "mul", expr: "tensor::sum(x * tensor::from_list([3.0, -4.0], [2]))", shape: "[2]", values: "[1.0, -3.0]", expected: [3, -4] },
    {
      name: "matmul da",
      expr: "tensor::sum(tensor::matmul(x, tensor::from_list([1.0, -2.0, 3.0, 0.5], [2, 2])))",
      shape: "[2, 2]",
      values: "[0.5, -1.0, 2.0, 1.5]",
      expected: [-1, 3.5, -1, 3.5],
    },
    {
      name: "matmul db",
      expr: "tensor::sum(tensor::matmul(tensor::from_list([1.0, 2.0, 3.0, 4.0], [2, 2]), x))",
      shape: "[2, 2]",
      values: "[0.5, -1.0, 2.0, 1.5]",
      expected: [4, 4, 6, 6],
    },
    { name: "relu", expr: "tensor::sum(tensor::relu(x))", shape: "[3]", values: "[-1.5, 0.5, 2.0]", expected: [0, 1, 1] },
    { name: "sigmoid", expr: "tensor::sum(tensor::sigmoid(x))", shape: "[3]", values: "[0.7, -1.2, 0.2]" },
  ];
  for (const c of cases) {
    const r = runVelithWasm(finiteDiffSource(c.expr, c.shape, c.values), `${c.name.replace(/ /g, "_")}.vel`);
    const got = nums(r.output);
    assert.ok(got.length >= 1, `${c.name}: no output`);
    assert.ok(got[0]! < 1e-4, `${c.name}: finite difference max error ${got[0]}`);
    if (c.expected) {
      assert.equal(got.length - 1, c.expected.length, `${c.name}: gradient length`);
      for (let i = 0; i < c.expected.length; i++) {
        assert.ok(Math.abs(got[i + 1]! - c.expected[i]!) < 1e-4, `${c.name}[${i}]: got ${got[i + 1]}, expected ${c.expected[i]}`);
      }
    }
  }
});

test("tensors: gradients match finite differences for the other differentiable ops", () => {
  const cases: { name: string; expr: string; shape: string; values: string; expected?: number[] }[] = [
    { name: "sub", expr: "tensor::sum(x - tensor::from_list([0.5, 2.0], [2]))", shape: "[2]", values: "[1.0, -3.0]", expected: [1, 1] },
    { name: "div", expr: "tensor::sum(x / tensor::from_list([2.0, 4.0], [2]))", shape: "[2]", values: "[1.0, -3.0]", expected: [0.5, 0.25] },
    { name: "scale", expr: "tensor::sum(x * 2.5)", shape: "[2]", values: "[1.0, -3.0]", expected: [2.5, 2.5] },
    { name: "tanh", expr: "tensor::sum(tensor::tanh(x))", shape: "[2]", values: "[0.4, -0.8]" },
    { name: "mean", expr: "tensor::mean(x)", shape: "[2, 2]", values: "[0.5, -1.0, 2.0, 1.5]", expected: [0.25, 0.25, 0.25, 0.25] },
    { name: "reshape", expr: "tensor::sum(tensor::reshape(x, [4]))", shape: "[2, 2]", values: "[0.5, -1.0, 2.0, 1.5]", expected: [1, 1, 1, 1] },
    {
      name: "transpose",
      expr: "tensor::sum(tensor::transpose(x) * tensor::from_list([1.0, 2.0, 3.0, 4.0], [2, 2]))",
      shape: "[2, 2]",
      values: "[0.5, -1.0, 2.0, 1.5]",
      expected: [1, 3, 2, 4],
    },
    {
      name: "augment",
      expr: "tensor::sum(tensor::augment(x) * tensor::from_list([1.0, 2.0, 3.0, 4.0, 5.0, 6.0], [2, 3]))",
      shape: "[2, 2]",
      values: "[0.5, -1.0, 2.0, 1.5]",
      expected: [1, 2, 4, 5],
    },
  ];
  for (const c of cases) {
    const r = runVelithWasm(finiteDiffSource(c.expr, c.shape, c.values), `${c.name}.vel`);
    const got = nums(r.output);
    assert.ok(got[0]! < 1e-4, `${c.name}: finite difference max error ${got[0]}`);
    if (c.expected) {
      for (let i = 0; i < c.expected.length; i++) {
        assert.ok(Math.abs(got[i + 1]! - c.expected[i]!) < 1e-4, `${c.name}[${i}]: got ${got[i + 1]}, expected ${c.expected[i]}`);
      }
    }
  }
});

test("tensors: grad combines branches, validates scalar loss, variables and graph membership", () => {
  const src = `import tensor
fn main() {
    let x = tensor::variable([1.0, 2.0], [2], 1)
    let y = tensor::variable([3.0, 4.0], [2], 2)
    let loss = tensor::sum((x * y) + x)
    let gs = tensor::grad(loss, [x, y])
    print(tensor::to_float(loss))
    print(tensor::item(gs[0], 0))
    print(tensor::item(gs[0], 1))
    print(tensor::item(gs[1], 0))
    print(tensor::item(gs[1], 1))
}`;
  assert.deepEqual(runVelithWasm(src).output, ["14", "4", "5", "1", "2"]);
  const native = runVelith(src);
  assert.equal(native.status, 0, native.stderr);
  assert.equal(native.stdout, "14\n4\n5\n1\n2\n");

  const nonScalar = `import tensor
fn main() {
    let x = tensor::variable([1.0, 2.0], [2], 1)
    let loss = x * 2.0
    let gs = tensor::grad(loss, [x])
    print(tensor::item(gs[0], 0))
}`;
  assert.throws(() => runVelithWasm(nonScalar), /tensor grad: loss must be a scalar, got shape \[2\]/);

  const notVariable = `import tensor
fn main() {
    let loss = tensor::sum(tensor::ones([1]))
    let p = tensor::zeros([1])
    let gs = tensor::grad(loss, [p])
    print(tensor::item(gs[0], 0))
}`;
  assert.throws(() => runVelithWasm(notVariable), /tensor grad: parameter 0 is not a variable/);

  const absent = `import tensor
fn main() {
    let x = tensor::variable([1.0], [1], 1)
    let y = tensor::variable([2.0], [1], 2)
    let loss = tensor::sum(x)
    let gs = tensor::grad(loss, [y])
    print(tensor::item(gs[0], 0))
}`;
  assert.throws(() => runVelithWasm(absent), /tensor grad: parameter 0 \(id 2\) is not in the loss graph/);

  const nativeAbsent = runVelith(absent);
  assert.notEqual(nativeAbsent.status, 0);
  assert.match(nativeAbsent.stderr, /tensor grad: parameter 0 \(id 2\) is not in the loss graph/);
});

test("tensors: nn linear layer, MSE and SGD train XOR to a target loss", () => {
  const src = `import tensor
import nn

fn train_step(w1: tensor::Tensor, w2: tensor::Tensor, xs: tensor::Tensor, ys: tensor::Tensor, lr: Float) -> List<tensor::Tensor> {
    let h = tensor::relu(nn::forward(nn::Linear { weight: w1 }, xs))
    let pred = nn::forward(nn::Linear { weight: w2 }, h)
    let loss = nn::mse(pred, ys)
    let grads = tensor::grad(loss, [w1, w2])
    return nn::sgd([w1, w2], grads, lr)
}

fn main() {
    let xs = tensor::from_list([0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0], [4, 2])
    let ys = tensor::from_list([0.0, 1.0, 1.0, 0.0], [4, 1])
    let l1 = nn::linear(2, 4, 11)
    let l2 = nn::linear(4, 1, 12)
    var w1 = l1.weight
    var w2 = l2.weight
    var step = 0
    while step < 120 {
        let next = train_step(w1, w2, xs, ys, 0.5)
        w1 = next[0]
        w2 = next[1]
        step = step + 1
    }
    let h = tensor::relu(nn::forward(nn::Linear { weight: w1 }, xs))
    let pred = nn::forward(nn::Linear { weight: w2 }, h)
    let loss = nn::mse(pred, ys)
    let values = nn::predict(pred)
    print(tensor::to_float(loss))
    print(values[0])
    print(values[1])
    print(values[2])
    print(values[3])
}`;
  const wasm = runVelithWasm(src);
  const got = nums(wasm.output);
  assert.ok(got[0]! < 0.001, `loss should fall below 0.001, got ${got[0]}`);
  assert.ok(got[1]! < 0.1 && got[2]! > 0.9 && got[3]! > 0.9 && got[4]! < 0.1, `XOR predictions: ${got.slice(1).join(", ")}`);
  const native = runVelith(src);
  assert.equal(native.status, 0, native.stderr);
  const nativeGot = nums(native.stdout.trim().split("\n"));
  assert.ok(nativeGot[0]! < 0.001);
});

test("tensors: training loops keep Wasm memory bounded", () => {
  const src = `import tensor
import nn
fn step(w1: tensor::Tensor, w2: tensor::Tensor, xs: tensor::Tensor, ys: tensor::Tensor, lr: Float) -> List<tensor::Tensor> {
    let h = tensor::relu(nn::forward(nn::Linear { weight: w1 }, xs))
    let pred = nn::forward(nn::Linear { weight: w2 }, h)
    let loss = nn::mse(pred, ys)
    let grads = tensor::grad(loss, [w1, w2])
    return nn::sgd([w1, w2], grads, lr)
}
fn work(n: Int) {
    let xs = tensor::from_list([0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0], [4, 2])
    let ys = tensor::from_list([0.0, 1.0, 1.0, 0.0], [4, 1])
    let l1 = nn::linear(2, 4, 11)
    let l2 = nn::linear(4, 1, 12)
    var w1 = l1.weight
    var w2 = l2.weight
    var i = 0
    while i < n {
        let next = step(w1, w2, xs, ys, 0.5)
        w1 = next[0]
        w2 = next[1]
        i = i + 1
    }
}
fn main() { work(10) }`;
  const bytes = buildWasm("tensor_heap.vel", src);
  const out: string[] = [];
  const p = instantiateWasm(bytes, (_kind, text) => out.push(text));
  const work = p.instance.exports.work as (n: bigint) => void;
  const memory = p.instance.exports.memory as WebAssembly.Memory;
  work(80n);
  const warm = memory.buffer.byteLength;
  for (let k = 0; k < 4; k++) work(120n);
  const after = memory.buffer.byteLength;
  assert.equal(after, warm, `tensor training memory grew from ${warm} to ${after} bytes`);
});

test("tensors: examples/train_xor.vel trains in Wasm and prints falling loss", () => {
  const r = runVelithWasm(example("train_xor.vel"), "examples/train_xor.vel");
  const lines = r.output;
  const lossLines = lines.filter((line) => line.startsWith("epoch "));
  assert.ok(lossLines.length >= 4, "training prints several epoch lines");
  const first = Number(lossLines[0]!.split("loss ")[1]);
  const last = Number(lossLines[lossLines.length - 1]!.split("loss ")[1]);
  assert.ok(first > 0.5 && last < 0.001, `loss should fall from ${first} to ${last}`);
  assert.ok(lines.some((line) => line.startsWith("predictions for [0,0]")), "example prints predictions");
});
