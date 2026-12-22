// Metadata for the native-only functions of `std/crypto` (v0.35).
// Shared by the module loader, checker, IR builder, C and Wasm code generators.
// This file is pure: no Node.js imports, so the browser playground can bundle it.
//
// The pure functions (SHA-256, HMAC-SHA256, base64, hex, constant-time compare)
// live in stdlib/crypto.vel and run on C and Wasm. Only random_bytes calls the
// operating system and is injected here as a compiler builtin.

export type CryptoType = "Int" | "List<Int>" | "Result<List<Int>, String>";

export interface CryptoSpec {
  params: CryptoType[];
  ret: CryptoType;
}

/** Native-only operating-system random bytes. */
export const CRYPTO_FUNCTIONS: Record<string, CryptoSpec> = {
  random_bytes: { params: ["Int"], ret: "Result<List<Int>, String>" },
  // Native fast path (v0.46): the pure Velith version is Wasm-compatible but
  // ~500x slower, too slow for real password hashing iteration counts.
  pbkdf2_hmac_sha256_native: {
    params: ["List<Int>", "List<Int>", "Int", "Int"],
    ret: "Result<List<Int>, String>",
  },
  // Native Argon2 v1.3 (v0.49): password, salt, secret, ad, memory KiB,
  // iterations, parallelism, tag length, variant (0=d, 1=i, 2=id).
  argon2_native: {
    params: ["List<Int>", "List<Int>", "List<Int>", "List<Int>", "Int", "Int", "Int", "Int", "Int"],
    ret: "Result<List<Int>, String>",
  },
};

export const CRYPTO_FUNCTION_ORDER = Object.keys(CRYPTO_FUNCTIONS);

/** Internal call name after `import std::crypto` rewriting. */
export function cryptoExportName(op: string): string {
  return `__crypto__${op}`;
}

/** Return the short op name for an internal `__crypto__*` call, or null. */
export function cryptoOpFromCanonical(name: string): string | null {
  if (!name.startsWith("__crypto__")) return null;
  const op = name.slice("__crypto__".length);
  return Object.prototype.hasOwnProperty.call(CRYPTO_FUNCTIONS, op) ? op : null;
}
