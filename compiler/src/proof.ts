// Proof checking and explanation (v0.65). The kernel itself lives in stdlib/proof.vel
// and runs in WebAssembly, so `velith prove` and `velith explain` use the same checker
// that Velith programs can read and compile.

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWasm, instantiateWasm, type WasmProgram } from "./driver.ts";
import { parseProgram } from "./parser.ts";
import type {
  Block,
  FnDecl,
  Item,
  Program,
  ProofBlockItem,
  ProofDecl,
  ProofFormula,
  ProofStep,
  ProofTerm,
} from "./ast.ts";

export const KERNEL_FILE = "stdlib/proof.vel";

export class ProofError extends Error {
  code: string;
  theorem: string;
  step: string;
  expected: string;
  file: string;
  line: number;
  col: number;
  constructor(opts: { code: string; message: string; theorem?: string; step?: string; expected?: string; file?: string; line?: number; col?: number }) {
    super(opts.message);
    this.name = "ProofError";
    this.code = opts.code;
    this.theorem = opts.theorem ?? "";
    this.step = opts.step ?? "";
    this.expected = opts.expected ?? "";
    this.file = opts.file ?? "";
    this.line = opts.line ?? 1;
    this.col = opts.col ?? 1;
  }
}

// ---- formula and term text + JSON serialization ----

export function proofTermText(t: ProofTerm): string {
  if (t.kind === "var") return t.name;
  if (t.kind === "nat" || t.kind === "int") return String(t.value);
  if (t.kind === "bool") return t.value ? "true" : "false";
  if (t.kind === "nil") return "nil";
  return `${t.fn}(${t.args.map(proofTermText).join(", ")})`;
}

export function proofFormulaText(f: ProofFormula, outerPrec = 0): string {
  if (f.kind === "eq") return `${proofTermText(f.left)} == ${proofTermText(f.right)}`;
  if (f.kind === "and") {
    const text = `${proofFormulaText(f.left, 2)} && ${proofFormulaText(f.right, 2)}`;
    return outerPrec > 2 ? `(${text})` : text;
  }
  if (f.kind === "imp") {
    const text = `${proofFormulaText(f.left, 3)} -> ${proofFormulaText(f.right, 1)}`;
    return outerPrec > 1 ? `(${text})` : text;
  }
  const text = `${f.kind} ${f.name.name}: ${f.typeName}. ${proofFormulaText(f.body, 0)}`;
  return outerPrec > 0 ? `(${text})` : text;
}

function termJson(t: ProofTerm): unknown {
  if (t.kind === "var") return ["var", t.name];
  if (t.kind === "nat") return ["nat", t.value];
  if (t.kind === "int") return ["int", t.value];
  if (t.kind === "bool") return ["bool", t.value];
  if (t.kind === "nil") return ["nil"];
  return ["app", t.fn, ...t.args.map(termJson)];
}

function formulaJson(f: ProofFormula): unknown {
  if (f.kind === "eq") return ["eq", termJson(f.left), termJson(f.right)];
  if (f.kind === "and") return ["and", formulaJson(f.left), formulaJson(f.right)];
  if (f.kind === "imp") return ["imp", formulaJson(f.left), formulaJson(f.right)];
  return [f.kind, f.name.name, f.typeName, formulaJson(f.body)];
}

function eventsJson(items: ProofBlockItem[]): unknown[] {
  return items.map((item) => {
    if (item.kind === "proof_given") return { kind: "given", name: item.name.name, type: item.typeName };
    if (item.kind === "proof_assume") return { kind: "assume", name: item.name.name, formula: formulaJson(item.formula) };
    return {
      kind: "step",
      name: item.name.name,
      formula: formulaJson(item.formula),
      rule: item.rule.name,
      uses: item.uses.map((u) => u.name),
      witness: item.witness ? termJson(item.witness) : null,
      hasBlock: item.block !== null,
      block: item.block ? eventsJson(item.block) : [],
    };
  });
}

function proofJson(p: ProofInfo): unknown {
  return {
    name: p.decl.name.name,
    about: p.decl.about.name,
    file: p.file,
    line: p.decl.pos.line,
    goal: formulaJson(p.decl.goal),
    steps: eventsJson(p.decl.steps),
  };
}

// ---- loading and static validation ----

export interface StepEntry {
  path: string;
  name: string;
  rule: string;
  uses: string[];
  formula: string;
  witness: string;
  node: ProofStep;
}

export interface ProofInfo {
  decl: ProofDecl;
  file: string;
  line: number;
  col: number;
  steps: StepEntry[];
  byName: Map<string, StepEntry>;
}

export interface SourceFile {
  path: string;
  source: string;
  program: Program;
  proofs: ProofInfo[];
}

export interface LoadedProject {
  files: SourceFile[];
  proofs: ProofInfo[];
  declared: string[];
}

function collectVelFiles(paths: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const walk = (path: string) => {
    let st;
    try {
      st = statSync(path);
    } catch {
      throw new ProofError({ code: "P001", message: `cannot read path \`${path}\``, expected: "an existing .vel file or directory", file: path, line: 1, col: 1 });
    }
    if (st.isDirectory()) {
      const entries = readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      for (const ent of entries) {
        if (ent.name.startsWith(".") || ent.name === "node_modules" || ent.name === "dist" || ent.name === "target") continue;
        walk(join(path, ent.name));
      }
      return;
    }
    if (!path.endsWith(".vel")) return;
    const key = resolve(path);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(path);
  };
  for (const path of paths) walk(path);
  return out;
}

function flattenSteps(items: ProofBlockItem[], prefix: string[], out: StepEntry[], byName: Map<string, StepEntry>): void {
  for (const item of items) {
    if (item.kind !== "proof_step") continue;
    const path = [...prefix, item.name.name].join(">");
    const entry: StepEntry = {
      path,
      name: item.name.name,
      rule: item.rule.name,
      uses: item.uses.map((u) => u.name),
      formula: proofFormulaText(item.formula),
      witness: item.witness ? proofTermText(item.witness) : "",
      node: item,
    };
    out.push(entry);
    if (!byName.has(item.name.name)) byName.set(item.name.name, entry);
    if (item.block) flattenSteps(item.block, [...prefix, item.name.name], out, byName);
  }
}

export function loadProject(paths: string[]): LoadedProject {
  const files: SourceFile[] = [];
  const proofs: ProofInfo[] = [];
  for (const file of collectVelFiles(paths)) {
    const source = readFileSync(file, "utf8");
    let program: Program;
    try {
      program = parseProgram(file, source);
    } catch (e) {
      const diag = (e as { diag?: { code?: string; message?: string; pos?: { file?: string; line?: number; col?: number }; help?: string } }).diag;
      if (diag) {
        throw new ProofError({
          code: diag.code ?? "P001",
          message: diag.message ?? String(e),
          expected: diag.help ?? "valid proof syntax",
          file: diag.pos?.file ?? file,
          line: diag.pos?.line ?? 1,
          col: diag.pos?.col ?? 1,
        });
      }
      throw e;
    }
    const fnNames = new Set<string>();
    for (const item of program.items) if (item.kind === "fn") fnNames.add(item.name.name);
    const fileProofs: ProofInfo[] = [];
    for (const item of program.items) {
      if (item.kind !== "proof") continue;
      if (!fnNames.has(item.about.name)) {
        throw new ProofError({
          code: "P010",
          theorem: item.name.name,
          message: `proof \`${item.name.name}\` is about \`${item.about.name}\`, but this file has no function named \`${item.about.name}\``,
          expected: "a function next to the proof in the same .vel file",
          file: item.about.pos.file,
          line: item.about.pos.line,
          col: item.about.pos.col,
        });
      }
      const steps: StepEntry[] = [];
      const byName = new Map<string, StepEntry>();
      flattenSteps(item.steps, [], steps, byName);
      const info: ProofInfo = {
        decl: item,
        file,
        line: item.pos.line,
        col: item.pos.col,
        steps,
        byName,
      };
      fileProofs.push(info);
      proofs.push(info);
    }
    files.push({ path: file, source, program, proofs: fileProofs });
  }
  const declared: string[] = [];
  const byTheorem = new Map<string, ProofInfo>();
  for (const p of proofs) {
    const name = p.decl.name.name;
    if (byTheorem.has(name)) {
      const first = byTheorem.get(name)!;
      throw new ProofError({
        code: "P007",
        theorem: name,
        message: `theorem \`${name}\` is declared more than once (first at ${first.file}:${first.line})`,
        expected: "unique theorem names across the project",
        file: p.file,
        line: p.line,
        col: p.col,
      });
    }
    byTheorem.set(name, p);
    declared.push(name);
  }
  // Dependency cycles are rejected before the kernel runs, with the steps named.
  const edges = new Map<string, { to: string; step: StepEntry; proof: ProofInfo }[]>();
  for (const p of proofs) {
    const list: { to: string; step: StepEntry; proof: ProofInfo }[] = [];
    for (const st of p.steps) {
      for (const use of st.uses) {
        if (byTheorem.has(use)) list.push({ to: use, step: st, proof: p });
      }
    }
    edges.set(p.decl.name.name, list);
  }
  const visiting = new Set<string>();
  const done = new Set<string>();
  const stack: string[] = [];
  const visit = (name: string) => {
    if (done.has(name)) return;
    if (visiting.has(name)) {
      const at = stack.indexOf(name);
      const cycle = [...stack.slice(at), name];
      const info = byTheorem.get(name)!;
      const edge = (edges.get(name) ?? []).find((e) => e.to === name || stack.includes(e.to));
      const step = edge?.step ?? info.steps[0];
      throw new ProofError({
        code: "P008",
        theorem: name,
        step: step?.name ?? "",
        message: `proof dependency cycle: ${cycle.join(" -> ")}`,
        expected: "an acyclic order where every lemma is proved before it is used",
        file: info.file,
        line: step?.node.pos.line ?? info.line,
        col: step?.node.pos.col ?? info.col,
      });
    }
    visiting.add(name);
    stack.push(name);
    for (const e of edges.get(name) ?? []) visit(e.to);
    stack.pop();
    visiting.delete(name);
    done.add(name);
  };
  for (const p of proofs) visit(p.decl.name.name);
  return { files, proofs, declared };
}

