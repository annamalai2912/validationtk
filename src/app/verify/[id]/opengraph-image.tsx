import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { CERTIFICATE_TEMPLATES, type CertificateType } from "@/lib/types";
import { CERTIFICATE_ID_REGEX, formatDisplayDate } from "@/lib/validation";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

async function fetchCertForOg(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data } = await supabase
    .from("certificates")
    .select("id, type, recipient_name, program_title, issue_date, status")
    .ilike("id", id)
    .limit(1)
    .maybeSingle();

  return data as {
    id: string;
    type: CertificateType;
    recipient_name: string;
    program_title: string;
    issue_date: string;
    status: string;
  } | null;
}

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
      cert = await fetchCertForOg(decodedId);
    } catch {
      cert = null;
    }
  }

  const isVerified = cert ? cert.status === "ISSUED" : false;
  const label =
    cert && CERTIFICATE_TEMPLATES[cert.type]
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
          backgroundColor: "#FFFFFF",
        }}
      >
        {/* Top Emerald Accent Bar */}
        <div
          style={{
            width: "100%",
            height: 16,
            backgroundColor: "#0B4F30",
            display: "flex",
          }}
        />

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 64px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
            }}
          >
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: "#111827",
                display: "flex",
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
                display: "flex",
              }}
            >
              {isVerified ? "Verified Authentic" : "Credential Verification"}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#0B4F30",
                textTransform: "uppercase",
                letterSpacing: 1.5,
                display: "flex",
              }}
            >
              {label}
            </div>
            <div
              style={{
                fontSize: 56,
                fontWeight: 800,
                color: "#111827",
                lineHeight: 1.1,
                display: "flex",
              }}
            >
              {cert ? cert.recipient_name : decodedId}
            </div>
            <div
              style={{
                fontSize: 30,
                color: "#374151",
                lineHeight: 1.3,
                display: "flex",
              }}
            >
              {cert
                ? cert.program_title
                : "Official Credential Verification Portal"}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
            }}
          >
            <div
              style={{
                width: "100%",
                height: 2,
                backgroundColor: "#E5E7EB",
                marginBottom: 20,
                display: "flex",
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 22,
                color: "#4B5563",
                width: "100%",
              }}
            >
              <div style={{ fontWeight: 700, color: "#111827", display: "flex" }}>
                ID: {cert ? cert.id : decodedId}
              </div>
              <div style={{ display: "flex" }}>
                {cert ? `Issued ${formatDisplayDate(cert.issue_date)}` : ""}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
