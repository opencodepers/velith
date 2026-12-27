// Module loader: resolves imports, detects cycles, and merges files into one checked program.
// One file is one module. Imported top-level items get an internal prefix so names never clash.

import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  Block,
  EnumDecl,
  Expr,
  FnDecl,
  IfStmt,
  ImportDecl,
  Item,
  Pattern,
  Program,
  Stmt,
  StructDecl,
  TypeExpr,
} from "./ast.ts";
import { err } from "./diagnostics.ts";
import { IO_FUNCTIONS, ioExportName, ioModuleName } from "./io.ts";
import { MATH_CONSTANTS, MATH_FUNCTIONS, mathExportName, mathModuleName } from "./math.ts";
import { CRYPTO_FUNCTIONS, cryptoExportName } from "./crypto.ts";
import { NET_FUNCTIONS, netExportName } from "./net.ts";
import { parseProgram } from "./parser.ts";
import { WEB_FUNCTIONS, webExportName } from "./web.ts";

type ExportKind = "fn" | "struct" | "enum" | "type";

// Standard library modules live at the repository root in stdlib/.
// They get stable internal prefixes so the checker can recognize tensor ops.
const STDLIB_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../stdlib");
const STDLIB_NAMES = new Set(["proof", "mathproof", "animproof", "wideproof", "mat4", "timeline", "clip", "tensor", "nn", "json", "json_file", "text", "time", "format", "net", "http", "crypto", "tls", "sig", "x509", "tls_client", "tls_server", "ws", "auth", "argon2", "totp", "qr", "smtp", "cbor", "webauthn", "dkim"]);

export interface PackageInfo {
  /** Package name from its own velith.toml. */
  name: string;
  /** Absolute path to the package entry file. */
  entry: string;
  /** Absolute path to the package folder (the folder with its velith.toml). */
  dir: string;
}

export interface ModuleLoadOptions {
  /** Virtual project files keyed by file name, for example `main.vel`.
   * When set, imports resolve in this map instead of the host filesystem. */
  files?: Map<string, string>;
  /** Virtual standard library modules keyed by module name, for example `tensor`. */
  stdlib?: Map<string, string>;
  /** Path dependencies from velith.toml, keyed by package name. */
  packages?: Map<string, PackageInfo>;
  /** Extra folders searched for plain module imports (dependency entry folders). */
  searchDirs?: string[];
  /** In-memory source overrides keyed by absolute path, for open editor buffers. */
  overrides?: Map<string, string>;
}

/** Strip `std::` or `std/` from a standard library module name. */
export function stdlibBaseName(name: string): string {
  if (name.startsWith("std::")) return name.slice(5);
  if (name.startsWith("std/")) return name.slice(4);
  return name;
}

/** Default alias for an import: the last part of `std::json` or `std/json` is `json`. */
export function defaultImportAlias(name: string): string {
  const cut = Math.max(name.lastIndexOf("::"), name.lastIndexOf("/"));
  return cut >= 0 ? name.slice(cut + (name[cut] === ":" ? 2 : 1)) : name;
}

interface ImportTarget {
  alias: string;
  pos: ImportDecl["pos"];
  module: LoadedModule;
}

/** Join a virtual project path without depending on the host working directory. */
function virtualJoin(dir: string, rel: string): string {
  if (dir === "." || dir === "" || dir === "/") return rel;
  return `${dir.replace(/\/+$/, "")}/${rel}`;
}

interface LoadedModule {
  path: string;
  prefix: string;
  exports: Map<string, { canonical: string; kind: ExportKind; arity?: number; public: boolean }>;
  items: Item[];
}

interface FileContext {
  path: string;
  prefix: string;
  isRoot: boolean;
  own: Map<string, { canonical: string; kind: ExportKind; arity?: number; public: boolean }>;
  imports: Map<string, ImportTarget>;
  localFns: Set<string>;
}