// ---- kernel runner ----

const KERNEL_DRIVER = `import std::proof
fn check(cert: String) -> String {
    return proof::check_certificate(cert)
}
fn main() {
    print("velith proof kernel driver")
}
`;

interface KernelOk {
  ok: true;
  theorems: { name: string; about: string; steps: number }[];
}

interface KernelErr {
  ok: false;
  code: string;
  theorem: string;
  step: string;
  message: string;
  expected: string;
}

type KernelResult = KernelOk | KernelErr;

let kernelProgram: WasmProgram | null = null;
let kernelCompileMs = 0;

function ensureKernel(): WasmProgram {
  if (kernelProgram) return kernelProgram;
  const t0 = performance.now();
  const bytes = buildWasm("proof_driver.vel", KERNEL_DRIVER);
  const program = instantiateWasm(bytes, () => {});
  kernelCompileMs = performance.now() - t0;
  kernelProgram = program;
  return program;
}

function runKernel(cert: unknown): { result: KernelResult; ms: number } {
  const program = ensureKernel();
  const t0 = performance.now();
  const ptr = program.writeString(JSON.stringify(cert));
  const check = program.instance.exports.check as (ptr: number) => number;
  const ret = check(ptr);
  const text = program.readString(ret);
  const ms = performance.now() - t0;
  return { result: JSON.parse(text) as KernelResult, ms };
}

export interface TheoremChecked {
  name: string;
  about: string;
  file: string;
  line: number;
  col: number;
  steps: number;
  ms: number;
}

export interface CheckedProject {
  loaded: LoadedProject;
  theorems: TheoremChecked[];
  totalSteps: number;
  totalMs: number;
  compileMs: number;
  premiseMap: Map<string, unknown>;
}

function kernelFailure(err: KernelErr, proof: ProofInfo, loaded: LoadedProject): ProofError {
  let file = proof.file;
  let line = proof.line;
  let col = proof.col;
  const target = proof.decl.name.name === err.theorem ? proof : loaded.proofs.find((p) => p.decl.name.name === err.theorem);
  if (target) {
    file = target.file;
    if (err.step) {
      const found = target.steps.find((s) => s.name === err.step) ?? target.byName.get(err.step);
      if (found) {
        line = found.node.pos.line;
        col = found.node.pos.col;
      }
    } else {
      line = target.line;
      col = target.col;
    }
  }
  return new ProofError({
    code: err.code,
    theorem: err.theorem,
    step: err.step,
    message: err.message,
    expected: err.expected,
    file,
    line,
    col,
  });
}

// ---- compiled enum Tree bridge (v0.82) ----
// When a proof file declares `enum Tree { Leaf, Node(Int, Tree, Tree) }`, a Tree proof
// is checked against that compiled enum only if the file's model functions have the
// exact recursion equations that the kernel uses. This is a finite syntactic check by
// the checker; the compiler type-checks and compiles the same functions.

const TREE_MODEL_FNS = new Set(["tsize", "tsum", "tmirror"]);

function collectTermFns(t: ProofTerm, out: Set<string>): void {
  if (t.kind !== "app") return;
  out.add(t.fn);
  for (const a of t.args) collectTermFns(a, out);
}

function collectFormulaFns(f: ProofFormula, fns: Set<string>, types: Set<string>): void {
  if (f.kind === "eq") {
    collectTermFns(f.left, fns);
    collectTermFns(f.right, fns);
  } else if (f.kind === "and" || f.kind === "imp") {
    collectFormulaFns(f.left, fns, types);
    collectFormulaFns(f.right, fns, types);
  } else {
    types.add(f.typeName);
    collectFormulaFns(f.body, fns, types);
  }
}

function proofSpecUsesTree(proof: ProofInfo): { fns: Set<string>; usesTree: boolean } {
  const fns = new Set<string>();
  const types = new Set<string>();
  const visit = (items: ProofBlockItem[]): void => {
    for (const item of items) {
      if (item.kind === "proof_assume") collectFormulaFns(item.formula, fns, types);
      if (item.kind === "proof_step") {
        collectFormulaFns(item.formula, fns, types);
        if (item.witness) collectTermFns(item.witness, fns);
        if (item.block) visit(item.block);
      }
    }
  };
  collectFormulaFns(proof.decl.goal, fns, types);
  visit(proof.decl.steps);
  const needed = new Set<string>();
  for (const n of fns) if (TREE_MODEL_FNS.has(n)) needed.add(n);
  const usesTree = types.has("Tree") || fns.has("leaf") || fns.has("node") || needed.size > 0;
  return { fns: needed, usesTree };
}

function astIdent(e: any, name?: string): boolean {
  return !!e && e.kind === "ident" && (name === undefined || e.name === name);
}

function astInt(e: any, value: string): boolean {
  return !!e && e.kind === "int" && String(e.value) === value;
}

function astCall(e: any, fn: string, args: string[]): boolean {
  return !!e && e.kind === "call" && e.callee === fn && e.args?.length === args.length && e.args.every((a: any, i: number) => astIdent(a, args[i]));
}

function astPlus(e: any, left: (e: any) => boolean, right: (e: any) => boolean): boolean {
  return !!e && e.kind === "binary" && e.op === "+" && left(e.left) && right(e.right);
}

function treeBridgeFail(proof: ProofInfo, message: string, expected: string, pos?: { file?: string; line?: number; col?: number }): never {
  throw new ProofError({
    code: "P013",
    theorem: proof.decl.name.name,
    message: `Tree model bridge: ${message}`,
    expected,
    file: pos?.file ?? proof.file,
    line: pos?.line ?? proof.line,
    col: pos?.col ?? proof.col,
  });
}

