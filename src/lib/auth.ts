import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "tk_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return (
    process.env.CERT_SIGNING_SECRET ||
    "techknots-academy-llp-standard-credential-signing-key-2026"
  );
}

export function getAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE || "TechKnots@2026";
}

export function verifyPasscode(input: string): boolean {
  const expected = getAdminPasscode();
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionToken(): string {
  const expiresAt = String(Date.now() + SESSION_TTL_MS);
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(expiresAt)
    .digest("hex");
  return `${expiresAt}.${sig}`;
}

export function verifyAdminSessionToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [expiresAt, sig] = parts;
  const expNum = Number(expiresAt);
  if (!Number.isFinite(expNum) || Date.now() > expNum) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(expiresAt)
    .digest("hex");

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
