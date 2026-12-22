// Metadata for the built-in `std/math` module (v0.32).
// Shared by the module loader, checker, IR builder and LSP analysis.
// This file is pure: no Node.js imports, so the browser playground can bundle it.

export type MathParam = "Float" | "Numeric";

export interface MathSpec {
  params: MathParam[];
  ret: "Float" | "Numeric";
}

/** Every function of the `std/math` module, keyed by its short name. */
export const MATH_FUNCTIONS: Record<string, MathSpec> = {
  sqrt: { params: ["Float"], ret: "Float" },
  pow: { params: ["Float", "Float"], ret: "Float" },
  exp: { params: ["Float"], ret: "Float" },
  log: { params: ["Float"], ret: "Float" },
  log10: { params: ["Float"], ret: "Float" },
  sin: { params: ["Float"], ret: "Float" },
  cos: { params: ["Float"], ret: "Float" },
  tan: { params: ["Float"], ret: "Float" },
  floor: { params: ["Float"], ret: "Float" },
  ceil: { params: ["Float"], ret: "Float" },
  round: { params: ["Float"], ret: "Float" },
  trunc: { params: ["Float"], ret: "Float" },
  min: { params: ["Numeric", "Numeric"], ret: "Numeric" },
  max: { params: ["Numeric", "Numeric"], ret: "Numeric" },
  clamp: { params: ["Numeric", "Numeric", "Numeric"], ret: "Numeric" },
  abs: { params: ["Numeric"], ret: "Numeric" },
  sign: { params: ["Numeric"], ret: "Numeric" },
  hypot: { params: ["Float", "Float"], ret: "Float" },
};

/** Constants of `std/math`, exposed as zero-argument module names. */
export const MATH_CONSTANTS: Record<string, number> = {
  PI: Math.PI,
  E: Math.E,
};

export const MATH_FUNCTION_ORDER = Object.keys(MATH_FUNCTIONS);

/** Internal call name after `import std::math` rewriting. */
export function mathExportName(op: string): string {
  return `__math__${op}`;
}

/** Return the short op name for an internal `__math__*` call, or null. */
export function mathOpFromCanonical(name: string): string | null {
  if (!name.startsWith("__math__")) return null;
  const op = name.slice("__math__".length);
  if (Object.prototype.hasOwnProperty.call(MATH_FUNCTIONS, op)) return op;
  if (Object.prototype.hasOwnProperty.call(MATH_CONSTANTS, op)) return op;
  return null;
}

/** Short module name for the supported `std/math` spellings. */
export function mathModuleName(name: string): string | null {
  if (name === "math" || name === "std::math" || name === "std/math") return "math";
  return null;
}
