import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("v0.46 accounts, cookies, forms, auth, chat accounts and release wiring", () => {
  for (const rel of [
    "stdlib/auth.vel",
    "docs/auth.html",
    "docs/spec/23-auth.md",
    "docs/docs/spec/23-auth.md",
    "scripts/test_auth.mjs",
    "docs/assets/chat-accounts.png",
    "compiler/tests/v046.test.ts",
  ]) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url))), `${rel} exists`);
  }
  assert.ok(statSync(fileURLToPath(new URL("../../docs/assets/chat-accounts.png", import.meta.url))).size > 5000, "browser screenshot has content");

  // std/http cookies and forms.
  const http = read("stdlib/http.vel");
  for (const needle of [
    "fn cookie(name: String, value: String) -> Cookie",
    "with_http_only",
    "with_secure",
    "with_same_site",
    "with_domain",
    "with_max_age",
    "fn with_cookie(",
    "fn parse_cookie_header(",
    "fn (request: Request) cookies()",
    "fn (request: Request) cookie(name: String)",
    "fn form_default_cap() -> Int",
    "fn parse_form(body: String, max_bytes: Int)",
    "fn (request: Request) form(max_bytes: Int)",
    "bad percent escape",
    "remote_addr",
    "fn (conn: WsConn) cookie(name: String)",
  ]) {
    assert.ok(http.includes(needle), `stdlib/http.vel contains ${needle}`);
  }

  // Compiler builtins and Wasm E0401 note.
  assert.ok(read("compiler/src/crypto.ts").includes("pbkdf2_hmac_sha256_native"), "crypto.ts exposes native PBKDF2");
  assert.ok(read("compiler/src/net.ts").includes("peer_addr"), "net.ts exposes peer_addr");
  assert.ok(read("compiler/src/modules.ts").includes('"auth"'), "STDLIB_NAMES includes auth");
  const runtime = read("compiler/src/c_runtime.ts");
  assert.ok(runtime.includes("vel_crypto_pbkdf2_hmac_sha256"), "C runtime has native PBKDF2");
  assert.ok(runtime.includes("vel_net_peer_addr"), "C runtime has peer_addr");
  assert.ok(read("compiler/src/codegen_c.ts").includes("__crypto__pbkdf2_hmac_sha256_native"), "C codegen calls native PBKDF2");
  assert.ok(read("compiler/src/codegen_wasm.ts").includes("std/auth password hashing needs OS randomness"), "Wasm E0401 explains auth");

  // std/auth.
  const auth = read("stdlib/auth.vel");
  for (const needle of [
    "fn default_iterations() -> Int",
    "return 210000",
    "$argon2id$v=19$m=65536,t=3,p=1$",
    "fn hash_password_with",
    "fn verify_password",
    "struct VerifyResult",
    "needs_rehash",
    "unknown password algorithm",
    "constant_time_eq",
    "fn create_session",
    "fn session_id",
    "fn default_session_store",
    "new_session_store(86400, 604800)",
    "fn lookup_session",
    "fn destroy_session",
    "fn default_rate_limiter",
    "new_rate_limiter(5, 900000, 900000)",
    "fn rate_check",
    "fn rate_failure",
    "fn rate_success",
    "ip:",
    "user:",
    "random_bytes",
  ]) {
    assert.ok(auth.includes(needle), `stdlib/auth.vel contains ${needle}`);
  }

  // Chat server becomes account-backed.
  const chat = read("examples/chat-server/main.vel");
  for (const needle of [
    "users.json",
    "path + \".tmp\"",
    "velith_session",
    'with_same_site("Lax")',
    "/signup",
    "/login",
    "/logout",
    "auth::hash_password",
    "auth::verify_password",
    "needs_rehash",
    "rehashed for",
    "rate_login_failure",
    "rate_login_locked",
    "log in to post",
    "names come from your account; choose a username at signup",
    "accounts:",
    "sessions:",
    "x-forwarded-for",
    "x-forwarded-proto",
    "room_has_member",
    "fn save_accounts",
    "fn load_accounts",
    "dummy",
    "request.form(",
    "malformed form on",
    "verify_password",
  ]) {
    assert.ok(chat.includes(needle), `chat server contains ${needle}`);
  }

  // Deploy config.
  const nginx = read("deploy/nginx/velith-chat.conf");
  for (const needle of ["proxy_set_header X-Forwarded-For $remote_addr", "proxy_set_header X-Forwarded-Proto $scheme", "proxy_set_header Host $host"]) {
    assert.ok(nginx.includes(needle), `nginx config contains ${needle}`);
  }
  assert.ok(!nginx.includes("$proxy_add_x_forwarded_for"), "nginx does not append X-Forwarded-For");

  // Auth docs: protection, NOT list, beginner advice.
  const authPage = read("docs/auth.html");
  for (const needle of [
    'class="rail"',
    "style.css",
    "What is NOT protected",
    "SameSite=Lax",
    "no bounce handling",
    "no queue or retry daemon",
    "WebAuthn/passkeys",
    "Shared and durable (v0.48)",
    "HTTPS is opt-in, not enforced by default",
    "Before the open internet",
    "$argon2id$v=19$m=65536,t=3,p=1$",
    "210000",
    "Max-Age=604800",
    "HttpOnly",
    "Retry-After: 900",
    "205 checks",
    "users.json",
    "docs/spec/23-auth.md",
    "deploy/nginx/velith-chat.conf",
  ]) {
    assert.ok(authPage.includes(needle), `docs/auth.html contains ${needle}`);
  }
  for (const rel of [
    "docs/deploy.html",
    "docs/ws.html",
    "docs/https-server.html",
    "docs/chat.html",
    "docs/https.html",
    "docs/serve.html",
  ]) {
    assert.ok(read(rel).includes("auth.html"), `${rel} links auth.html`);
  }
  const chatHtml = read("docs/chat.html");
  for (const needle of ["read-only guest", "users.json", "chat-accounts.png", "signup", "auth.html"]) {
    assert.ok(chatHtml.includes(needle), `docs/chat.html contains ${needle}`);
  }
  assert.ok(!chatHtml.includes('id="chat-name"'), "docs/chat.html has no stale name field");
  const chatDemo = read("demos/chat.vel");
  assert.ok(!chatDemo.includes('web::by_id("chat-name")'), "demos/chat.vel has no stale name field");
  assert.ok(chatDemo.includes('kind == "account"'), "demos/chat.vel handles the account frame");

  // Tests and wiring.
  const pkg = JSON.parse(read("compiler/package.json"));
  assert.equal(pkg.version, "0.50.0");
  assert.equal(pkg.scripts["test:auth"], "node ../scripts/test_auth.mjs");
  assert.ok(pkg.scripts.test.includes("test_auth.mjs"), "npm test includes test_auth.mjs");
  assert.ok(read("compiler/src/driver.ts").includes('VERSION = "0.50.0"'), "driver VERSION is 0.48.0");
  assert.ok(read("editors/vscode/package.json").includes('"version": "0.50.0"'));
  assert.ok(read("scripts/install.sh").includes("0.50.0"));
  assert.ok(read("scripts/install.ps1").includes("0.50.0"));
  const authTest = read("scripts/test_auth.mjs");
  for (const needle of ["test:auth", "E0401", "pbkdf2-sha256$210000", "Retry-After", "unknown algorithm", "200:200", "SIGKILL", "rehashed for olduser", "X-Forwarded-Proto"]) {
    assert.ok(authTest.includes(needle), `test_auth.mjs contains ${needle}`);
  }

  // History, spec and mirror.
  assert.ok(read("CHANGELOG.md").includes("## [0.48.0] - 2026-12-22"), "CHANGELOG has 0.48.0");
  assert.ok(read("CHANGELOG.md").includes("## [0.45.0] - 2026-12-22"), "CHANGELOG keeps 0.45.0");
  assert.ok(read("README.md").includes("v0.50.0"), "README is v0.48.0");
  assert.ok(read("TASKS.md").includes("v0.46.0 accounts, so people can use an app"), "TASKS records v0.46 work");
  assert.ok(read("TASKS.md").includes("Release v0.46.0"), "TASKS records Release v0.46.0");
  assert.ok(read("PROGRESS.md").includes("Last update: 2026-12-22 (v0.50.0)"), "PROGRESS is v0.48.0");
  assert.ok(read("PROGRESS.md").includes("v0.46.0: accounts, so people can use an app"), "PROGRESS records v0.46 work");
  assert.ok(read("DECISIONS.md").includes("## D-0070:"), "DECISIONS records D-0070");
  const spec = read("docs/spec/23-auth.md");
  for (const needle of ["Cookies in `std/http`", "Forms in `std/http`", "CSRF tokens in `std/auth` and `std/http`", "HTML escaping in `std/http`", "Passwords in `std/auth`", "Sessions in `std/auth`", "File locking in `std/io`", "Durable chat sessions", "Account lifecycle", "Login rate limit", "What this still does NOT protect", "SameSite=Lax", "210000", "203"]) {
    assert.ok(spec.includes(needle), `spec chapter 23 contains ${needle}`);
  }
  assert.equal(read("docs/spec/23-auth.md"), read("docs/docs/spec/23-auth.md"), "spec chapter 23 mirror matches");
  assert.equal(read("docs/spec/22-production-server.md"), read("docs/docs/spec/22-production-server.md"), "spec chapter 22 mirror matches");
  assert.equal(read("docs/spec/README.md"), read("docs/docs/spec/README.md"), "spec README mirror matches");
  assert.ok(read("docs/spec/README.md").includes("23-auth.md"), "spec README lists chapter 23");
  const spec22 = read("docs/spec/22-production-server.md");
  for (const needle of ["Accounts, sessions and cookies in the chat server (v0.46, hardened in v0.47)", "users.json", "X-Forwarded-For $remote_addr", "203 checks"]) {
    assert.ok(spec22.includes(needle), `spec chapter 22 contains ${needle}`);
  }
  const builtData = read("docs/built-data.js");
  assert.ok(builtData.includes("0.50.0"), "built-data version is 0.48.0");
  assert.ok(read("docs/start.html").includes("v0.50.0"), "start page is v0.48.0");
  assert.ok(authPage.includes("v0.50.0"), "auth page is v0.48.0");
});