function checkTreeModelBridge(loaded: LoadedProject, proof: ProofInfo): void {
  const usage = proofSpecUsesTree(proof);
  if (!usage.usesTree) return;
  const file = loaded.files.find((f) => f.path === proof.file);
  if (!file) return;
  const enumDecl = file.program.items.find((it) => it.kind === "enum" && it.name.name === "Tree");
  // Files with no enum Tree keep the v0.81 kernel-model behaviour.
  if (!enumDecl || enumDecl.kind !== "enum") return;
  const variants = enumDecl.variants;
  const leaf = variants.find((v) => v.name.name === "Leaf");
  const node = variants.find((v) => v.name.name === "Node");
  const shapeOk = variants.length === 2 && !!leaf && leaf.fields.length === 0 && !!node &&
    node.fields.length === 3 && node.fields[0]!.name === "Int" && node.fields[0]!.args.length === 0 &&
    node.fields[1]!.name === "Tree" && node.fields[1]!.args.length === 0 &&
    node.fields[2]!.name === "Tree" && node.fields[2]!.args.length === 0;
  if (!shapeOk) {
    treeBridgeFail(proof, "enum Tree does not have the kernel shape Leaf | Node(Int, Tree, Tree)", "enum Tree { Leaf, Node(Int, Tree, Tree) }", enumDecl.pos);
  }
  const fnByName = new Map<string, FnDecl>();
  for (const it of file.program.items) if (it.kind === "fn" && !it.test) fnByName.set(it.name.name, it);
  for (const name of usage.fns) {
    const fn = fnByName.get(name);
    if (!fn) {
      treeBridgeFail(proof, `the proof uses the Tree model function ${name}(), but the file has no compiled fn ${name}`, `fn ${name} on the declared enum Tree next to the proof`, proof.decl.about.pos);
    }
    if (fn.typeParams.length > 0 || fn.params.length !== 1 || fn.params[0]!.type.name !== "Tree") {
      treeBridgeFail(proof, `fn ${name} does not take one Tree argument`, `fn ${name}(t: Tree)`, fn.pos);
    }
    const wantRet = name === "tmirror" ? "Tree" : "Int";
    if (!fn.returnType || fn.returnType.name !== wantRet || fn.returnType.args.length > 0) {
      treeBridgeFail(proof, `fn ${name} does not return ${wantRet}`, `fn ${name}(t: Tree) -> ${wantRet}`, fn.pos);
    }
    const stmts = fn.body.stmts;
    const ret = stmts.length === 1 ? stmts[0] : null;
    const m = ret && ret.kind === "return" && ret.value && ret.value.kind === "match" ? ret.value : null;
    const param = fn.params[0]!.name.name;
    if (!m || !astIdent(m.scrutinee, param) || m.arms.length !== 2) {
      treeBridgeFail(proof, `fn ${name} does not have one match over ${param} with exactly two arms`, `return match ${param} { Tree::Leaf => ..., Tree::Node(...) => ... }`, fn.pos);
    }
    if (m.arms.some((a: any) => a.guard)) {
      treeBridgeFail(proof, `fn ${name} must not use match guards in the Tree bridge`, "unguarded Tree::Leaf and Tree::Node arms", fn.pos);
    }
    const isTreePattern = (a: any, variant: string): boolean => a.pattern.kind === "variant" && a.pattern.enumName?.name === "Tree" && a.pattern.variant.name === variant;
    const leafArm = m.arms.find((a: any) => isTreePattern(a, "Leaf"));
    const nodeArm = m.arms.find((a: any) => isTreePattern(a, "Node"));
    const leafFields = leafArm && leafArm.pattern.kind === "variant" ? leafArm.pattern.fields : [];
    const nodeFields = nodeArm && nodeArm.pattern.kind === "variant" ? nodeArm.pattern.fields : [];
    if (!leafArm || !nodeArm || leafFields.length !== 0 || nodeFields.length !== 3 || nodeFields.some((f: any) => f.kind !== "binding" && f.kind !== "wildcard")) {
      treeBridgeFail(proof, `fn ${name} arms do not match Tree::Leaf and Tree::Node with three bindings`, "Tree::Leaf with 0 bindings and Tree::Node with 3 bindings", fn.pos);
    }
    const leafBodyOk = name === "tmirror"
      ? leafArm.body && leafArm.body.kind === "variant" && leafArm.body.enumName === "Tree" && leafArm.body.variant.name === "Leaf" && leafArm.body.args.length === 0
      : astInt(leafArm.body, "0");
    if (!leafBodyOk) {
      treeBridgeFail(proof, `fn ${name} has the wrong Tree::Leaf arm`, name === "tmirror" ? "Tree::Leaf => Tree::Leaf" : "Tree::Leaf => 0", leafArm.pos);
    }
    const b = nodeFields.map((x: any) => (x.kind === "binding" ? x.name.name : undefined));
    if (!b[1] || b[1] === "_" || !b[2] || b[2] === "_") {
      treeBridgeFail(proof, `fn ${name} must bind both children of Tree::Node`, "Tree::Node(label, left, right)", nodeArm.pos);
    }
    const body = nodeArm.body;
    if (name === "tsize") {
      const ok = astPlus(body, (e) => astInt(e, "1"), (e) => astPlus(e, (x) => astCall(x, "tsize", [b[1]]), (x) => astCall(x, "tsize", [b[2]])));
      if (!ok) treeBridgeFail(proof, "fn tsize does not match the kernel equation tsize(Node(_, l, r)) = 1 + (tsize(l) + tsize(r))", "Tree::Node(_, l, r) => 1 + (tsize(l) + tsize(r))", nodeArm.pos);
    } else if (name === "tsum") {
      const ok = (!b[0] || b[0] === "_") ? false : astPlus(body, (e) => astIdent(e, b[0]), (e) => astPlus(e, (x) => astCall(x, "tsum", [b[1]]), (x) => astCall(x, "tsum", [b[2]])));
      if (!ok) treeBridgeFail(proof, "fn tsum does not match the kernel equation tsum(Node(v, l, r)) = v + (tsum(l) + tsum(r))", "Tree::Node(v, l, r) => v + (tsum(l) + tsum(r))", nodeArm.pos);
    } else if (name === "tmirror") {
      const bodyOk = body && body.kind === "variant" && body.enumName === "Tree" && body.variant.name === "Node" &&
        body.args.length === 3 && (!b[0] || b[0] === "_" ? false : astIdent(body.args[0], b[0])) &&
        astCall(body.args[1], "tmirror", [b[2]]) && astCall(body.args[2], "tmirror", [b[1]]);
      if (!bodyOk) treeBridgeFail(proof, "fn tmirror does not match the kernel equation tmirror(Node(v, l, r)) = Node(v, tmirror(r), tmirror(l))", "Tree::Node(v, l, r) => Tree::Node(v, tmirror(r), tmirror(l))", nodeArm.pos);
    }
  }
}

// ---- compiled enum Chain bridge (v0.87) ----
// Chain is the second compiled enum proof type: End | Link(Int, Chain).
// Like the Tree bridge, it checks the source enum shape and exact model
// equations before the kernel runs; drift fails P013.

const CHAIN_MODEL_FNS = new Set(["clen", "cappend"]);

function proofSpecUsesChain(proof: ProofInfo): { fns: Set<string>; usesChain: boolean } {
  const fns = new Set<string>();
  const types = new Set<string>();
  const visit = (items: ProofBlockItem[]): void => {
    for (const item of items) {
      if (item.kind === "proof_assume") collectFormulaFns(item.formula, fns, types);
      if (item.kind === "proof_step") {
        collectFormulaFns(item.formula, fns, types);
        if (item.witness) collectTermFns(item.witness, fns);
        if (item.block) visit(item.block);
      }
    }
  };
  collectFormulaFns(proof.decl.goal, fns, types);
  visit(proof.decl.steps);
  const needed = new Set<string>();
  for (const n of fns) if (CHAIN_MODEL_FNS.has(n)) needed.add(n);
  const usesChain = types.has("Chain") || fns.has("end") || fns.has("link") || needed.size > 0;
  return { fns: needed, usesChain };
}

function chainBridgeFail(proof: ProofInfo, message: string, expected: string, pos?: { file?: string; line?: number; col?: number }): never {
  throw new ProofError({
    code: "P013",
    theorem: proof.decl.name.name,
    message: `Chain model bridge: ${message}`,
    expected,
    file: pos?.file ?? proof.file,
    line: pos?.line ?? proof.line,
    col: pos?.col ?? proof.col,
  });
}

