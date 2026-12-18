import crypto from "node:crypto";
import type { CertificateType } from "./types";

const ISSUER_NAME = "TechKnots Academy LLP";

function getSigningSecret(): string {
  return (
    process.env.CERT_SIGNING_SECRET ||
    "techknots-academy-llp-standard-credential-signing-key-2026"
  );
}

export interface SignableCertificatePayload {
  id: string;
  type: CertificateType;
  recipientName: string;
  recipientEmail: string | null;
  programTitle: string;
  focusArea: string;
  keyAreas: string;
  startDate: string;
  endDate: string;
  issueDate: string;
  signatoryName: string;
}

export function canonicalizePayload(payload: SignableCertificatePayload): string {
  return JSON.stringify({
    issuer: ISSUER_NAME,
    id: payload.id,
    type: payload.type,
    recipientName: payload.recipientName.trim(),
    recipientEmail: (payload.recipientEmail || "").trim().toLowerCase(),
    programTitle: payload.programTitle.trim(),
    focusArea: payload.focusArea.trim(),
    keyAreas: payload.keyAreas.trim(),
    startDate: payload.startDate,
    endDate: payload.endDate,
    issueDate: payload.issueDate,
    signatoryName: payload.signatoryName.trim(),
  });
}

export function signCertificatePayload(
  payload: SignableCertificatePayload
): string {
  const canonical = canonicalizePayload(payload);
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(canonical)
    .digest("hex");
}

export function verifyCertificateHash(
  payload: SignableCertificatePayload,
  storedHash: string
): boolean {
  const expected = signCertificatePayload(payload);
  if (expected.length !== storedHash.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(storedHash, "hex")
  );
}

export function formatFingerprint(hash: string): string {
  if (!hash || hash.length < 16) return hash;
  return `TK-SIG-${hash.slice(0, 6).toUpperCase()}-${hash
    .slice(-6)
    .toUpperCase()}`;
}