class ModuleLoader {
  private cache = new Map<string, LoadedModule>();
  private loading = new Map<string, number>(); // path -> index in stack
  private stack: string[] = [];
  private completed: LoadedModule[] = [];
  private counter = 0;
  private rootPath = "";
  private builtinWeb: LoadedModule | null = null;
  private builtinIo: LoadedModule | null = null;
  private builtinMath: LoadedModule | null = null;
  private options: ModuleLoadOptions;

  constructor(options: ModuleLoadOptions = {}) {
    this.options = options;
  }

  private get virtual(): boolean {
    return this.options.files !== undefined;
  }

  private virtualSource(path: string): string | undefined {
    const files = this.options.files;
    if (files) {
      const local = files.get(path);
      if (local !== undefined) return local;
      if (path.startsWith("stdlib/") && path.endsWith(".vel")) {
        return this.options.stdlib?.get(path.slice("stdlib/".length, -4));
      }
    }
    return undefined;
  }

  private overrideFor(path: string): string | undefined {
    if (!this.options.overrides) return undefined;
    const direct = this.options.overrides.get(path);
    if (direct !== undefined) return direct;
    return this.options.overrides.get(resolve(path));
  }

  private fileExists(path: string): boolean {
    if (this.virtual) return this.virtualSource(path) !== undefined;
    if (this.overrideFor(path) !== undefined) return true;
    return existsSync(path);
  }

  private stdlibNameForPath(absPath: string): string | null {
    const base = basename(absPath);
    if (!base.endsWith(".vel")) return null;
    const name = base.slice(0, -4);
    if (this.virtual) {
      if (dirname(absPath) !== "stdlib" && !absPath.startsWith("stdlib/")) return null;
      return this.options.stdlib?.has(name) ? name : null;
    }
    if (dirname(absPath) !== STDLIB_DIR) return null;
    return STDLIB_NAMES.has(name) ? name : null;
  }

  loadRoot(file: string, source: string): Program {
    const abs = this.virtual ? file : resolve(file);
    this.rootPath = abs;
    const program = parseProgram(file, source);
    this.loadModule(program, abs, file, true);
    const items: Item[] = [];
    for (const m of this.completed) items.push(...m.items);
    return { imports: [], items };
  }