function checkChainModelBridge(loaded: LoadedProject, proof: ProofInfo): void {
  const usage = proofSpecUsesChain(proof);
  if (!usage.usesChain) return;
  const file = loaded.files.find((f) => f.path === proof.file);
  if (!file) return;
  const enumDecl = file.program.items.find((it) => it.kind === "enum" && it.name.name === "Chain");
  if (!enumDecl || enumDecl.kind !== "enum") return;
  const variants = enumDecl.variants;
  const endV = variants.find((v) => v.name.name === "End");
  const linkV = variants.find((v) => v.name.name === "Link");
  const shapeOk = variants.length === 2 && !!endV && endV.fields.length === 0 && !!linkV &&
    linkV.fields.length === 2 && linkV.fields[0]!.name === "Int" && linkV.fields[0]!.args.length === 0 &&
    linkV.fields[1]!.name === "Chain" && linkV.fields[1]!.args.length === 0;
  if (!shapeOk) {
    chainBridgeFail(proof, "enum Chain does not have the kernel shape End | Link(Int, Chain)", "enum Chain { End, Link(Int, Chain) }", enumDecl.pos);
  }
  const fnByName = new Map<string, FnDecl>();
  for (const it of file.program.items) if (it.kind === "fn" && !it.test) fnByName.set(it.name.name, it);
  for (const name of usage.fns) {
    const fn = fnByName.get(name);
    if (!fn) {
      chainBridgeFail(proof, `the proof uses the Chain model function ${name}(), but the file has no compiled fn ${name}`, `fn ${name} on the declared enum Chain next to the proof`, proof.decl.about.pos);
    }
    if (name === "clen") {
      if (fn.typeParams.length > 0 || fn.params.length !== 1 || fn.params[0]!.type.name !== "Chain") {
        chainBridgeFail(proof, "fn clen does not take one Chain argument", "fn clen(c: Chain)", fn.pos);
      }
      if (!fn.returnType || fn.returnType.name !== "Int" || fn.returnType.args.length > 0) {
        chainBridgeFail(proof, "fn clen does not return Int", "fn clen(c: Chain) -> Int", fn.pos);
      }
      const stmts = fn.body.stmts;
      const ret = stmts.length === 1 ? stmts[0] : null;
      const m = ret && ret.kind === "return" && ret.value && ret.value.kind === "match" ? ret.value : null;
      const param = fn.params[0]!.name.name;
      if (!m || !astIdent(m.scrutinee, param) || m.arms.length !== 2) {
        chainBridgeFail(proof, `fn clen does not have one match over ${param} with exactly two arms`, `return match ${param} { Chain::End => 0, Chain::Link(_, rest) => 1 + clen(rest) }`, fn.pos);
      }
      if (m.arms.some((a: any) => a.guard)) {
        chainBridgeFail(proof, "fn clen must not use match guards in the Chain bridge", "unguarded Chain::End and Chain::Link arms", fn.pos);
      }
      const isChainPattern = (a: any, variant: string): boolean => a.pattern.kind === "variant" && a.pattern.enumName?.name === "Chain" && a.pattern.variant.name === variant;
      const endArm = m.arms.find((a: any) => isChainPattern(a, "End"));
      const linkArm = m.arms.find((a: any) => isChainPattern(a, "Link"));
      const linkFields = linkArm && linkArm.pattern.kind === "variant" ? linkArm.pattern.fields : [];
      if (!endArm || !linkArm || linkFields.length !== 2 || linkFields.some((f: any) => f.kind !== "binding" && f.kind !== "wildcard")) {
        chainBridgeFail(proof, "fn clen arms do not match Chain::End and Chain::Link with two bindings", "Chain::End with 0 bindings and Chain::Link with 2 bindings", fn.pos);
      }
      if (!astInt(endArm.body, "0")) {
        chainBridgeFail(proof, "fn clen has the wrong Chain::End arm", "Chain::End => 0", endArm.pos);
      }
      const rest = linkFields[1]!.kind === "binding" ? linkFields[1]!.name.name : undefined;
      if (!rest || rest === "_") {
        chainBridgeFail(proof, "fn clen must bind the rest of Chain::Link", "Chain::Link(_, rest)", linkArm.pos);
      }
      const ok = astPlus(linkArm.body, (e) => astInt(e, "1"), (e) => astCall(e, "clen", [rest]));
      if (!ok) chainBridgeFail(proof, "fn clen does not match the kernel equation clen(Link(_, rest)) = 1 + clen(rest)", "Chain::Link(_, rest) => 1 + clen(rest)", linkArm.pos);
    } else if (name === "cappend") {
      if (fn.typeParams.length > 0 || fn.params.length !== 2 || fn.params[0]!.type.name !== "Chain" || fn.params[1]!.type.name !== "Chain") {
        chainBridgeFail(proof, "fn cappend does not take two Chain arguments", "fn cappend(a: Chain, b: Chain)", fn.pos);
      }
      if (!fn.returnType || fn.returnType.name !== "Chain" || fn.returnType.args.length > 0) {
        chainBridgeFail(proof, "fn cappend does not return Chain", "fn cappend(a: Chain, b: Chain) -> Chain", fn.pos);
      }
      const stmts = fn.body.stmts;
      const ret = stmts.length === 1 ? stmts[0] : null;
      const m = ret && ret.kind === "return" && ret.value && ret.value.kind === "match" ? ret.value : null;
      const first = fn.params[0]!.name.name;
      const second = fn.params[1]!.name.name;
      if (!m || !astIdent(m.scrutinee, first) || m.arms.length !== 2) {
        chainBridgeFail(proof, `fn cappend does not have one match over ${first} with exactly two arms`, `return match ${first} { Chain::End => ${second}, Chain::Link(v, rest) => Chain::Link(v, cappend(rest, ${second})) }`, fn.pos);
      }
      if (m.arms.some((a: any) => a.guard)) {
        chainBridgeFail(proof, "fn cappend must not use match guards in the Chain bridge", "unguarded Chain::End and Chain::Link arms", fn.pos);
      }
      const isChainPattern = (a: any, variant: string): boolean => a.pattern.kind === "variant" && a.pattern.enumName?.name === "Chain" && a.pattern.variant.name === variant;
      const endArm = m.arms.find((a: any) => isChainPattern(a, "End"));
      const linkArm = m.arms.find((a: any) => isChainPattern(a, "Link"));
      const linkFields = linkArm && linkArm.pattern.kind === "variant" ? linkArm.pattern.fields : [];
      if (!endArm || !linkArm || linkFields.length !== 2 || linkFields.some((f: any) => f.kind !== "binding" && f.kind !== "wildcard")) {
        chainBridgeFail(proof, "fn cappend arms do not match Chain::End and Chain::Link with two bindings", "Chain::End with 0 bindings and Chain::Link with 2 bindings", fn.pos);
      }
      if (!astIdent(endArm.body, second)) {
        chainBridgeFail(proof, "fn cappend has the wrong Chain::End arm", `Chain::End => ${second}`, endArm.pos);
      }
      const label = linkFields[0]!.kind === "binding" ? linkFields[0]!.name.name : undefined;
      const rest = linkFields[1]!.kind === "binding" ? linkFields[1]!.name.name : undefined;
      if (!label || label === "_" || !rest || rest === "_") {
        chainBridgeFail(proof, "fn cappend must bind the label and the rest of Chain::Link", "Chain::Link(v, rest)", linkArm.pos);
      }
      const body = linkArm.body;
      const bodyOk = body && body.kind === "variant" && body.enumName === "Chain" && body.variant.name === "Link" &&
        body.args.length === 2 && astIdent(body.args[0], label) && astCall(body.args[1], "cappend", [rest, second]);
      if (!bodyOk) chainBridgeFail(proof, "fn cappend does not match the kernel equation cappend(Link(v, rest), b) = Link(v, cappend(rest, b))", "Chain::Link(v, rest) => Chain::Link(v, cappend(rest, b))", linkArm.pos);
    }
  }
}


// ---- user enum schema bridge (v0.88) ----
// Bounded general enum induction: one non-built-in enum declared in the proof
// file, fields only Int or the enum itself, and model functions that are single
// `return match firstParam { ... }` structural recursions with equations built
// from Int literals, field/parameter bindings, + - * and same-function calls on
// a recursive field. The compiled source is translated into a schema sent to
// the kernel; the kernel interprets those equations for reduce and checks the
// generic enum_induction rule. Anything outside the schema fails P013.

