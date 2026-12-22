// Registry credentials stored under the user's Velith config directory (v0.25).
// The token lives only at <VELITH_HOME>/config/credentials with mode 0600.
// Never write it in a project folder and never print it in errors or output.

import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { err } from "../diagnostics.ts";
import { velithHome } from "./cache.ts";

export function credentialsPath(): string {
  return join(velithHome(), "config", "credentials");
}

function authError(message: string, help?: string) {
  return err("E0408", message, { file: "<cli>", line: 1, col: 1, offset: 0 }, 1, help);
}

/** Save a fake or real registry token in the user config directory with mode 600. */
export function loginToken(token: string): string {
  const value = token.trim();
  if (value === "") {
    throw authError("no token given on standard input", "pipe a token, for example: printf '%s\\n' \"$TOKEN\" | velith login");
  }
  const file = credentialsPath();
  const dir = dirname(file);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    chmodSync(dir, 0o700);
  } catch {
    // Some filesystems do not support chmod; the file mode below is what matters.
  }
  writeFileSync(file, JSON.stringify({ token: value }) + "\n", { encoding: "utf8", mode: 0o600 });
  chmodSync(file, 0o600);
  return file;
}

/** Return the saved token, or null when there is no usable credentials file. */
export function readToken(): string | null {
  const file = credentialsPath();
  if (!existsSync(file)) return null;
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as { token?: unknown };
    if (typeof raw.token !== "string" || raw.token.trim() === "") return null;
    return raw.token.trim();
  } catch {
    return null;
  }
}

/** Require a saved token for publish; never include the token in the error. */
export function requireToken(): string {
  const token = readToken();
  if (token === null) {
    throw authError(
      "publishing needs a registry token; run `velith login` first",
      "pipe the token to `velith login`; it is saved in the user config folder with mode 600, never in the project",
    );
  }
  return token;
}

/** Remove the saved credentials file. */
export function logoutToken(): { path: string; removed: boolean } {
  const file = credentialsPath();
  if (!existsSync(file)) return { path: file, removed: false };
  rmSync(file, { force: true });
  return { path: file, removed: true };
}