  private loadModule(program: Program, absPath: string, displayFile: string, isRoot: boolean): LoadedModule {
    const existing = this.cache.get(absPath);
    if (existing) return existing;
    if (this.loading.has(absPath)) this.cycleError(program, absPath);

    const stdlibName = this.stdlibNameForPath(absPath);
    const prefix = isRoot ? "" : stdlibName !== null ? `__std_${stdlibName}__` : `__mod${++this.counter}__`;
    // v0.86 visibility: remember the source module of every declaration so the
    // checker can reject cross-module private fields and methods.
    const moduleName = isRoot ? "" : stdlibName !== null ? `std::${stdlibName}` : basename(absPath, ".vel");
    this.loading.set(absPath, this.stack.length);
    this.stack.push(absPath);

    // Resolve this file's imports first, recursively loading each target module.
    const imports = new Map<string, ImportTarget>();
    for (const imp of program.imports) {
      const rawName = imp.module.name;
      const alias = imp.alias ? imp.alias.name : defaultImportAlias(rawName);
      if (imports.has(alias)) {
        throw err("E0406", `module alias \`${alias}\` is imported more than once`, imp.alias ? imp.alias.pos : imp.module.pos, alias.length, "give each import a different alias");
      }
      const register = (target: LoadedModule): void => {
        imports.set(alias, { alias, pos: imp.pos, module: target });
        // `import std::io` can be called as `io::read_file` or `std::io::read_file`.
        if (rawName !== alias && !imports.has(rawName)) {
          imports.set(rawName, { alias: rawName, pos: imp.pos, module: target });
        }
      };
      if (rawName === "web") {
        register(this.webModule());
        continue;
      }
      if (ioModuleName(rawName) !== null) {
        register(this.ioModule());
        continue;
      }
      const baseName = stdlibBaseName(rawName);
      let targetPath = this.virtual
        ? virtualJoin(dirname(absPath), `${rawName}.vel`)
        : resolve(dirname(absPath), `${rawName}.vel`);
      if (mathModuleName(rawName) !== null && (rawName !== "math" || !this.fileExists(targetPath))) {
        register(this.mathModule());
        continue;
      }
      if (!this.fileExists(targetPath)) {
        // Dependency package: package names with `-` are imported with `_` (v0.18),
        // for example package `velith-text` is imported as `import velith_text`.
        const pkg = this.options.packages?.get(rawName) ?? this.options.packages?.get(rawName.replace(/_/g, "-"));
        if (pkg && !this.virtual && this.fileExists(pkg.entry)) {
          targetPath = pkg.entry;
        } else {
          // Plain module files from dependency entry folders.
          let found = false;
          if (!this.virtual) {
            for (const dir of this.options.searchDirs ?? []) {
              const candidate = resolve(dir, `${rawName}.vel`);
              if (existsSync(candidate)) {
                targetPath = candidate;
                found = true;
                break;
              }
            }
          }
          if (!found) {
            if (this.virtual) {
              if (this.options.stdlib?.has(baseName)) targetPath = `stdlib/${baseName}.vel`;
            } else {
              const stdlibPath = resolve(STDLIB_DIR, `${baseName}.vel`);
              if (STDLIB_NAMES.has(baseName) && existsSync(stdlibPath)) targetPath = stdlibPath;
            }
          }
        }
      }
      const cycleIdx = this.loading.get(targetPath);
      if (cycleIdx !== undefined) {
        const cycle = [...this.stack.slice(cycleIdx), targetPath].map((p) => basename(p)).join(" -> ");
        throw err("E0406", `circular import: ${cycle}`, imp.module.pos, rawName.length, "remove one import from the cycle");
      }
      if (!this.fileExists(targetPath)) {
        const where = this.options.packages && this.options.packages.size > 0
          ? `looked next to \`${basename(displayFile)}\`, in dependency modules and in stdlib/`
          : `looked next to \`${basename(displayFile)}\` and in stdlib/`;
        throw err("E0406", `cannot find module file \`${rawName}.vel\``, imp.module.pos, rawName.length, `${where}; create the file or fix the import name`);
      }
      let source: string;
      try {
        const override = this.overrideFor(targetPath);
        source = override ?? (this.virtual ? (this.virtualSource(targetPath) ?? "") : readFileSync(targetPath, "utf8"));
      } catch {
        throw err("E0406", `cannot read module file \`${targetPath}\``, imp.module.pos, rawName.length);
      }
      const targetProgram = parseProgram(targetPath, source);
      const targetModule = this.loadModule(targetProgram, targetPath, targetPath, false);
      register(targetModule);
    }

    // v0.85 visibility: a module that declares at least one `pub` item uses
    // explicit exports; items without `pub` are private to that module.
    // Modules with no `pub` keep the v0.6 all-exported rule for compatibility.
    const explicitExports = program.items.some((item) => item.kind !== "proof" && item.pub === true);
    const own = new Map<string, { canonical: string; kind: ExportKind; arity?: number; public: boolean }>();
    for (const item of program.items) {
      if (item.kind === "proof") continue;
      if (item.kind === "fn" && item.receiver) continue;
      const orig = item.name.name;
      if (own.has(orig)) {
        // The checker reports duplicate declarations with its own message.
        continue;
      }
      const canonical = prefix + orig;
      const isPublic = explicitExports ? item.pub === true : true;
      own.set(orig, { canonical, kind: item.kind, arity: item.kind === "fn" ? item.params.length : undefined, public: isPublic });
    }
    // `std::time` has one native-only member that is not in the Velith source:
    // a direct call becomes the checked builtin so Wasm can reject only real calls.
    if (stdlibName === "time") {
      own.set("sleep_ms", { canonical: "__time__sleep_ms", kind: "fn", arity: 1, public: true });
    }
    // `std::net` low-level TCP calls are native-only compiler builtins, injected
    // here so that `import std::net` still compiles for Wasm; only a real call fails.
    if (stdlibName === "net") {
      for (const op of Object.keys(NET_FUNCTIONS)) {
        const spec = NET_FUNCTIONS[op]!;
        own.set(op, { canonical: netExportName(op), kind: "fn", arity: spec.params.length, public: true });
      }
    }
    // `std::crypto::random_bytes` is native-only and injected for the same reason:
    // `import std::crypto` compiles on Wasm, and only a real call is refused.
    if (stdlibName === "crypto") {
      for (const op of Object.keys(CRYPTO_FUNCTIONS)) {
        const spec = CRYPTO_FUNCTIONS[op]!;
        own.set(op, { canonical: cryptoExportName(op), kind: "fn", arity: spec.params.length, public: true });
      }
    }

    const ctx: FileContext = { path: absPath, prefix, isRoot, own, imports, localFns: new Set() };

    // Rewrite items: prefix imported module items and resolve all references.
    const items: Item[] = [];
    for (const item of program.items) {
      if (item.kind === "fn") {
        item.ownerModule = moduleName;
        if (!item.receiver) item.name.name = ctx.own.get(item.name.name)?.canonical ?? item.name.name;
        this.rewriteFn(item, ctx);
        items.push(item);
      } else if (item.kind === "struct") {
        item.ownerModule = moduleName;
        item.originName = item.name.name;
        item.name.name = ctx.own.get(item.name.name)?.canonical ?? item.name.name;
        for (const f of item.fields) f.type = this.rewriteType(f.type, ctx);
        items.push(item);
      } else if (item.kind === "enum") {
        item.name.name = ctx.own.get(item.name.name)?.canonical ?? item.name.name;
        for (const v of item.variants) {
          v.fields = v.fields.map((t) => this.rewriteType(t, ctx));
        }
        items.push(item);
      } else {
        items.push(item);
      }
    }

    const loaded: LoadedModule = { path: absPath, prefix, exports: own, items };
    this.cache.set(absPath, loaded);
    this.loading.delete(absPath);
    this.stack.pop();
    this.completed.push(loaded);
    return loaded;
  }