const SCHEMA_RESERVED_TERMS = new Set([
  "nil", "cons", "succ", "add", "mul", "min", "sub", "div", "leq", "len", "sum", "sum_pos", "product",
  "reverse", "sorted", "map_inc", "map_inc2", "sum_to", "append", "not", "andb", "orb",
  "iadd", "isub", "imul", "ineg", "ileq", "idiv", "irem", "ipos", "leaf", "node", "tsize",
  "tsum", "tmirror", "end", "link", "clen", "cappend", "bool", "eq", "and", "imp", "forall",
  "exists",
]);

interface SchemaVariantJson {
  owner: string;
  name: string;
  term: string;
  fields: string[];
}

interface SchemaFnJson {
  owner: string;
  name: string;
  ret: string;
  params: string[];
  eqCtor: string[];
  eqBody: unknown[];
}

interface EnumSchemaJson {
  names: string[];
  variants: SchemaVariantJson[];
  fns: SchemaFnJson[];
}

interface SchemaUsage {
  types: Set<string>;
  fns: Set<string>;
}

function collectProofSchemaUsage(proof: ProofInfo): SchemaUsage {
  const types = new Set<string>();
  const fns = new Set<string>();
  const visitTerm = (t: ProofTerm): void => {
    if (t.kind !== "app") return;
    fns.add(t.fn);
    for (const a of t.args) visitTerm(a);
  };
  const visitFormula = (f: ProofFormula): void => {
    if (f.kind === "eq") {
      visitTerm(f.left);
      visitTerm(f.right);
    } else if (f.kind === "and" || f.kind === "imp") {
      visitFormula(f.left);
      visitFormula(f.right);
    } else {
      types.add(f.typeName);
      visitFormula(f.body);
    }
  };
  const visitItems = (items: ProofBlockItem[]): void => {
    for (const item of items) {
      if (item.kind === "proof_given") types.add(item.typeName);
      if (item.kind === "proof_assume") visitFormula(item.formula);
      if (item.kind === "proof_step") {
        visitFormula(item.formula);
        if (item.witness) visitTerm(item.witness);
        if (item.block) visitItems(item.block);
      }
    }
  };
  visitFormula(proof.decl.goal);
  visitItems(proof.decl.steps);
  return { types, fns };
}

function lowerFirst(name: string): string {
  return name.length === 0 ? name : name[0]!.toLowerCase() + name.slice(1);
}

function schemaFail(proof: ProofInfo, message: string, expected: string, pos?: { file?: string; line?: number; col?: number }): never {
  throw new ProofError({
    code: "P013",
    theorem: proof.decl.name.name,
    message: `Enum schema bridge: ${message}`,
    expected,
    file: pos?.file ?? proof.file,
    line: pos?.line ?? proof.line,
    col: pos?.col ?? proof.col,
  });
}

function schemaTemplateFromExpr(
  proof: ProofInfo,
  fn: FnDecl,
  enumName: string,
  variantTerms: Map<string, string>,
  fieldIndex: Map<string, number>,
  fieldTypes: string[],
  paramIndex: Map<string, number>,
  expr: any,
): unknown {
  if (!expr) schemaFail(proof, `fn ${fn.name.name} has an empty match arm`, "an Int or enum expression", fn.pos);
  if (expr.kind === "int") {
    const n = Number(expr.value);
    if (!Number.isSafeInteger(n)) schemaFail(proof, `fn ${fn.name.name} has an integer outside the safe range`, "a safe Int literal", expr.pos);
    return n >= 0 ? ["nat", n] : ["int", n];
  }
  if (expr.kind === "bool") {
    return ["bool", Boolean(expr.value)];
  }
  if (expr.kind === "ident") {
    if (fieldIndex.has(expr.name)) {
      const idx = fieldIndex.get(expr.name)!;
      return ["var", `$f${idx}`];
    }
    if (paramIndex.has(expr.name)) {
      const idx = paramIndex.get(expr.name)!;
      if (idx === 0) schemaFail(proof, `fn ${fn.name.name} uses the matched enum argument as a value`, "only a recursive call may use the matched argument", expr.pos);
      return ["var", `$p${idx}`];
    }
    schemaFail(proof, `fn ${fn.name.name} uses an unsupported name \`${expr.name}\``, "a match field binding or another parameter", expr.pos);
  }
  if (expr.kind === "binary") {
    const map: Record<string, string> = { "+": "iadd", "-": "isub", "*": "imul" };
    const called = map[expr.op as string];
    if (!called) schemaFail(proof, `fn ${fn.name.name} uses operator \`${expr.op}\` in a model equation`, "only +, -, * on Int and same-function calls", expr.pos);
    return [
      "app",
      called,
      schemaTemplateFromExpr(proof, fn, enumName, variantTerms, fieldIndex, fieldTypes, paramIndex, expr.left),
      schemaTemplateFromExpr(proof, fn, enumName, variantTerms, fieldIndex, fieldTypes, paramIndex, expr.right),
    ];
  }
  if (expr.kind === "call") {
    if (expr.callee !== fn.name.name) {
      schemaFail(proof, `fn ${fn.name.name} calls \`${expr.callee}\` in a model equation`, "only the same model function on a recursive field", expr.pos);
    }
    if (expr.args.length !== fn.params.length) {
      schemaFail(proof, `recursive call to ${fn.name.name} has the wrong argument count`, "the same parameters as the function", expr.pos);
    }
    const first = expr.args[0];
    if (!first || first.kind !== "ident" || !fieldIndex.has(first.name)) {
      schemaFail(proof, `recursive call to ${fn.name.name} must start with a recursive field binding`, "a field bound by the matched variant pattern", expr.pos);
    }
    const fi = fieldIndex.get(first.name)!;
    if (fieldTypes[fi] !== enumName) {
      schemaFail(proof, `recursive call to ${fn.name.name} starts with field \`${first.name}\` of type ${fieldTypes[fi]}`, "a field of the same enum type", expr.pos);
    }
    const out: unknown[] = ["app", fn.name.name, ["var", `$f${fi}`]];
    for (let i = 1; i < expr.args.length; i++) {
      const a = expr.args[i];
      if (!a || a.kind !== "ident" || !paramIndex.has(a.name) || paramIndex.get(a.name)! !== i) {
        schemaFail(proof, `recursive call to ${fn.name.name} must pass parameter ${i} unchanged`, "the same extra parameter in the same position", expr.pos);
      }
      out.push(["var", `$p${i}`]);
    }
    return out;
  }
  if (expr.kind === "variant") {
    if (expr.enumName !== enumName) {
      schemaFail(proof, `fn ${fn.name.name} builds another enum \`${expr.enumName}\``, `only ${enumName} constructors`, expr.pos);
    }
    const term = variantTerms.get(expr.variant.name);
    if (!term) schemaFail(proof, `fn ${fn.name.name} uses unknown variant ${enumName}::${expr.variant.name}`, "a variant of the enum", expr.pos);
    const out: unknown[] = ["app", term];
    for (const a of expr.args) {
      out.push(schemaTemplateFromExpr(proof, fn, enumName, variantTerms, fieldIndex, fieldTypes, paramIndex, a));
    }
    return out;
  }
  schemaFail(proof, `fn ${fn.name.name} uses unsupported expression kind \`${expr.kind}\` in a model equation`, "Int or Bool literals, fields, parameters, + - *, constructors and recursive calls", expr.pos);
}

