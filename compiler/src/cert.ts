// Self-signed localhost certificate generation for `velith cert` (v0.42).
// Builds a small v3 X.509 certificate by hand (DER) and signs it with Node's
// crypto for P-256 (ecdsa-with-SHA256), Ed25519 or RSA 2048
// (sha256WithRSAEncryption). The certificate has
// subjectAltName for localhost, 127.0.0.1, ::1 plus --host values,
// basicConstraints CA:FALSE critical, keyUsage digitalSignature critical and
// extendedKeyUsage serverAuth. It does not issue wildcard or public CA certs.

import { chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { generateKeyPairSync, randomBytes, sign, createHash } from "node:crypto";
import { isIP } from "node:net";
import { dirname, resolve } from "node:path";

export type CertKeyType = "p256" | "ed25519" | "rsa";

export interface CertOptions {
  certPath: string;
  keyPath: string;
  keyType: CertKeyType;
  hosts: string[];
  days: number;
  force: boolean;
}

export interface CertResult {
  certPath: string;
  keyPath: string;
  keyType: CertKeyType;
  subject: string;
  sans: string[];
  notBefore: string;
  notAfter: string;
  serialHex: string;
  fingerprint: string;
  sha256Hex: string;
}

function derLen(n: number): Buffer {
  if (n < 0x80) return Buffer.from([n]);
  const bytes: number[] = [];
  let v = n;
  while (v > 0) {
    bytes.unshift(v & 0xff);
    v = Math.floor(v / 256);
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function tlv(tag: number, content: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), derLen(content.length), content]);
}

const seq = (...parts: Buffer[]): Buffer => tlv(0x30, Buffer.concat(parts));
const setOf = (...parts: Buffer[]): Buffer => tlv(0x31, Buffer.concat(parts));
const octet = (b: Buffer): Buffer => tlv(0x04, b);
const utf8 = (s: string): Buffer => tlv(0x0c, Buffer.from(s, "utf8"));
const oid = (bytes: number[]): Buffer => tlv(0x06, Buffer.from(bytes));
const derInt = (bytes: Buffer): Buffer => {
  let i = 0;
  while (i < bytes.length - 1 && bytes[i] === 0) i++;
  let body = bytes.subarray(i);
  if (body.length === 0) body = Buffer.from([0]);
  if (body[0] & 0x80) body = Buffer.concat([Buffer.from([0]), body]);
  return tlv(0x02, body);
};
const boolTrue = (): Buffer => tlv(0x01, Buffer.from([0xff]));

// OIDs as DER content bytes.
const OID_CN = [0x55, 0x04, 0x03]; // 2.5.4.3 commonName
const OID_BASIC_CONSTRAINTS = [0x55, 0x1d, 0x13]; // 2.5.29.19
const OID_KEY_USAGE = [0x55, 0x1d, 0x0f]; // 2.5.29.15
const OID_EXT_KEY_USAGE = [0x55, 0x1d, 0x25]; // 2.5.29.37
const OID_SAN = [0x55, 0x1d, 0x11]; // 2.5.29.17
const OID_SERVER_AUTH = [0x2b, 0x06, 0x01, 0x05, 0x05, 0x07, 0x03, 0x01]; // 1.3.6.1.5.5.7.3.1
const OID_ECDSA_SHA256 = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02]; // 1.2.840.10045.4.3.2
const OID_ED25519 = [0x2b, 0x65, 0x70]; // 1.3.101.112
const OID_RSA_SHA256 = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b]; // 1.2.840.113549.1.1.11

function utcTime(d: Date): Buffer {
  const y = d.getUTCFullYear();
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  if (y >= 1950 && y <= 2049) {
    const s = pad(y % 100) + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z";
    return tlv(0x17, Buffer.from(s, "ascii"));
  }
  const s = pad(y, 4) + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z";
  return tlv(0x18, Buffer.from(s, "ascii"));
}

function parseIPv4(host: string): Buffer | null {
  const parts = host.split(".");
  if (parts.length !== 4) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    if (p.length > 1 && p.startsWith("0")) return null;
    out.push(n);
  }
  return Buffer.from(out);
}