  private webModule(): LoadedModule {
    if (this.builtinWeb) return this.builtinWeb;
    const exports = new Map<string, { canonical: string; kind: ExportKind; public: boolean }>();
    exports.set("Node", { canonical: "__web__Node", kind: "type", public: true });
    for (const op of Object.keys(WEB_FUNCTIONS)) {
      exports.set(op, { canonical: webExportName(op), kind: "fn", public: true });
    }
    this.builtinWeb = { path: "<builtin:web>", prefix: "__web__", exports, items: [] };
    return this.builtinWeb;
  }

  private ioModule(): LoadedModule {
    if (this.builtinIo) return this.builtinIo;
    const exports = new Map<string, { canonical: string; kind: ExportKind; public: boolean }>();
    for (const op of Object.keys(IO_FUNCTIONS)) {
      exports.set(op, { canonical: ioExportName(op), kind: "fn", public: true });
    }
    this.builtinIo = { path: "<builtin:io>", prefix: "__io__", exports, items: [] };
    return this.builtinIo;
  }

  private mathModule(): LoadedModule {
    if (this.builtinMath) return this.builtinMath;
    const exports = new Map<string, { canonical: string; kind: ExportKind; arity?: number; public: boolean }>();
    for (const op of Object.keys(MATH_FUNCTIONS)) {
      exports.set(op, { canonical: mathExportName(op), kind: "fn", public: true });
    }
    for (const op of Object.keys(MATH_CONSTANTS)) {
      exports.set(op, { canonical: mathExportName(op), kind: "fn", arity: 0, public: true });
    }
    this.builtinMath = { path: "<builtin:math>", prefix: "__math__", exports, items: [] };
    return this.builtinMath;
  }