function buildEnumSchema(loaded: LoadedProject, proof: ProofInfo): EnumSchemaJson | null {
  const usage = collectProofSchemaUsage(proof);
  const file = loaded.files.find((f) => f.path === proof.file);
  if (!file) return null;
  const enums = file.program.items.filter(
    (it): it is Extract<Item, { kind: "enum" }> =>
      it.kind === "enum" && it.name.name !== "Tree" && it.name.name !== "Chain" &&
      it.name.name !== "Result" && it.name.name !== "Option",
  );
  const fnByName = new Map<string, FnDecl>();
  for (const it of file.program.items) {
    if (it.kind === "fn" && !it.test && !it.receiver) fnByName.set(it.name.name, it);
  }
  const usedEnums = enums.filter((e) => {
    if (usage.types.has(e.name.name)) return true;
    const terms = new Set(e.variants.map((v) => v.name.name.toLowerCase()));
    for (const fname of usage.fns) {
      const fn = fnByName.get(fname);
      if (fn && fn.params.length > 0 && fn.params[0]!.type.name === e.name.name) return true;
      if (terms.has(fname)) return true;
    }
    return false;
  });
  if (usedEnums.length === 0) return null;
  const names = usedEnums.map((e) => e.name.name);
  const variants: SchemaVariantJson[] = [];
  const variantTerms = new Map<string, Map<string, string>>();
  const variantFieldsByName = new Map<string, Map<string, string[]>>();
  const seenTerms = new Map<string, string>();
  for (const enumDecl of usedEnums) {
    const enumName = enumDecl.name.name;
    const terms = new Map<string, string>();
    const fieldsByVariant = new Map<string, string[]>();
    if (enumDecl.variants.length === 0) schemaFail(proof, `enum ${enumName} has no variants`, "at least one variant", enumDecl.pos);
    for (const v of enumDecl.variants) {
      const term = v.name.name.toLowerCase();
      if (SCHEMA_RESERVED_TERMS.has(term)) schemaFail(proof, `enum ${enumName} variant ${v.name.name} maps to reserved proof name \`${term}\``, "rename the variant", v.pos);
      if (seenTerms.has(term)) schemaFail(proof, `enum ${enumName} variant ${v.name.name} maps to proof name \`${term}\`, already used by ${seenTerms.get(term)}`, "unique variant names across the schema enums in this proof file", v.pos);
      seenTerms.set(term, `${enumName}::${v.name.name}`);
      const fields: string[] = [];
      for (const ft of v.fields) {
        if (ft.args.length > 0 || (ft.name !== "Int" && ft.name !== "Bool" && ft.name !== enumName)) {
          schemaFail(proof, `enum ${enumName} field type \`${ft.name}\` is outside the bounded schema`, `use only Int, Bool or ${enumName} fields`, ft.pos);
        }
        fields.push(ft.name);
      }
      variants.push({ owner: enumName, name: v.name.name, term, fields });
      terms.set(v.name.name, term);
      fieldsByVariant.set(v.name.name, fields);
    }
    variantTerms.set(enumName, terms);
    variantFieldsByName.set(enumName, fieldsByVariant);
  }
  const fns: SchemaFnJson[] = [];
  const usedFnNames: string[] = [];
  for (const fname of usage.fns) {
    const fn = fnByName.get(fname);
    if (fn && fn.params.length > 0 && names.includes(fn.params[0]!.type.name) && !usedFnNames.includes(fname)) usedFnNames.push(fname);
  }
  for (const fnName of usedFnNames) {
    const fn = fnByName.get(fnName)!;
    const enumName = fn.params[0]!.type.name;
    const enumDecl = usedEnums.find((e) => e.name.name === enumName)!;
    const enumVariants = variants.filter((v) => v.owner === enumName);
    if (fn.typeParams.length > 0) schemaFail(proof, `model fn ${fnName} cannot be generic`, "a non-generic model function", fn.pos);
    if (fn.returnType === null || fn.returnType.args.length > 0 || (fn.returnType.name !== "Int" && fn.returnType.name !== "Bool" && fn.returnType.name !== enumName)) {
      schemaFail(proof, `model fn ${fnName} must return Int, Bool or ${enumName}`, `fn ${fnName}(x: ${enumName}) -> Int`, fn.pos);
    }
    const paramTypes: string[] = [];
    for (const p of fn.params) {
      if (p.type.args.length > 0 || (p.type.name !== "Int" && p.type.name !== "Bool" && p.type.name !== enumName)) {
        schemaFail(proof, `model fn ${fnName} parameter \`${p.name.name}\` has type \`${p.type.name}\` outside the bounded schema`, "Int, Bool or the enum type", p.pos);
      }
      paramTypes.push(p.type.name);
    }
    const paramIndex = new Map<string, number>();
    fn.params.forEach((p, i) => paramIndex.set(p.name.name, i));
    const stmts = fn.body.stmts;
    const ret = stmts.length === 1 ? stmts[0] : null;
    const match = ret && ret.kind === "return" && ret.value && ret.value.kind === "match" ? ret.value : null;
    if (!match || !astIdent(match.scrutinee, fn.params[0]!.name.name) || match.arms.some((a: any) => a.guard)) {
      schemaFail(proof, `model fn ${fnName} must be one unguarded match over \`${fn.params[0]!.name.name}\``, `return match ${fn.params[0]!.name.name} { ${enumName}::Variant(...) => ... }`, fn.pos);
    }
    if (match.arms.length !== enumVariants.length) {
      schemaFail(proof, `model fn ${fnName} must have one arm per ${enumName} variant`, `arms for all ${enumVariants.length} variants`, fn.pos);
    }
    const eqCtor: string[] = [];
    const eqBody: unknown[] = [];
    for (const v of enumDecl.variants) {
      const arm = match.arms.find((a: any) => a.pattern.kind === "variant" && a.pattern.enumName?.name === enumName && a.pattern.variant.name === v.name.name);
      if (!arm || arm.pattern.kind !== "variant") schemaFail(proof, `model fn ${fnName} is missing the ${enumName}::${v.name.name} arm`, "one arm per variant", fn.pos);
      const fields = arm.pattern.fields;
      if (fields.length !== v.fields.length) schemaFail(proof, `model fn ${fnName} matches ${enumName}::${v.name.name} with ${fields.length} fields, expected ${v.fields.length}`, "one pattern binding per field", arm.pos);
      const fieldIndex = new Map<string, number>();
      const fieldTypes = variantFieldsByName.get(enumName)!.get(v.name.name)!;
      fields.forEach((p: any, i: number) => {
        if (p.kind === "binding") {
          if (fieldIndex.has(p.name.name)) schemaFail(proof, `model fn ${fnName} binds field \`${p.name.name}\` twice`, "distinct field names", p.pos);
          fieldIndex.set(p.name.name, i);
        } else if (p.kind !== "wildcard") {
          schemaFail(proof, `model fn ${fnName} uses a nested pattern in the ${v.name.name} arm`, "plain names or _ for fields", p.pos);
        }
      });
      eqCtor.push(v.name.name);
      eqBody.push(schemaTemplateFromExpr(proof, fn, enumName, variantTerms.get(enumName)!, fieldIndex, fieldTypes, paramIndex, arm.body));
    }
    fns.push({ owner: enumName, name: fnName, ret: fn.returnType.name, params: paramTypes, eqCtor, eqBody });
  }
  return { names, variants, fns };
}

export function checkProject(loaded: LoadedProject): CheckedProject {
  const theorems: TheoremChecked[] = [];
  const premises: { name: string; goal: unknown }[] = [];
  const premiseMap = new Map<string, unknown>();
  let totalMs = 0;
  let totalSteps = 0;
  for (const proof of loaded.proofs) {
    checkTreeModelBridge(loaded, proof);
    checkChainModelBridge(loaded, proof);
    const schema = buildEnumSchema(loaded, proof);
    const cert = schema
      ? { declared: loaded.declared, premises, proofs: [proofJson(proof)], schema }
      : { declared: loaded.declared, premises, proofs: [proofJson(proof)] };
        const { result, ms } = runKernel(cert);
    totalMs += ms;
    if (!result.ok) throw kernelFailure(result, proof, loaded);
    const r = result.theorems[0]!;
    if (!r || r.name !== proof.decl.name.name) {
      throw new ProofError({
        code: "P001",
        theorem: proof.decl.name.name,
        message: "kernel returned an unexpected theorem result",
        expected: "one checked result for the theorem just sent",
        file: proof.file,
        line: proof.line,
        col: proof.col,
      });
    }
    const goal = formulaJson(proof.decl.goal);
    premises.push({ name: r.name, goal });
    premiseMap.set(r.name, goal);
    totalSteps += r.steps;
    theorems.push({
      name: r.name,
      about: r.about,
      file: proof.file,
      line: proof.line,
      col: proof.col,
      steps: r.steps,
      ms,
    });
  }
  return { loaded, theorems, totalSteps, totalMs, compileMs: kernelCompileMs, premiseMap };
}

export function provePaths(paths: string[]): CheckedProject {
  return checkProject(loadProject(paths));
}

export function formatProofError(err: ProofError): string {
  const where = err.file ? `${err.file}:${err.line}:${err.col}` : `line ${err.line}`;
  const lines = [`error[${err.code}]: ${err.message}`, ` --> ${where}`];
  if (err.theorem) lines.push(`  theorem: ${err.theorem}${err.step ? `, step: ${err.step}` : ""}`);
  if (err.expected) lines.push(`  expected: ${err.expected}`);
  return lines.join("\n");
}

