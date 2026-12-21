// Metadata for the standard library `tensor` module (v0.9).
// Pure data shared by the module loader, checker and IR builder.

export const TENSOR_PREFIX = "__std_tensor__";
export const NN_PREFIX = "__std_nn__";
export const TENSOR_STRUCT = `${TENSOR_PREFIX}Tensor`;

export function isTensorTypeName(name: string | null | undefined): boolean {
  return name === TENSOR_STRUCT;
}

/** Short tensor operation name for a canonical `__std_tensor__*` function, or null. */
export function tensorOpFromCanonical(name: string): string | null {
  if (!name.startsWith(TENSOR_PREFIX)) return null;
  return name.slice(TENSOR_PREFIX.length);
}

export function tensorCanonical(op: string): string {
  return `${TENSOR_PREFIX}${op}`;
}