  private cycleError(program: Program, absPath: string): never {
    const idx = this.loading.get(absPath) ?? 0;
    const cycle = [...this.stack.slice(idx), absPath].map((p) => basename(p)).join(" -> ");
    const pos = program.items[0]?.pos ?? program.imports[0]?.pos ?? { file: this.rootPath, line: 1, col: 1, offset: 0 };
    throw err("E0406", `circular import: ${cycle}`, pos, 1, "remove one import from the cycle");
  }

  private resolveModuleExport(ctx: FileContext, aliasName: string, itemName: string, pos: ImportDecl["pos"]): { canonical: string; kind: ExportKind; arity?: number; public: boolean } {
    const target = ctx.imports.get(aliasName);
    if (!target) {
      throw err("E0406", `unknown module alias \`${aliasName}\``, pos, aliasName.length, "add `import name` at the top of the file");
    }
    const exp = target.module.exports.get(itemName);
    if (!exp) {
      throw err("E0406", `module \`${aliasName}\` has no export \`${itemName}\``, pos, aliasName.length, `check the name and add \`pub\` to it if the defining module uses explicit exports`);
    }
    if (!exp.public) {
      const kindWord = exp.kind === "fn" ? "function" : exp.kind;
      const code = exp.kind === "fn" ? "E0333" : exp.kind === "struct" ? "E0334" : exp.kind === "enum" ? "E0335" : "E0336";
      const label = `${aliasName}::${itemName}`;
      throw err(code, `${kindWord} \`${label}\` is private in module \`${aliasName}\``, pos, Math.max(1, label.length), `the defining module uses explicit exports: add \`pub\` before this ${kindWord} there, or use an exported item`);
    }
    return exp;
  }

  private resolveEnumName(enumName: string, pos: ImportDecl["pos"], ctx: FileContext): string {
    if (enumName.includes("::")) {
      const parts = enumName.split("::");
      const aliasName = parts[0]!;
      const local = parts.slice(1).join("::");
      const exp = this.resolveModuleExport(ctx, aliasName, local, pos);
      if (exp.kind !== "enum") {
        throw err("E0406", `module \`${aliasName}\` export \`${local}\` is not an enum`, pos, aliasName.length);
      }
      return exp.canonical;
    }
    return ctx.own.get(enumName)?.canonical ?? enumName;
  }

  private rewriteType(te: TypeExpr, ctx: FileContext): TypeExpr {
    if (te.name === "fn") {
      return {
        ...te,
        args: te.args.map((a) => this.rewriteType(a, ctx)),
        fnReturn: te.fnReturn ? this.rewriteType(te.fnReturn, ctx) : te.fnReturn,
      };
    }
    let name = te.name;
    if (name.includes("::")) {
      const parts = name.split("::");
      const aliasName = parts[0]!;
      const local = parts.slice(1).join("::");
      const exp = this.resolveModuleExport(ctx, aliasName, local, te.pos);
      if (exp.kind === "fn") {
        throw err("E0406", `module \`${aliasName}\` export \`${local}\` is a function, not a type`, te.pos, aliasName.length);
      }
      name = exp.canonical;
    } else if (ctx.own.has(name)) {
      const exp = ctx.own.get(name)!;
      if (exp.kind !== "fn") name = exp.canonical;
    } else if (name === "Node") {
      for (const target of ctx.imports.values()) {
        if (target.module.path === "<builtin:web>") {
          name = "__web__Node";
          break;
        }
      }
    }
    return { ...te, name, args: te.args.map((a) => this.rewriteType(a, ctx)) };
  }

  private collectLocalFns(decl: FnDecl): Set<string> {
    const names = new Set<string>();
    const visitBlock = (b: Block): void => {
      for (const s of b.stmts) {
        if (s.kind === "nested_fn") {
          names.add(s.decl.name.name);
          visitBlock(s.decl.body);
        } else {
          visitStmtBlocks(s);
        }
      }
    };
    const visitStmtBlocks = (s: Stmt): void => {
      if (s.kind === "if") {
        visitBlock(s.then);
        if (s.else) {
          if ("stmts" in s.else) visitBlock(s.else);
          else visitStmtBlocks(s.else);
        }
      } else if (s.kind === "while" || s.kind === "for") {
        visitBlock(s.body);
      }
    };
    visitBlock(decl.body);
    return names;
  }

