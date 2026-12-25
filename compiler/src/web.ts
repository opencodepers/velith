// Metadata for the built-in `web` DOM module (v0.7).
// Shared by the module loader, checker, IR builder and Wasm code generator.
// This file is pure: no Node.js imports, so the browser playground can use it.

export type WebType = "String" | "Node" | "Int" | "Float" | "Bool" | "Unit" | "List<Int>" | "List<Float>" | "Result<Int, String>";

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
  // v0.64: canvas drawing, buffered pixels and requestAnimationFrame animation.
  canvas: { params: ["String"], ret: "Node" },
  canvas_width: { params: ["Node"], ret: "Int" },
  canvas_height: { params: ["Node"], ret: "Int" },
  canvas_css_width: { params: ["Node"], ret: "Int" },
  canvas_css_height: { params: ["Node"], ret: "Int" },
  canvas_dpr: { params: ["Node"], ret: "Float" },
  canvas_resize: { params: ["Node", "Int", "Int"], ret: "Unit" },
  canvas_pointer_x: { params: ["Node"], ret: "Int" },
  canvas_pointer_y: { params: ["Node"], ret: "Int" },
  clear_canvas: { params: ["Node", "String"], ret: "Unit" },
  fill_rect: { params: ["Node", "Float", "Float", "Float", "Float", "String"], ret: "Unit" },
  stroke_rect: { params: ["Node", "Float", "Float", "Float", "Float", "String"], ret: "Unit" },
  fill_circle: { params: ["Node", "Float", "Float", "Float", "String"], ret: "Unit" },
  stroke_circle: { params: ["Node", "Float", "Float", "Float", "String"], ret: "Unit" },
  stroke_arc: { params: ["Node", "Float", "Float", "Float", "Float", "Float", "String"], ret: "Unit" },
  line: { params: ["Node", "Float", "Float", "Float", "Float", "String"], ret: "Unit" },
  polyline: { params: ["Node", "List<Float>", "String"], ret: "Unit" },
  fill_polygon: { params: ["Node", "List<Float>", "String"], ret: "Unit" },
  path_begin: { params: ["Node"], ret: "Unit" },
  path_move_to: { params: ["Node", "Float", "Float"], ret: "Unit" },
  path_line_to: { params: ["Node", "Float", "Float"], ret: "Unit" },
  path_close: { params: ["Node"], ret: "Unit" },
  path_fill: { params: ["Node", "String"], ret: "Unit" },
  path_stroke: { params: ["Node", "String"], ret: "Unit" },
  rgba: { params: ["Int", "Int", "Int", "Int"], ret: "String" },
  set_line_width: { params: ["Node", "Float"], ret: "Unit" },
  set_alpha: { params: ["Node", "Float"], ret: "Unit" },
  translate: { params: ["Node", "Float", "Float"], ret: "Unit" },
  rotate: { params: ["Node", "Float"], ret: "Unit" },
  scale: { params: ["Node", "Float", "Float"], ret: "Unit" },
  save: { params: ["Node"], ret: "Unit" },
  restore: { params: ["Node"], ret: "Unit" },
  text: { params: ["Node", "String", "Float", "Float", "Float", "String", "String"], ret: "Unit" },
  text_align: { params: ["Node", "String"], ret: "Unit" },
  set_linear_gradient: { params: ["Node", "Float", "Float", "Float", "Float", "String", "String"], ret: "Unit" },
  set_radial_gradient: { params: ["Node", "Float", "Float", "Float", "Float", "Float", "Float", "String", "String"], ret: "Unit" },
  fill_rect_current: { params: ["Node", "Float", "Float", "Float", "Float"], ret: "Unit" },
  fill_path_current: { params: ["Node"], ret: "Unit" },
  clip_rect: { params: ["Node", "Float", "Float", "Float", "Float"], ret: "Unit" },
  clip_reset: { params: ["Node"], ret: "Unit" },
  draw_image: { params: ["Node", "String", "Float", "Float", "Float", "Float"], ret: "Unit" },
  blit_pixels: { params: ["Node", "Int", "Int", "List<Int>", "Float", "Float", "Float"], ret: "Unit" },
  read_pixels: { params: ["Node", "Int", "Int", "Int", "Int"], ret: "List<Int>" },
  animation_start: { params: ["Node", "Unit"], ret: "Unit" },
  animation_stop: { params: ["Node"], ret: "Unit" },
  // v0.77: canvas WebM recording helpers driven by the fixed-step clock.
  // v0.80: record_config picks webm or mp4 and the scene soundtrack; record_name
  // returns the real saved file name and record_audio reports the audio track.
  record_config: { params: ["Node", "String", "String", "String"], ret: "Unit" },
  record_start: { params: ["Node"], ret: "Int" },
  record_frame: { params: ["Node"], ret: "Int" },
  record_stop: { params: ["Node", "String"], ret: "Unit" },
  record_bytes: { params: ["Node"], ret: "Int" },
  record_state: { params: ["Node"], ret: "Int" },
  record_error: { params: ["Node"], ret: "String" },
  record_name: { params: ["Node"], ret: "String" },
  record_audio: { params: ["Node"], ret: "Int" },
  frame_elapsed: { params: [], ret: "Int" },
  frame_count: { params: [], ret: "Int" },
  // v0.67: WebGL (WebGL 1) 3D drawing for Wasm builds. Integer handles name
  // the context, shaders, programs and buffers held by the host loader.
  gl_context: { params: ["Node"], ret: "Int" },
  gl_compile_shader: { params: ["Int", "Int", "String"], ret: "Result<Int, String>" },
  gl_link_program: { params: ["Int", "Int", "Int"], ret: "Result<Int, String>" },
  gl_use_program: { params: ["Int", "Int"], ret: "Unit" },
  gl_attrib_location: { params: ["Int", "Int", "String"], ret: "Int" },
  gl_vertex_attrib: { params: ["Int", "Int", "Int", "Int", "Int", "Int"], ret: "Unit" },
  gl_buffer: { params: ["Int"], ret: "Int" },
  gl_upload_floats: { params: ["Int", "Int", "List<Float>"], ret: "Unit" },
  gl_upload_indices: { params: ["Int", "Int", "List<Int>"], ret: "Unit" },
  gl_uniform_vec3: { params: ["Int", "Int", "String", "Float", "Float", "Float"], ret: "Unit" },
  gl_uniform_mat4: { params: ["Int", "Int", "String", "List<Float>"], ret: "Unit" },
  gl_draw_triangles: { params: ["Int", "Int", "Int"], ret: "Unit" },
  gl_draw_indexed: { params: ["Int", "Int", "Int"], ret: "Unit" },
  gl_draw_lines: { params: ["Int", "Int", "Int"], ret: "Unit" },
  gl_depth_test: { params: ["Int", "Bool"], ret: "Unit" },
  gl_clear_color: { params: ["Int", "Float", "Float", "Float", "Float"], ret: "Unit" },
  gl_clear: { params: ["Int"], ret: "Unit" },
  gl_resize: { params: ["Int"], ret: "Unit" },
  gl_polygon_offset: { params: ["Int", "Float", "Float"], ret: "Unit" },
  // WebGL 1 textures, framebuffers, instancing and context loss (v0.69).
  gl_texture: { params: ["Int"], ret: "Int" },
  gl_bind_texture: { params: ["Int", "Int", "Int"], ret: "Unit" },
  gl_texture_rgba: { params: ["Int", "Int", "Int", "Int", "List<Int>"], ret: "Unit" },
  gl_texture_solid: { params: ["Int", "Int", "Float", "Float", "Float", "Float"], ret: "Unit" },
  gl_texture_image: { params: ["Int", "Int", "Int", "Int"], ret: "Unit" },
  gl_texture_mipmaps: { params: ["Int", "Int"], ret: "Unit" },
  gl_texture_filter: { params: ["Int", "Int", "Int", "Int"], ret: "Unit" },
  gl_texture_wrap: { params: ["Int", "Int", "Int", "Int"], ret: "Unit" },
  gl_texture_unit: { params: ["Int", "Int", "String", "Int"], ret: "Unit" },
  gl_uniform_int: { params: ["Int", "Int", "String", "Int"], ret: "Unit" },
  gl_uniform_float: { params: ["Int", "Int", "String", "Float"], ret: "Unit" },
  gl_framebuffer: { params: ["Int", "Int"], ret: "Int" },
  gl_bind_framebuffer: { params: ["Int", "Int"], ret: "Unit" },
  gl_delete_framebuffer: { params: ["Int", "Int"], ret: "Unit" },
  gl_viewport: { params: ["Int", "Int", "Int"], ret: "Unit" },
  gl_instancing_path: { params: ["Int"], ret: "Int" },
  gl_vertex_attrib_divisor: { params: ["Int", "Int", "Int", "Int", "Int", "Int", "Int"], ret: "Unit" },
  gl_draw_indexed_instanced: { params: ["Int", "Int", "Int", "Int"], ret: "Unit" },
  gl_draw_points: { params: ["Int", "Int", "Int"], ret: "Unit" },
  gl_blend_additive: { params: ["Int"], ret: "Unit" },
  gl_delete_buffer: { params: ["Int", "Int"], ret: "Unit" },
  gl_delete_texture: { params: ["Int", "Int"], ret: "Unit" },
  gl_is_context_lost: { params: ["Int"], ret: "Bool" },
  // v0.69: WebGL2 path, 32-bit indices, VAOs, shader/program deletion,
  // object count, extra render target attachment, pixel readback, image files.
  gl_api_level: { params: ["Int"], ret: "Int" },
  gl_has_uint_indices: { params: ["Int"], ret: "Bool" },
  gl_upload_indices32: { params: ["Int", "Int", "List<Int>"], ret: "Bool" },
  gl_vertex_array: { params: ["Int"], ret: "Int" },
  gl_bind_vertex_array: { params: ["Int", "Int"], ret: "Unit" },
  gl_delete_vertex_array: { params: ["Int", "Int"], ret: "Unit" },
  gl_delete_shader: { params: ["Int", "Int"], ret: "Unit" },
  gl_delete_program: { params: ["Int", "Int"], ret: "Unit" },
  gl_object_count: { params: ["Int"], ret: "Int" },
  gl_framebuffer_extra: { params: ["Int", "Int", "Int"], ret: "Bool" },
  gl_read_pixel: { params: ["Int", "Int", "Int"], ret: "Int" },
  gl_texture_image_file: { params: ["Int", "Int", "String"], ret: "Bool" },
  gl_texture_file_state: { params: ["Int", "Int"], ret: "Int" },
};

/** `web` calls with closure arguments handled by dedicated checker and codegen paths. */
export const WEB_CALLBACK_OPS = ["fetch", "set_timeout", "set_interval", "clear_timeout", "clear_interval", "paste_text", "ws_open", "ws_send_binary", "animation_start"];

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
