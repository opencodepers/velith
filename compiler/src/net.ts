// Metadata for the built-in TCP functions of `std/net` (v0.33).
// Shared by the module loader, checker, IR builder, C and Wasm code generators.
// This file is pure: no Node.js imports, so the browser playground can bundle it.

export type NetType =
  | "String"
  | "Int"
  | "Bool"
  | "Unit"
  | "List<Int>"
  | "Result<Int, String>"
  | "Result<String, String>"
  | "Result<Bool, String>"
  | "Result<List<Int>, String>";

export interface NetSpec {
  params: NetType[];
  ret: NetType;
}

/** Low-level TCP sockets. The Velith side of std/net adds SocketAddr and address parsing. */
export const NET_FUNCTIONS: Record<string, NetSpec> = {
  connect: { params: ["String", "Int"], ret: "Result<Int, String>" },
  connect_timeout: { params: ["String", "Int", "Int"], ret: "Result<Int, String>" },
  listen: { params: ["String", "Int"], ret: "Result<Int, String>" },
  accept: { params: ["Int"], ret: "Result<Int, String>" },
  peer_addr: { params: ["Int"], ret: "Result<String, String>" },
  read: { params: ["Int", "Int"], ret: "Result<String, String>" },
  read_bytes: { params: ["Int", "Int"], ret: "Result<List<Int>, String>" },
  write: { params: ["Int", "String"], ret: "Result<Int, String>" },
  write_all: { params: ["Int", "String"], ret: "Result<Int, String>" },
  write_all_bytes: { params: ["Int", "List<Int>"], ret: "Result<Int, String>" },
  try_write_bytes: { params: ["Int", "List<Int>"], ret: "Result<Int, String>" },
  set_timeout: { params: ["Int", "Int"], ret: "Result<Bool, String>" },
  poll: { params: ["List<Int>", "Int"], ret: "Result<List<Int>, String>" },
  poll_write: { params: ["List<Int>", "Int"], ret: "Result<List<Int>, String>" },
  close: { params: ["Int"], ret: "Result<Bool, String>" },
  interrupted: { params: [], ret: "Bool" },
};

export const NET_FUNCTION_ORDER = Object.keys(NET_FUNCTIONS);

/** Internal call name after `import std::net` rewriting. */
export function netExportName(op: string): string {
  return `__net__${op}`;
}

/** Return the short op name for an internal `__net__*` call, or null. */
export function netOpFromCanonical(name: string): string | null {
  if (!name.startsWith("__net__")) return null;
  const op = name.slice("__net__".length);
  return Object.prototype.hasOwnProperty.call(NET_FUNCTIONS, op) ? op : null;
}