  private rewriteFn(fn: FnDecl, ctx: FileContext): void {
    const localFns = this.collectLocalFns(fn);
    const prev = ctx.localFns;
    ctx.localFns = localFns;
    if (fn.receiver) {
      fn.receiver.type = this.rewriteType(fn.receiver.type, ctx);
    }
    for (const p of fn.params) p.type = this.rewriteType(p.type, ctx);
    if (fn.returnType) fn.returnType = this.rewriteType(fn.returnType, ctx);
    this.rewriteBlock(fn.body, ctx);
    ctx.localFns = prev;
  }

  private rewriteBlock(block: Block, ctx: FileContext): void {
    for (const stmt of block.stmts) this.rewriteStmt(stmt, ctx);
  }

  private rewriteStmt(s: Stmt, ctx: FileContext): void {
    switch (s.kind) {
      case "let":
      case "var":
        if (s.type) s.type = this.rewriteType(s.type, ctx);
        s.init = this.rewriteExpr(s.init, ctx);
        return;
      case "assign":
        s.target = this.rewriteExpr(s.target, ctx);
        s.value = this.rewriteExpr(s.value, ctx);
        return;
      case "if":
        this.rewriteIf(s, ctx);
        return;
      case "while":
        s.cond = this.rewriteExpr(s.cond, ctx);
        this.rewriteBlock(s.body, ctx);
        return;
      case "for":
        s.iterable = this.rewriteExpr(s.iterable, ctx);
        this.rewriteBlock(s.body, ctx);
        return;
      case "nested_fn":
        // Keep the nested function's own name; turn off top-level renaming for its body.
        for (const p of s.decl.params) p.type = this.rewriteType(p.type, ctx);
        if (s.decl.returnType) s.decl.returnType = this.rewriteType(s.decl.returnType, ctx);
        this.rewriteBlock(s.decl.body, ctx);
        return;
      case "return":
        if (s.value) s.value = this.rewriteExpr(s.value, ctx);
        return;
      case "break":
      case "continue":
        return;
      case "expr_stmt":
        s.expr = this.rewriteExpr(s.expr, ctx);
        return;
    }
  }

  private rewriteIf(s: IfStmt, ctx: FileContext): void {
    s.cond = this.rewriteExpr(s.cond, ctx);
    this.rewriteBlock(s.then, ctx);
    if (s.else) {
      if ("stmts" in s.else) this.rewriteBlock(s.else, ctx);
      else this.rewriteIf(s.else, ctx);
    }
  }

  private rewritePattern(p: Pattern, ctx: FileContext): void {
    if (p.kind === "wildcard" || p.kind === "binding") return;
    if (p.enumName) p.enumName.name = this.resolveEnumName(p.enumName.name, p.enumName.pos, ctx);
    for (const f of p.fields) this.rewritePattern(f, ctx);
  }