// ---- explanation generation and claim re-checking ----

function docDescription(source: string, fn: FnDecl): string {
  const before = source.slice(0, fn.pos.offset ?? 0).split("\n");
  // Drop the partial line containing the declaration itself's indentation.
  const lines = before.slice(0, Math.max(0, before.length - 1));
  const out: string[] = [];
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]!.trim();
    if (!line.startsWith("//")) break;
    out.unshift(line.replace(/^\/\/\s?/, ""));
  }
  return out.join(" ").trim() || "No description comment in source.";
}

function functionSourceHash(source: string, fn: FnDecl): string {
  const start = fn.pos.offset ?? 0;
  const bodyEnd = fn.body.endOffset;
  const end = bodyEnd !== undefined ? bodyEnd + 1 : source.indexOf("}", start) + 1;
  const slice = source.slice(start, end > start ? end : undefined);
  return createHash("sha256").update(slice).digest("hex");
}

function functionSignature(fn: FnDecl): string {
  const params = fn.params.map((p) => `${p.name.name}: ${typeText(p.type)}`).join(", ");
  const ret = fn.returnType ? ` -> ${typeText(fn.returnType)}` : "";
  return `fn ${fn.name.name}(${params})${ret}`;
}

function typeText(t: { name: string; args: { name: string; args: unknown[] }[] }): string {
  if (t.args.length === 0) return t.name;
  return `${t.name}<${t.args.map((a) => typeText(a as never)).join(", ")}>`;
}

const RULE_HELP: Record<string, string> = {
  refl: "a reflexive equality, checked by reducing both sides",
  reduce: "both sides reduce to the same term using the kernel definitions",
  unfold: "both sides reduce to the same term using the kernel definitions",
  sym: "the cited equality reversed",
  trans: "chaining two cited equalities",
  subst: "replacing one occurrence of one side of the cited equality",
  hyp: "restating a cited fact",
  and_intro: "combining two cited facts with conjunction",
  and_left: "taking the left side of a cited conjunction",
  and_right: "taking the right side of a cited conjunction",
  imp_elim: "applying a cited implication to its cited antecedent",
  forall_elim: "instantiating a cited forall with the given witness",
  exists_intro: "witnessing a cited body for the existential",
  exists_elim: "eliminating a cited existential through a forall implication",
  nat_induction: "natural-number induction from the cited base and step facts",
  list_induction: "list induction from the cited base and step facts",
  int_induction: "integer induction from the cited base, up step and down step facts",
  bool_cases: "case split on a Bool value from the cited true and false facts",
  tree_induction: "binary-tree induction from the cited leaf and node facts",
  chain_induction: "linked-chain induction from the cited end and link facts",
  enum_induction: "user-enum induction from the one fact per variant, using the file's bounded enum schema",
  intro: "introducing the block's given variables and assumptions",
};

interface Claims {
  map: Map<string, string>;
  order: string[];
  entryKeys: Map<string, string[]>;
}

function addClaim(claims: Claims, key: string, value: string, entryKey: string): void {
  if (claims.map.has(key)) return;
  claims.map.set(key, value);
  claims.order.push(key);
  const list = claims.entryKeys.get(entryKey) ?? [];
  list.push(key);
  claims.entryKeys.set(entryKey, list);
}

function escapeClaimValue(v: string): string {
  return v.replace(/\s*\n\s*/g, " ").trim();
}

interface ExplanationModel {
  file: string;
  checked: CheckedProject;
  proofs: ProofInfo[];
  functions: FnDecl[];
  descriptions: Map<string, string>;
  hashes: Map<string, string>;
  signatures: Map<string, string>;
}

function buildModel(file: string): ExplanationModel {
  const loaded = loadProject([file]);
  const checked = checkProject(loaded);
  const proofs = loaded.proofs;
  const sourceFile = loaded.files[0]!;
  const fnByName = new Map<string, FnDecl>();
  for (const item of sourceFile.program.items) {
    if (item.kind === "fn" && !item.test) fnByName.set(item.name.name, item);
  }
  const functions: FnDecl[] = [];
  const seenFn = new Set<string>();
  for (const p of proofs) {
    const name = p.decl.about.name;
    const fn = fnByName.get(name);
    if (fn && !seenFn.has(name)) {
      seenFn.add(name);
      functions.push(fn);
    }
  }
  const descriptions = new Map<string, string>();
  const hashes = new Map<string, string>();
  const signatures = new Map<string, string>();
  for (const fn of functions) {
    descriptions.set(fn.name.name, escapeClaimValue(docDescription(sourceFile.source, fn)));
    hashes.set(fn.name.name, functionSourceHash(sourceFile.source, fn));
    signatures.set(fn.name.name, functionSignature(fn));
  }
  return { file, checked, proofs, functions, descriptions, hashes, signatures };
}

function buildClaims(model: ExplanationModel): Claims {
  const claims: Claims = { map: new Map(), order: [], entryKeys: new Map() };
  for (const fn of model.functions) {
    const name = fn.name.name;
    const entryKey = `function ${name}`;
    addClaim(claims, `code ${name}`, model.hashes.get(name)!, entryKey);
    addClaim(claims, `description ${name}`, model.descriptions.get(name)!, entryKey);
  }
  const byName = new Map(model.checked.theorems.map((t) => [t.name, t]));
  for (const proof of model.proofs) {
    const name = proof.decl.name.name;
    const entryKey = `theorem ${name}`;
    addClaim(claims, `about ${name}`, proof.decl.about.name, entryKey);
    const checked = byName.get(name)!;
    addClaim(claims, `proof ${name}`, `checked ${checked.steps} steps`, entryKey);
    addClaim(claims, `promise ${name}`, proofFormulaText(proof.decl.goal), entryKey);
    for (const st of proof.steps) {
      const uses = st.uses.length > 0 ? st.uses.join(", ") : "-";
      addClaim(claims, `step ${name}/${st.path}`, `rule ${st.rule} uses ${uses} formula ${st.formula}`, entryKey);
    }
  }
  return claims;
}

function renderExplanation(model: ExplanationModel, claims: Claims): string {
  const lines: string[] = [];
  lines.push(`Velith explanation: ${model.file}`);
  lines.push("Generated by `velith explain` from the source. Every Claim line below is re-checked");
  lines.push("against the kernel and the source code by `velith explain --check`.");
  lines.push("");
  lines.push(`Kernel: ${KERNEL_FILE} (checked by the Velith compiler and run as WebAssembly)`);
  lines.push(`Theorems checked: ${model.checked.theorems.length}, steps: ${model.checked.totalSteps}`);
  lines.push("");
  const fnEntry = new Map<string, string>();
  for (const fn of model.functions) {
    const name = fn.name.name;
    fnEntry.set(name, `function ${name}`);
    lines.push(`Function ${name} (line ${fn.pos.line})`);
    lines.push(`  Signature: ${model.signatures.get(name)}`);
    lines.push(`  What it does: ${model.descriptions.get(name)}`);
    lines.push(`  Code SHA-256: ${model.hashes.get(name)}`);
  }
  lines.push("");
  const byName = new Map(model.checked.theorems.map((t) => [t.name, t]));
  for (const proof of model.proofs) {
    const name = proof.decl.name.name;
    const checked = byName.get(name)!;
    lines.push(`Theorem ${name} (line ${proof.line}), about ${proof.decl.about.name}`);
    lines.push(`  Checked: ${checked.steps} steps in ${checked.ms.toFixed(3)} ms`);
    lines.push(`  Promise: ${proofFormulaText(proof.decl.goal)}`);
    for (const st of proof.steps) {
      const uses = st.uses.length > 0 ? st.uses.join(", ") : "no cited facts";
      lines.push(`  Step ${st.path} (line ${st.node.pos.line}): ${st.formula}`);
      lines.push(`    What it relies on: rule \`${st.rule}\` (${RULE_HELP[st.rule] ?? "named kernel rule"}); ${uses}`);
    }
    lines.push("");
  }
  lines.push("Claims (machine-checked; do not edit by hand)");
  for (const key of claims.order) {
    lines.push(`Claim ${key}: ${claims.map.get(key)}`);
  }
  lines.push("");
  return lines.join("\n");
}

