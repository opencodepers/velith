// Shared source of truth for documented test suite counts (v0.61.0).
// Test scripts assert their final check count against this table, and
// scripts/check_site.mjs rejects any rendered page that names a stale count.
export const EXPECTED_SUITE_CHECKS = Object.freeze({
  demos: 1469,
  anchor: 358,
  argon2: 32,
  totp: 39,
  "2fa": 74,
  smtp: 57,
  email: 92,
  ops: 122,
  hardening: 72,
  passkeys: 157,
  claims: 24,
  rotation: 35,
  budget: 88,
  dkim: 140,
  rsasign: 79,
  crypto: 207,
  tls: 181,
  sig: 321,
  x509: 313,
  tlsclient: 252,
  httpsserver: 77,
  serve: 127,
  ws: 51,
  persist: 43,
  cluster: 33,
  auth: 205,
  security: 271,
  http: 99,
  lsp: 203,
});

export const EXPECTED_NODE_TESTS = 390;
