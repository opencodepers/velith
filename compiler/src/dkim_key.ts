// Ed25519 DKIM key generation for `velith dkim-key` (v0.54).
// Writes a PKCS#8 PEM private key (mode 600, read by std/dkim) and returns the
// RFC 8463 DNS TXT record: v=DKIM1; k=ed25519; p=<base64 of the 32-byte key>.
// It does not publish DNS and does not send mail.

import { chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { dirname } from "node:path";

export interface DkimKeyOptions {
  domain: string;
  selector: string;
  keyPath: string;
  force: boolean;
}

export interface DkimKeyResult {
  keyPath: string;
  domain: string;
  selector: string;
  publicKeyB64: string;
  dnsName: string;
  dnsValue: string;
  txtRecord: string;
}

function validDomain(domain: string): boolean {
  if (domain.length < 1 || domain.length > 253) return false;
  const labels = domain.split(".");
  for (const label of labels) {
    if (label.length < 1 || label.length > 63) return false;
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/i.test(label)) return false;
  }
  return true;
}

function validSelector(selector: string): boolean {
  if (selector.length < 1 || selector.length > 63) return false;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/i.test(selector);
}

export function generateDkimKey(opts: DkimKeyOptions): DkimKeyResult {
  const domain = opts.domain.trim().toLowerCase();
  const selector = opts.selector.trim().toLowerCase();
  if (!validDomain(domain)) {
    throw new Error("invalid domain; use a DNS name such as example.com");
  }
  if (!validSelector(selector)) {
    throw new Error("invalid selector; use letters, digits and hyphens, for example velith");
  }
  if (existsSync(opts.keyPath) && !opts.force) {
    throw new Error(`key file already exists: ${opts.keyPath}; pass --force to replace it`);
  }
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const spki = publicKey.export({ type: "spki", format: "der" }) as Buffer;
  // RFC 8410 SPKI for Ed25519 is a 12-byte prefix plus the raw 32-byte key.
  if (spki.length !== 44 || spki.subarray(0, 12).toString("hex") !== "302a300506032b6570032100") {
    throw new Error("unexpected Ed25519 SPKI encoding");
  }
  const raw = spki.subarray(12);
  const publicKeyB64 = raw.toString("base64");
  mkdirSync(dirname(opts.keyPath), { recursive: true });
  writeFileSync(opts.keyPath, pem, { mode: 0o600 });
  chmodSync(opts.keyPath, 0o600);
  const dnsName = `${selector}._domainkey.${domain}`;
  const dnsValue = `v=DKIM1; k=ed25519; p=${publicKeyB64}`;
  return {
    keyPath: opts.keyPath,
    domain,
    selector,
    publicKeyB64,
    dnsName,
    dnsValue,
    txtRecord: `${dnsName}. IN TXT "${dnsValue}"`,
  };
}
