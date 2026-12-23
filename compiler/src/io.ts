// Metadata for the built-in `std/io` module (v0.13).
// Shared by the module loader, checker, IR builder and C code generator.
// This file is pure: no Node.js imports, so the browser playground can bundle it.

export type IoType = "String" | "Int" | "Bool" | "List<String>" | "Unit" | "Result<String, String>" | "Result<Bool, String>" | "Result<Int, String>";

export interface IoSpec {
  params: IoType[];
  ret: IoType;
}

/** Every function of the `std/io` module, keyed by its short name. */
export const IO_FUNCTIONS: Record<string, IoSpec> = {
  read_file: { params: ["String"], ret: "Result<String, String>" },
  write_file: { params: ["String", "String"], ret: "Result<Bool, String>" },
  append_file: { params: ["String", "String"], ret: "Unit" },
  file_exists: { params: ["String"], ret: "Bool" },
  remove_file: { params: ["String"], ret: "Unit" },
  rename_file: { params: ["String", "String"], ret: "Result<Bool, String>" },
  lock_file: { params: ["String", "Int"], ret: "Result<Int, String>" },
  unlock_file: { params: ["Int"], ret: "Unit" },
  make_dir: { params: ["String"], ret: "Unit" },
  chmod_file: { params: ["String", "Int"], ret: "Result<Bool, String>" },
  list_dir: { params: ["String"], ret: "List<String>" },
  args: { params: [], ret: "List<String>" },
  env: { params: ["String"], ret: "String" },
  read_line: { params: [], ret: "String" },
  print: { params: ["String"], ret: "Unit" },
  eprintln: { params: ["String"], ret: "Unit" },
  process_id: { params: [], ret: "Int" },
};

export const IO_FUNCTION_ORDER = Object.keys(IO_FUNCTIONS);

/** Internal call name after `import std::io` rewriting. */
export function ioExportName(op: string): string {
  return `__io__${op}`;
}

/** Return the short op name for an internal `__io__*` call, or null. */
export function ioOpFromCanonical(name: string): string | null {
  if (!name.startsWith("__io__")) return null;
  const op = name.slice("__io__".length);
  return Object.prototype.hasOwnProperty.call(IO_FUNCTIONS, op) ? op : null;
}

/** Short module name for the supported `std/io` spellings. */
export function ioModuleName(name: string): string | null {
  if (name === "io" || name === "std::io" || name === "std/io") return "io";
  return null;
}
