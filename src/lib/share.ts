import { CERTIFICATE_TEMPLATES, type CertificateRecord } from "./types";

export function buildLinkedInAddUrl(
  cert: CertificateRecord,
  origin: string
): string {
  const [year, month] = cert.issueDate.split("-");
  const verifyUrl = `${origin.replace(/\/$/, "")}/verify/${encodeURIComponent(
    cert.id
  )}`;
  const qs = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: cert.programTitle,
    organizationName: "TechKnots Academy LLP",
    issueYear: year || "2026",
    issueMonth: String(Number(month || "1")),
    certId: cert.id,
    certUrl: verifyUrl,
  });
  return `https://www.linkedin.com/profile/add?${qs.toString()}`;
}

export function buildRecipientShareMessage(
  cert: CertificateRecord,
  origin: string
): string {
  const verifyUrl = `${origin.replace(/\/$/, "")}/verify/${encodeURIComponent(
    cert.id
  )}`;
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