  private rewriteExpr(e: Expr, ctx: FileContext): Expr {
    switch (e.kind) {
      case "int":
      case "float":
      case "bool":
      case "string":
      case "ident":
        return e;
      case "call": {
        if (e.calleeExpr) {
          e.calleeExpr = this.rewriteExpr(e.calleeExpr, ctx);
          e.args = e.args.map((a) => this.rewriteExpr(a, ctx));
          return e;
        }
        if (!ctx.localFns.has(e.callee)) {
          const own = ctx.own.get(e.callee);
          if (own && own.kind === "fn") e.callee = own.canonical;
        }
        e.args = e.args.map((a) => this.rewriteExpr(a, ctx));
        return e;
      }
      case "method_call": {
        e.base = this.rewriteExpr(e.base, ctx);
        e.args = e.args.map((a) => this.rewriteExpr(a, ctx));
        return e;
      }
      case "unary":
        e.operand = this.rewriteExpr(e.operand, ctx);
        return e;
      case "binary":
        e.left = this.rewriteExpr(e.left, ctx);
        e.right = this.rewriteExpr(e.right, ctx);
        return e;
      case "struct_lit": {
        let name = e.structName;
        if (name.includes("::")) {
          const parts = name.split("::");
          const aliasName = parts[0]!;
          const local = parts.slice(1).join("::");
          const exp = this.resolveModuleExport(ctx, aliasName, local, e.namePos);
          if (exp.kind !== "struct") {
            throw err("E0406", `module \`${aliasName}\` export \`${local}\` is not a struct`, e.namePos, aliasName.length);
          }
          name = exp.canonical;
        } else {
          const own = ctx.own.get(name);
          if (own && own.kind === "struct") name = own.canonical;
        }
        e.structName = name;
        e.fields = e.fields.map((f) => ({ ...f, value: this.rewriteExpr(f.value, ctx) }));
        return e;
      }
      case "field":
        e.base = this.rewriteExpr(e.base, ctx);
        return e;
      case "variant": {
        const enumName = e.enumName;
        if (ctx.imports.has(enumName)) {
          // Parser shape for a qualified call `alias::fn(...)` or a function value `alias::fn`.
          const exp = this.resolveModuleExport(ctx, enumName, e.variant.name, e.enumPos);
          if (exp.kind !== "fn") {
            throw err("E0406", `module \`${enumName}\` export \`${e.variant.name}\` is not a function`, e.variant.pos, e.variant.name.length);
          }
          if (e.called === true || e.args.length > 0 || exp.arity === undefined || exp.arity === 0) {
            const call: Expr = {
              kind: "call",
              callee: exp.canonical,
              args: e.args.map((a) => this.rewriteExpr(a, ctx)),
              calleePos: e.enumPos,
              calleeEndCol: e.variant.endCol,
              pos: e.pos,
            };
            return call;
          }
          return { kind: "ident", name: exp.canonical, pos: e.pos, endCol: e.variant.endCol };
        }
        e.enumName = this.resolveEnumName(enumName, e.enumPos, ctx);
        e.args = e.args.map((a) => this.rewriteExpr(a, ctx));
        return e;
      }
      case "match":
        e.scrutinee = this.rewriteExpr(e.scrutinee, ctx);
        for (const arm of e.arms) {
          this.rewritePattern(arm.pattern, ctx);
          if (arm.guard) arm.guard = this.rewriteExpr(arm.guard, ctx);
          arm.body = this.rewriteExpr(arm.body, ctx);
        }
        return e;
      case "list":
        e.elems = e.elems.map((el) => this.rewriteExpr(el, ctx));
        return e;
      case "index":
        e.base = this.rewriteExpr(e.base, ctx);
        e.index = this.rewriteExpr(e.index, ctx);
        return e;
      case "if_expr":
        e.cond = this.rewriteExpr(e.cond, ctx);
        e.thenExpr = this.rewriteExpr(e.thenExpr, ctx);
        e.elseExpr = this.rewriteExpr(e.elseExpr, ctx);
        return e;
      case "tuple":
        e.elems = e.elems.map((el) => this.rewriteExpr(el, ctx));
        return e;
      case "fn_expr":
        for (const p of e.params) p.type = this.rewriteType(p.type, ctx);
        if (e.returnType) e.returnType = this.rewriteType(e.returnType, ctx);
        this.rewriteBlock(e.body, ctx);
        return e;
      case "interp":
        e.parts = e.parts.map((p) => (typeof p === "string" ? p : this.rewriteExpr(p, ctx)));
        return e;
      case "try":
        e.expr = this.rewriteExpr(e.expr, ctx);
        return e;
    }
  }
}

/** Parse a root file and all of its imports into one merged program. */
export function loadProgram(file: string, source: string, options: ModuleLoadOptions = {}): Program {
  return new ModuleLoader(options).loadRoot(file, source);
}