function parseIPv6(host: string): Buffer | null {
  // Handle the common textual IPv6 forms, including ::, ::1 and IPv4 tails.
  let text = host;
  if (text.startsWith("[") && text.endsWith("]")) text = text.slice(1, -1);
  let tail: number[] = [];
  const lastColon = text.lastIndexOf(":");
  const tailText = text.slice(lastColon + 1);
  if (tailText.includes(".")) {
    const v4 = parseIPv4(tailText);
    if (!v4) return null;
    tail = [v4[0]!, v4[1]!, v4[2]!, v4[3]!];
    text = text.slice(0, lastColon + 1) + "0:0";
  }
  const doubleAt = text.indexOf("::");
  if (doubleAt !== text.lastIndexOf("::")) return null;
  const parseGroups = (part: string): number[] | null => {
    if (part === "") return [];
    const out: number[] = [];
    for (const g of part.split(":")) {
      if (g === "" || g.length > 4 || !/^[0-9a-fA-F]+$/.test(g)) return null;
      out.push(parseInt(g, 16));
    }
    return out;
  };
  let groups: number[] = [];
  if (doubleAt >= 0) {
    const left = parseGroups(text.slice(0, doubleAt));
    const right = parseGroups(text.slice(doubleAt + 2));
    if (!left || !right) return null;
    groups = [...left, ...right];
    if (groups.length > 8) return null;
    const zeros = new Array(8 - groups.length).fill(0);
    groups = [...left, ...zeros, ...right];
  } else {
    const all = parseGroups(text);
    if (!all || all.length !== 8) return null;
    groups = all;
  }
  if (text.includes(".")) {
    // The dotted tail was replaced by two placeholder groups above.
    const at = groups.length - 2;
    groups[at] = tail[0]! << 8 | tail[1]!;
    groups[at + 1] = tail[2]! << 8 | tail[3]!;
  }
  if (groups.length !== 8) return null;
  const out = Buffer.alloc(16);
  for (let i = 0; i < 8; i++) out.writeUInt16BE(groups[i]! & 0xffff, i * 2);
  return out;
}

function generalNameForHost(raw: string): { kind: "dns" | "ip"; value: string; der: Buffer } {
  let host = raw.trim();
  if (host.length === 0) throw new Error("host must not be empty");
  if (host.includes("*")) throw new Error("wildcard hosts are not supported (self-signed localhost certificates only)");
  if (host.toLowerCase() === "localhost") {
    return { kind: "dns", value: "localhost", der: tlv(0x82, Buffer.from("localhost", "ascii")) };
  }
  const v4 = parseIPv4(host);
  if (v4) return { kind: "ip", value: host, der: tlv(0x87, v4) };
  if (isIP(host) === 6 || host.includes(":")) {
    const v6 = parseIPv6(host);
    if (!v6) throw new Error(`invalid IPv6 host \`${raw}\``);
    host = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
    return { kind: "ip", value: host, der: tlv(0x87, v6) };
  }
  if (!/^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(host) || host.includes("..")) {
    throw new Error(`invalid DNS host \`${raw}\``);
  }
  return { kind: "dns", value: host, der: tlv(0x82, Buffer.from(host, "ascii")) };
}

function extension(oidBytes: number[], critical: boolean, value: Buffer): Buffer {
  const parts: Buffer[] = [oid(oidBytes)];
  if (critical) parts.push(boolTrue());
  parts.push(octet(value));
  return seq(...parts);
}

export function formatFingerprint(hex: string): string {
  const lower = hex.toLowerCase();
  const out: string[] = [];
  for (let i = 0; i < lower.length; i += 2) out.push(lower.slice(i, i + 2).toUpperCase());
  return out.join(":");
}