function parseClaimLines(text: string): { key: string; value: string; line: number }[] {
  const out: { key: string; value: string; line: number }[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.startsWith("Claim ")) continue;
    const rest = line.slice("Claim ".length);
    const cut = rest.indexOf(": ");
    if (cut < 0) {
      out.push({ key: rest.trim(), value: "", line: i + 1 });
    } else {
      out.push({ key: rest.slice(0, cut).trim(), value: rest.slice(cut + 2), line: i + 1 });
    }
  }
  return out;
}

export function explanationPath(file: string): string {
  return file.endsWith(".vel") ? `${file.slice(0, -4)}.explain.txt` : `${file}.explain.txt`;
}

export function checkExplanationText(file: string, text: string): { claims: number; model: ExplanationModel } {
  const model = buildModel(file);
  const expected = buildClaims(model);
  const actual = parseClaimLines(text);
  const seen = new Set<string>();
  for (const claim of actual) {
    if (seen.has(claim.key)) {
      throw new ProofError({
        code: "P012",
        message: `explanation claim \`${claim.key}\` appears more than once (line ${claim.line})`,
        expected: "one Claim line per claim",
        file: explanationPath(file),
        line: claim.line,
        col: 1,
      });
    }
    seen.add(claim.key);
    if (!expected.map.has(claim.key)) {
      throw new ProofError({
        code: "P012",
        message: `explanation claim \`${claim.key}\` no longer holds: the source has no such claim`,
        expected: "remove or regenerate the stale claim",
        file: explanationPath(file),
        line: claim.line,
        col: 1,
      });
    }
    const want = expected.map.get(claim.key)!;
    if (claim.value !== want) {
      throw new ProofError({
        code: "P012",
        message: `explanation claim \`${claim.key}\` no longer holds: expected \`${want}\`, found \`${claim.value}\``,
        expected: "regenerate the explanation with `velith explain`",
        file: explanationPath(file),
        line: claim.line,
        col: 1,
      });
    }
  }
  for (const key of expected.order) {
    if (!seen.has(key)) {
      throw new ProofError({
        code: "P012",
        message: `explanation is missing the claim \`${key}\``,
        expected: "regenerate the explanation with `velith explain`",
        file: explanationPath(file),
        line: 1,
        col: 1,
      });
    }
  }
  return { claims: actual.length, model };
}

export function explainFile(file: string, opts: { checkOnly: boolean }): { path: string; claims: number; model: ExplanationModel; text?: string } {
  const outPath = explanationPath(file);
  if (opts.checkOnly) {
    if (!existsSync(outPath)) {
      throw new ProofError({
        code: "P011",
        message: `explanation file \`${outPath}\` does not exist`,
        expected: "generate it with `velith explain`",
        file: outPath,
        line: 1,
        col: 1,
      });
    }
    const text = readFileSync(outPath, "utf8");
    const { claims, model } = checkExplanationText(file, text);
    return { path: outPath, claims, model };
  }
  const model = buildModel(file);
  const claims = buildClaims(model);
  const text = renderExplanation(model, claims);
  writeFileSync(outPath, text);
  const checked = checkExplanationText(file, text);
  return { path: outPath, claims: checked.claims, model, text };
}

// Exposed for tests and docs: count theorem steps in a parsed program.
export function countProofSteps(items: Item[]): number {
  let n = 0;
  const walk = (xs: ProofBlockItem[]) => {
    for (const x of xs) {
      if (x.kind === "proof_step") {
        n += 1;
        if (x.block) walk(x.block);
      }
    }
  };
  for (const item of items) if (item.kind === "proof") walk(item.steps);
  return n;
}

export function kernelFilePath(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "../../stdlib/proof.vel");
}

export function proofKernelLines(): number {
  const src = readFileSync(kernelFilePath(), "utf8");
  return src.split("\n").length - (src.endsWith("\n") ? 1 : 0);
}

export function sourceLines(file: string): number {
  const src = readFileSync(file, "utf8");
  return src.split("\n").length - (src.endsWith("\n") ? 1 : 0);
}

export function functionHashFor(source: string, fn: FnDecl): string {
  return functionSourceHash(source, fn);
}

export function functionDescriptionFor(source: string, fn: FnDecl): string {
  return docDescription(source, fn);
}

export function blockEnd(block: Block): number | undefined {
  return block.endOffset;
}

export function fileBase(file: string): string {
  return basename(file);
}

/** Check the proofs in one in-memory source file (used by the LSP diagnostics). */
export function proveSourceText(file: string, source: string): CheckedProject {
  let program: Program;
  try {
    program = parseProgram(file, source);
  } catch (e) {
    const diag = (e as { diag?: { code?: string; message?: string; pos?: { file?: string; line?: number; col?: number }; help?: string } }).diag;
    if (diag) {
      throw new ProofError({
        code: diag.code ?? "P001",
        message: diag.message ?? String(e),
        expected: diag.help ?? "valid proof syntax",
        file: diag.pos?.file ?? file,
        line: diag.pos?.line ?? 1,
        col: diag.pos?.col ?? 1,
      });
    }
    throw e;
  }
  const fnNames = new Set<string>();
  for (const item of program.items) if (item.kind === "fn") fnNames.add(item.name.name);
  const proofs: ProofInfo[] = [];
  for (const item of program.items) {
    if (item.kind !== "proof") continue;
    if (!fnNames.has(item.about.name)) {
      throw new ProofError({
        code: "P010",
        theorem: item.name.name,
        message: `proof \`${item.name.name}\` is about \`${item.about.name}\`, but this file has no function named \`${item.about.name}\``,
        expected: "a function next to the proof in the same .vel file",
        file: item.about.pos.file,
        line: item.about.pos.line,
        col: item.about.pos.col,
      });
    }
    const steps: StepEntry[] = [];
    const byName = new Map<string, StepEntry>();
    flattenSteps(item.steps, [], steps, byName);
    proofs.push({ decl: item, file, line: item.pos.line, col: item.pos.col, steps, byName });
  }
  const declared = proofs.map((p) => p.decl.name.name);
  const loaded: LoadedProject = {
    files: [{ path: file, source, program, proofs }],
    proofs,
    declared,
  };
  return checkProject(loaded);
}

function lineAtOffset(source: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < source.length; i++) if (source.charCodeAt(i) === 10) line++;
  return line;
}

function lastLineOfStep(source: string, step: ProofStep): number {
  const end = step.endOffset ?? step.pos.offset ?? 0;
  return lineAtOffset(source, end);
}

/** Hover text for a proof declaration or step at a source offset. */
export function proofHoverAt(source: string, offset: number): string | null {
  let program: Program;
  try {
    program = parseProgram("<hover>", source);
  } catch {
    return null;
  }
  const line = lineAtOffset(source, offset);
  for (const item of program.items) {
    if (item.kind !== "proof") continue;
    const endLine = item.closeOffset !== undefined ? lineAtOffset(source, item.closeOffset) : item.pos.line;
    if (line < item.pos.line || line > endLine) continue;
    const lines: string[] = [];
    lines.push(`**proof \`${item.name.name}\`** about \`${item.about.name}\``);
    lines.push(`goal: \`${proofFormulaText(item.goal)}\``);
    let best: ProofStep | null = null;
    let bestLine = -1;
    const visit = (items: ProofBlockItem[]) => {
      for (const it of items) {
        if (it.kind !== "proof_step") continue;
        const start = it.pos.line;
        const end = lastLineOfStep(source, it);
        if (line >= start && line <= end && start >= bestLine) {
          best = it;
          bestLine = start;
        }
        if (it.block && line >= start && line <= end) visit(it.block);
      }
    };
    visit(item.steps);
    if (best) {
      const st = best as ProofStep;
      lines.push(`**step \`${st.name.name}\`** by \`${st.rule.name}\`: \`${proofFormulaText(st.formula)}\``);
      const help = RULE_HELP[st.rule.name];
      if (help) lines.push(`rule: ${help}`);
      if (st.uses.length > 0) lines.push(`uses: ${st.uses.map((u) => `\`${u.name}\``).join(", ")}`);
      if (st.witness) lines.push(`witness: \`${proofTermText(st.witness)}\``);
    }
    return lines.join("\n\n");
  }
  return null;
}
