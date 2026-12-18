import { ImageResponse } from "next/og";
import { getCertificateById } from "@/lib/db";
import { CERTIFICATE_TEMPLATES } from "@/lib/types";
import { CERTIFICATE_ID_REGEX, formatDisplayDate } from "@/lib/validation";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id || "").trim().toUpperCase();

  let cert = null;
  if (CERTIFICATE_ID_REGEX.test(decodedId)) {
    try {
      cert = await getCertificateById(decodedId);
    } catch {
      cert = null;
    }
  }

  const isVerified = cert && cert.status === "ISSUED";
  const label = cert
    ? CERTIFICATE_TEMPLATES[cert.type].label
    : "Credential Verification";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          padding: "56px 64px",
          borderTop: "14px solid #0B4F30",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: "#111827",
            }}
          >
            TechKnots Academy LLP
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: isVerified ? "#ECFDF5" : "#FEF2F2",
              color: isVerified ? "#065F46" : "#991B1B",
              border: isVerified
                ? "2px solid #A7F3D0"
                : "2px solid #FECACA",
            }}
          >
            {isVerified ? "Verified Authentic" : "Credential Verification"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 600,
              color: "#0B4F30",
              textTransform: "uppercase",
              letterSpacing: 1.5,
            }}
          >
            {label}
          </div>
          <div
            style={{
              fontSize: 58,
              fontWeight: 800,
              color: "#111827",
              lineHeight: 1.1,
            }}
          >
            {cert ? cert.recipientName : decodedId}
          </div>
          <div
            style={{
              fontSize: 30,
              color: "#374151",
              lineHeight: 1.3,
            }}
          >
            {cert
              ? cert.programTitle
              : "Official Credential Verification Portal"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E5E7EB",
            paddingTop: 24,
            fontSize: 22,
            color: "#4B5563",
          }}
        >
          <div style={{ fontWeight: 700, color: "#111827" }}>
            ID: {cert ? cert.id : decodedId}
          </div>
          <div>
            {cert ? `Issued ${formatDisplayDate(cert.issueDate)}` : ""}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
