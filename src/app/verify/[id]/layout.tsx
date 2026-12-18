import type { Metadata } from "next";
import { getCertificateById } from "@/lib/db";
import { CERTIFICATE_TEMPLATES } from "@/lib/types";
import { CERTIFICATE_ID_REGEX, formatDisplayDate } from "@/lib/validation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id || "").trim().toUpperCase();

  if (!CERTIFICATE_ID_REGEX.test(decodedId)) {
    return {
      title: "Credential Verification | TechKnots Academy LLP",
      description:
        "Verify TechKnots Academy LLP internship, workshop, and VAC credentials.",
    };
  }

  try {
    const cert = await getCertificateById(decodedId);
    if (!cert) {
      return {
        title: `Credential ${decodedId} Not Found | TechKnots Academy LLP`,
        description:
          "This Certificate ID was not found in the TechKnots Academy LLP registry.",
      };
    }

    const label = CERTIFICATE_TEMPLATES[cert.type].label;
    const statusText =
      cert.status === "ISSUED" ? "Verified Authentic" : "Revoked Credential";
    const title = `${statusText}: ${cert.recipientName} — ${cert.programTitle} | TechKnots Academy LLP`;
    const description = `${label} (${cert.id}) issued on ${formatDisplayDate(
      cert.issueDate
    )}. Validated skills: ${cert.keyAreas}.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        siteName: "TechKnots Academy LLP Verification",
      },
      twitter: {
        card: "summary",
        title,
        description,
      },
    };
  } catch {
    return {
      title: `Verify ${decodedId} | TechKnots Academy LLP`,
      description:
        "Verify TechKnots Academy LLP internship, workshop, and VAC credentials.",
    };
  }
}

export default function VerifyIdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
