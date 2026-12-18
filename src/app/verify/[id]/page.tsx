"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { CERTIFICATE_TEMPLATES, type CertificateRecord } from "@/lib/types";
import { formatDisplayDate } from "@/lib/validation";
import { formatFingerprint } from "@/lib/crypto";
import { BrandedQrCode } from "@/components/BrandedQrCode";

interface VerifyResponse {
  valid: boolean;
  formatValid: boolean;
  hashValid?: boolean;
  error?: string;
  certificate?: CertificateRecord;
}

function VerifyCertificateContent() {
  const params = useParams<{ id: string }>();
  const certId = decodeURIComponent(params.id || "");
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>("/techknots-logo.png");
  const [origin, setOrigin] = useState("https://verify.techknots.in");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      const saved = window.localStorage.getItem("tk_qr_center_logo");
      if (saved) setLogoDataUrl(saved);
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/certificates/${encodeURIComponent(certId)}`)
      .then(async (res) => {
        const data = (await res.json()) as VerifyResponse;
        if (active) setResult(data);
      })
      .catch(() => {
        if (active) {
          setResult({
            valid: false,
            formatValid: false,
            error: "Unable to reach verification server.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [certId]);

  const cert = result?.certificate;
  const verifyUrl = `${origin}/verify/${encodeURIComponent(certId)}`;

  const linkedInUrl = cert
    ? (() => {
        const [year, month] = cert.issueDate.split("-");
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
      })()
    : "#";

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col">
      <header className="bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="font-semibold text-sm">
            TechKnots Academy LLP — Credential Verification
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/verify"
              className="text-xs font-medium text-neutral-600 hover:text-neutral-950"
            >
              Verify Another
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-950"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Generator
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        {loading ? (
          <div className="bg-white border border-neutral-200 rounded-lg p-10 text-center text-sm text-neutral-500">
            Verifying <span className="font-mono">{certId}</span>...
          </div>
        ) : !cert ? (
          <div className="bg-white border border-red-200 rounded-lg p-8 text-center space-y-3">
            <XCircle className="w-8 h-8 text-red-600 mx-auto" />
            <h1 className="text-base font-semibold text-neutral-900">
              Credential Not Found
            </h1>
            <p className="text-xs text-neutral-600">{result?.error}</p>
            <div className="font-mono text-xs bg-neutral-100 py-1.5 px-3 rounded inline-block">
              {certId}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
            {result?.valid ? (
              <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                  <div>
                    <h1 className="font-semibold text-emerald-950 text-sm">
                      Verified Authentic Credential
                    </h1>
                    <p className="text-xs text-emerald-800">
                      Issued by TechKnots Academy LLP • HMAC-SHA256 verified
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-white border border-emerald-300 text-emerald-900">
                  {cert.id}
                </span>
              </div>
            ) : (
              <div className="bg-red-50 border-b border-red-200 px-6 py-4 flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-700 shrink-0" />
                <div>
                  <h1 className="font-semibold text-red-950 text-sm">
                    {cert.status === "REVOKED"
                      ? "Certificate Revoked"
                      : "Signature Mismatch"}
                  </h1>
                  <p className="text-xs text-red-800">
                    {cert.revokedReason || "This credential is not active."}
                  </p>
                </div>
              </div>
            )}

            <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
              <div className="space-y-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    {CERTIFICATE_TEMPLATES[cert.type].label}
                  </div>
                  <h2 className="text-xl font-bold text-neutral-900 mt-0.5">
                    {cert.recipientName}
                  </h2>
                  <p className="text-sm text-neutral-700 mt-0.5">
                    {cert.programTitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-neutral-50 p-3.5 rounded border border-neutral-200">
                  <div>
                    <div className="text-neutral-500">
                      {CERTIFICATE_TEMPLATES[cert.type].col1Label}
                    </div>
                    <div className="font-semibold text-neutral-900 mt-0.5">
                      {cert.focusArea}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Issue Date</div>
                    <div className="font-semibold text-neutral-900 mt-0.5">
                      {formatDisplayDate(cert.issueDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Duration</div>
                    <div className="font-medium text-neutral-800 mt-0.5">
                      {formatDisplayDate(cert.startDate)} –{" "}
                      {formatDisplayDate(cert.endDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Signatory</div>
                    <div className="font-medium text-neutral-800 mt-0.5">
                      {cert.signatoryName}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1.5">
                    Skills &amp; Key Areas
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cert.keyAreas
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-xs text-neutral-800"
                        >
                          {skill}
                        </span>
                      ))}
                    {cert.gradeOrHours && (
                      <span className="px-2 py-0.5 rounded bg-neutral-900 text-white text-xs font-medium">
                        {cert.gradeOrHours}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-xs text-neutral-500 flex items-center justify-between pt-2 border-t border-neutral-100">
                  <span>Signature Digest</span>
                  <span className="font-mono text-neutral-800">
                    {formatFingerprint(cert.credentialHash)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 p-4 rounded border border-neutral-200 bg-neutral-50">
                <BrandedQrCode
                  value={verifyUrl}
                  logoDataUrl={logoDataUrl}
                  size={116}
                  caption="Scan to Verify Authenticity"
                />

                {result?.valid && (
                  <a
                    href={linkedInUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#0A66C2] hover:bg-[#004182] text-white font-medium text-xs transition"
                  >
                    Add to LinkedIn
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 font-medium text-xs cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Verify URL
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function VerifyCertificatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center text-neutral-500 text-sm">
          Loading...
        </div>
      }
    >
      <VerifyCertificateContent />
    </Suspense>
  );
}