export function generateSelfSignedCert(opts: CertOptions): CertResult {
  if (opts.days < 1 || opts.days > 3650) {
    throw new Error("validity days must be between 1 and 3650");
  }
  const certPath = resolve(opts.certPath);
  const keyPath = resolve(opts.keyPath);
  if (!opts.force) {
    if (existsSync(certPath)) {
      throw new Error(`certificate file \`${opts.certPath}\` already exists; use --force to overwrite`);
    }
    if (existsSync(keyPath)) {
      throw new Error(`private key file \`${opts.keyPath}\` already exists; use --force to overwrite`);
    }
  }
  if (certPath === keyPath) throw new Error("certificate and key paths must be different");

  let privateKeyPem: string;
  let spkiDer: Buffer;
  let signAlg: Buffer;
  let signFn: (tbs: Buffer) => Buffer;
  if (opts.keyType === "p256") {
    const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    privateKeyPem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    spkiDer = pair.publicKey.export({ type: "spki", format: "der" });
    signAlg = seq(oid(OID_ECDSA_SHA256));
    signFn = (tbs) => sign("sha256", tbs, pair.privateKey);
  } else if (opts.keyType === "ed25519") {
    const pair = generateKeyPairSync("ed25519");
    privateKeyPem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    spkiDer = pair.publicKey.export({ type: "spki", format: "der" });
    signAlg = seq(oid(OID_ED25519));
    signFn = (tbs) => sign(null, tbs, pair.privateKey);
  } else if (opts.keyType === "rsa") {
    const pair = generateKeyPairSync("rsa", { modulusLength: 2048, publicExponent: 0x10001 });
    privateKeyPem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    spkiDer = pair.publicKey.export({ type: "spki", format: "der" });
    signAlg = seq(oid(OID_RSA_SHA256), tlv(0x05, Buffer.alloc(0)));
    signFn = (tbs) => sign("sha256", tbs, pair.privateKey);
  } else {
    throw new Error(`unknown key type \`${String(opts.keyType)}\` (use p256, ed25519 or rsa)`);
  }

  const requestedHosts = ["localhost", "127.0.0.1", "::1", ...opts.hosts];
  const names: { kind: "dns" | "ip"; value: string; der: Buffer }[] = [];
  const seen = new Set<string>();
  for (const raw of requestedHosts) {
    const g = generalNameForHost(raw);
    const key = `${g.kind}:${g.value.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(g);
  }
  const sanValue = seq(...names.map((n) => n.der));
  const sans = names.map((n) => n.value);

  const now = Date.now();
  const notBeforeDate = new Date(now - 5 * 60 * 1000);
  const notAfterDate = new Date(now + opts.days * 24 * 60 * 60 * 1000);
  const serial = randomBytes(16);
  serial[0] = serial[0]! & 0x7f;
  if (serial[0] === 0) serial[0] = 1;

  const subjectName = seq(setOf(seq(oid(OID_CN), utf8("localhost"))));
  const sigAlg = signAlg;
  const extensions = seq(
    extension(OID_BASIC_CONSTRAINTS, true, seq()),
    extension(OID_KEY_USAGE, true, tlv(0x03, Buffer.from([0x07, 0x80]))),
    extension(OID_EXT_KEY_USAGE, false, seq(oid(OID_SERVER_AUTH))),
    extension(OID_SAN, false, sanValue),
  );
  const tbs = seq(
    tlv(0xa0, derInt(Buffer.from([2]))), // version v3
    derInt(serial),
    sigAlg,
    subjectName,
    seq(utcTime(notBeforeDate), utcTime(notAfterDate)),
    subjectName,
    spkiDer,
    tlv(0xa3, extensions),
  );
  const signature = signFn(tbs);
  const certDer = seq(tbs, sigAlg, tlv(0x03, Buffer.concat([Buffer.from([0]), signature])));
  const certPem = `-----BEGIN CERTIFICATE-----\n${certDer.toString("base64").match(/.{1,64}/g)!.join("\n")}\n-----END CERTIFICATE-----\n`;

  mkdirSync(dirname(certPath), { recursive: true });
  mkdirSync(dirname(keyPath), { recursive: true });
  // Write the private key first with mode 0600, then force the mode even when
  // overwriting an existing file with looser permissions.
  writeFileSync(keyPath, privateKeyPem, { mode: 0o600 });
  chmodSync(keyPath, 0o600);
  writeFileSync(certPath, certPem, { mode: 0o644 });

  const sha256Hex = createHash("sha256").update(certDer).digest("hex");
  return {
    certPath,
    keyPath,
    keyType: opts.keyType,
    subject: "CN=localhost",
    sans,
    notBefore: notBeforeDate.toISOString(),
    notAfter: notAfterDate.toISOString(),
    serialHex: serial.toString("hex"),
    fingerprint: formatFingerprint(sha256Hex),
    sha256Hex,
  };
}
