// Metadata for the built-in `web` DOM module (v0.7).
// Shared by the module loader, checker, IR builder and Wasm code generator.
// This file is pure: no Node.js imports, so the browser playground can use it.

export type WebType = "String" | "Node" | "Int" | "Bool" | "Unit" | "List<Int>";

export interface WebSpec {
  params: WebType[];
  ret: WebType;
}

/** Every function of the `web` module, keyed by its short name. */
export const WEB_FUNCTIONS: Record<string, WebSpec> = {
  by_id: { params: ["String"], ret: "Node" },
  create: { params: ["String"], ret: "Node" },
  append: { params: ["Node", "Node"], ret: "Unit" },
  set_text: { params: ["Node", "String"], ret: "Unit" },
  set_attr: { params: ["Node", "String", "String"], ret: "Unit" },
  get_attr: { params: ["Node", "String"], ret: "String" },
  get_value: { params: ["Node"], ret: "String" },
  set_value: { params: ["Node", "String"], ret: "Unit" },
  on: { params: ["Node", "String", "String"], ret: "Unit" },
  clear_children: { params: ["Node"], ret: "Unit" },
  log: { params: ["String"], ret: "Unit" },
  storage_available: { params: [], ret: "Bool" },
  storage_get: { params: ["String"], ret: "String" },
  storage_set: { params: ["String", "String"], ret: "String" },
  storage_remove: { params: ["String"], ret: "String" },
  storage_clear: { params: [], ret: "String" },
  fetch: { params: ["String", "String", "String", "Int"], ret: "Unit" },
  set_timeout: { params: ["Int", "String"], ret: "Int" },
  set_interval: { params: ["Int", "String"], ret: "Int" },
  clear_timeout: { params: ["Int"], ret: "Unit" },
  clear_interval: { params: ["Int"], ret: "Unit" },
  // v0.20: keyboard event state, focus, clipboard and downloads for apps such as Velith Sheets.
  event_key: { params: [], ret: "String" },
  event_shift: { params: [], ret: "Bool" },
  event_ctrl: { params: [], ret: "Bool" },
  event_alt: { params: [], ret: "Bool" },
  prevent_default: { params: [], ret: "Unit" },
  focus: { params: ["Node"], ret: "Unit" },
  select: { params: ["Node"], ret: "Unit" },
  copy_text: { params: ["String"], ret: "Bool" },
  download: { params: ["String", "String"], ret: "Bool" },
  paste_text: { params: ["String"], ret: "Unit" },
  // v0.21: pointer coordinates and pointer capture for drag handles and resizing.
  event_x: { params: [], ret: "Int" },
  event_y: { params: [], ret: "Int" },
  capture: { params: ["Node"], ret: "Unit" },
  element_at: { params: ["Int", "Int"], ret: "Node" },
  // v0.44: browser WebSocket client. `ws_open` and `ws_send_binary` have
  // dedicated checker/codegen paths; the rest use the generic web path.
  ws_open: { params: ["String", "String", "Unit", "Unit", "Unit", "Unit"], ret: "Int" },
  ws_send_text: { params: ["Int", "String"], ret: "Bool" },
  ws_send_binary: { params: ["Int", "List<Int>"], ret: "Bool" },
  ws_close: { params: ["Int", "Int", "String"], ret: "Unit" },
  ws_ready_state: { params: ["Int"], ret: "Int" },
};

/** `web` calls with closure arguments handled by dedicated checker and codegen paths. */
export const WEB_CALLBACK_OPS = ["fetch", "set_timeout", "set_interval", "clear_timeout", "clear_interval", "paste_text", "ws_open", "ws_send_binary"];

export const WEB_FUNCTION_ORDER = Object.keys(WEB_FUNCTIONS);

/** Internal call name after `import web` rewriting. */
export function webExportName(op: string): string {
  return `__web__${op}`;
}

/** Wasm host import name in module `env`. */
export function webImportName(op: string): string {
  return `web_${op}`;
}

/** Return the short op name for an internal `__web__*` call, or null. */
export function webOpFromCanonical(name: string): string | null {
  if (!name.startsWith("__web__")) return null;
  const op = name.slice("__web__".length);
  return Object.prototype.hasOwnProperty.call(WEB_FUNCTIONS, op) ? op : null;
}
