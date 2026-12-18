import { CERTIFICATE_TEMPLATES, type CertificateRecord } from "./types";
import { formatDisplayDate } from "./validation";

export function buildVerifyUrl(certId: string, origin: string): string {
  return `${origin.replace(/\/$/, "")}/verify/${encodeURIComponent(certId)}`;
}

export function buildLinkedInAddParams(
  cert: CertificateRecord,
  origin: string
): URLSearchParams {
  const [year, month] = cert.issueDate.split("-");
  const verifyUrl = buildVerifyUrl(cert.id, origin);
  return new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: cert.programTitle,
    organizationName: "TechKnots Academy LLP",
    issueYear: year || "2026",
    issueMonth: String(Number(month || "1")),
    certId: cert.id,
    certUrl: verifyUrl,
  });
}

export function buildLinkedInAddUrl(
  cert: CertificateRecord,
  origin: string
): string {
  const qs = buildLinkedInAddParams(cert, origin);
  return `https://www.linkedin.com/profile/add?${qs.toString()}`;
}

export function buildLinkedInSharePostUrl(
  cert: CertificateRecord,
  origin: string
): string {
  const verifyUrl = buildVerifyUrl(cert.id, origin);
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    verifyUrl
  )}`;
}

/**
 * Attempts to open the native LinkedIn app on Android/iOS for adding a credential,
 * falling back to the standard web URL when the app is not installed or on desktop.
 */
export function openLinkedInAddToProfile(
  cert: CertificateRecord,
  origin: string
): void {
  const qs = buildLinkedInAddParams(cert, origin).toString();
  const webUrl = `https://www.linkedin.com/profile/add?${qs}`;

  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return;
  }

  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (isAndroid) {
    const intentUrl = `intent://www.linkedin.com/profile/add?${qs}#Intent;scheme=https;package=com.linkedin.android;S.browser_fallback_url=${encodeURIComponent(
      webUrl
    )};end`;
    window.location.href = intentUrl;
    return;
  }

  if (isIOS) {
    const appUrl = `linkedin://profile/add?${qs}`;
    const start = Date.now();
    window.location.href = appUrl;
    setTimeout(() => {
      if (Date.now() - start < 1500) {
        window.open(webUrl, "_blank", "noopener,noreferrer");
      }
    }, 700);
    return;
  }

  window.open(webUrl, "_blank", "noopener,noreferrer");
}

export function buildLinkedInManualDetails(
  cert: CertificateRecord,
  origin: string
): string {
  const verifyUrl = buildVerifyUrl(cert.id, origin);
  return [
    `Name: ${cert.programTitle}`,
    `Issuing organization: TechKnots Academy LLP`,
    `Issue date: ${formatDisplayDate(cert.issueDate)}`,
    `Credential ID: ${cert.id}`,
    `Credential URL: ${verifyUrl}`,
  ].join("\n");
}

export function buildRecipientShareMessage(
  cert: CertificateRecord,
  origin: string
): string {
  const verifyUrl = buildVerifyUrl(cert.id, origin);
  const linkedInUrl = buildLinkedInAddUrl(cert, origin);
  const label = CERTIFICATE_TEMPLATES[cert.type].label;

  return [
    `Hi ${cert.recipientName},`,
    ``,
    `Congratulations on completing "${cert.programTitle}" (${label}) with TechKnots Academy LLP!`,
    ``,
    `Certificate ID: ${cert.id}`,
    `Verify Authenticity: ${verifyUrl}`,
    `Add to LinkedIn Profile: ${linkedInUrl}`,
    ``,
    `Best regards,`,
    `TechKnots Academy LLP`,
  ].join("\n");
}
