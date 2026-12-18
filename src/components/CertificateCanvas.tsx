"use client";

import React from "react";
import { CERTIFICATE_TEMPLATES, type CertificateType } from "@/lib/types";
import { formatDisplayDate } from "@/lib/validation";
import { formatFingerprint } from "@/lib/crypto";
import { BrandedQrCode } from "./BrandedQrCode";
import {
  SignatureMark,
  TechKnotsGoldSeal,
  TechKnotsWordmark,
} from "./TechKnotsLogo";

export interface CertificateRenderData {
  id: string;
  type: CertificateType;
  recipientName: string;
  programTitle: string;
  focusArea: string;
  keyAreas: string;
  startDate: string;
  endDate: string;
  issueDate: string;
  recognitionText: string;
  signatoryName: string;
  signatoryTitle: string;
  gradeOrHours?: string | null;
  status?: "ISSUED" | "REVOKED";
  credentialHash?: string;
}

interface CertificateCanvasProps {
  data: CertificateRenderData;
  verifyBaseUrl?: string;
  scale?: number;
  className?: string;
}

export function CertificateCanvas({
  data,
  verifyBaseUrl = "https://verify.techknots.in",
  scale = 1,
  className = "",
}: CertificateCanvasProps) {
  const template = CERTIFICATE_TEMPLATES[data.type];
  const verifyUrl = `${verifyBaseUrl.replace(/\/$/, "")}/verify/${encodeURIComponent(
    data.id
  )}`;

  const formattedStart = formatDisplayDate(data.startDate);
  const formattedEnd = formatDisplayDate(data.endDate);
  const formattedIssue = formatDisplayDate(data.issueDate);
  const isSingleDay = data.startDate === data.endDate;

  // Split signatory title if it includes company name, or show clean 2-line title
  const titleLines = data.signatoryTitle.includes(",")
    ? data.signatoryTitle.split(",").map((s) => s.trim())
    : [data.signatoryTitle, "TechKnots Academy LLP"];

  const keyAreaItems = data.keyAreas
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      className={`relative origin-top-left select-none ${className}`}
      style={{
        width: 794 * scale,
        height: 1123 * scale,
      }}
    >
      <div
        id="certificate-sheet"
        className="relative w-[794px] h-[1123px] bg-[#FDFBF6] text-[#111827] overflow-hidden shadow-2xl print:shadow-none"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          fontFamily: "Georgia, 'Times New Roman', serif",
        }}
      >
        {/* Top-Right & Bottom-Left Wavy Line Art */}
        <svg
          viewBox="0 0 794 1123"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Top-right subtle green curves */}
          <g stroke="#0B4F30" strokeOpacity="0.22" strokeWidth="1" fill="none">
            {Array.from({ length: 14 }).map((_, i) => (
              <path
                key={`tr-${i}`}
                d={`M ${530 + i * 11},-10 C ${610 + i * 6},90 ${700 + i * 3},145 810,${
                  155 + i * 11
                }`}
              />
            ))}
          </g>
          {/* Bottom-left subtle green curves */}
          <g stroke="#0B4F30" strokeOpacity="0.22" strokeWidth="1" fill="none">
            {Array.from({ length: 14 }).map((_, i) => (
              <path
                key={`bl-${i}`}
                d={`M -16,${880 + i * 11} C ${90 + i * 4},${920 + i * 5} ${
                  160 + i * 7
                },1010 ${220 + i * 12},1135`}
              />
            ))}
          </g>
        </svg>

        {/* Outer & Inner Emerald Borders */}
        <div className="absolute inset-[26px] border-[2.2px] border-[#0B4F30] pointer-events-none" />
        <div className="absolute inset-[34px] border-[1px] border-[#186A43] pointer-events-none" />

        {/* Top-Left Geometric Ribbon & Gold Chevron */}
        <svg
          viewBox="0 0 220 220"
          className="absolute top-0 left-0 w-[190px] h-[190px] pointer-events-none"
          aria-hidden="true"
        >
          <polygon points="0,0 135,0 0,135" fill="#0B4F30" />
          <polygon points="0,0 92,0 0,92" fill="#083B23" />
          <polygon points="0,124 124,0 144,0 0,144" fill="#136E43" />
          <path
            d="M 18,46 L 86,114 L 18,182"
            fill="none"
            stroke="#C99B3B"
            strokeWidth="12"
            strokeLinejoin="miter"
          />
        </svg>

        {/* Bottom-Right Geometric Ribbon & Gold Chevron */}
        <svg
          viewBox="0 0 220 220"
          className="absolute bottom-0 right-0 w-[190px] h-[190px] pointer-events-none"
          aria-hidden="true"
        >
          <polygon points="220,220 85,220 220,85" fill="#0B4F30" />
          <polygon points="220,220 128,220 220,128" fill="#083B23" />
          <polygon points="220,96 96,220 76,220 220,76" fill="#136E43" />
          <path
            d="M 202,174 L 134,106 L 202,38"
            fill="none"
            stroke="#C99B3B"
            strokeWidth="12"
            strokeLinejoin="miter"
          />
        </svg>

        {/* Revoked Watermark if applicable */}
        {data.status === "REVOKED" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <div className="border-[6px] border-red-700/75 text-red-700/75 px-10 py-4 rounded-xl -rotate-24 text-5xl font-black tracking-[0.22em] uppercase bg-white/70">
              REVOKED
            </div>
          </div>
        )}

        {/* Main Content Container */}
        <div className="relative z-10 flex flex-col justify-between h-full px-[66px] pt-[58px] pb-[46px]">
          {/* Header Row */}
          <header className="flex items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-4">
              <div className="font-sans">
                <TechKnotsWordmark />
              </div>
              <div className="h-[46px] w-[1.8px] bg-[#B8862D]" />
              <div className="text-[17px] leading-[1.2] text-[#1F2937] font-serif">
                <div>TechKnots</div>
                <div>Academy LLP</div>
              </div>
            </div>

            <div className="text-right font-sans">
              <div className="text-[10px] font-bold tracking-[0.14em] text-[#4B5563] uppercase">
                CERTIFICATE ID
              </div>
              <div className="text-[13px] font-bold tracking-wider text-[#0B4F30] font-mono mt-0.5">
                {data.id}
              </div>
            </div>
          </header>

          {/* Center Body */}
          <main className="flex flex-col items-center text-center my-auto pt-4">
            <h1 className="text-[29px] leading-[1.25] font-bold tracking-[0.04em] text-[#0F172A] uppercase">
              <span className="block">{template.headingLine1}</span>
              <span className="block">{template.headingLine2}</span>
            </h1>

            <p className="mt-5 text-[18px] text-[#374151]">
              This document formally certifies that
            </p>

            {/* Recipient Name */}
            <div className="mt-5 w-full max-w-[540px]">
              <div className="text-[46px] leading-[1.12] font-normal text-[#B38328] tracking-wide px-2">
                {data.recipientName || "Recipient Name"}
              </div>
              <div className="mt-3 h-[1.5px] w-full bg-[#C89D45]" />
            </div>

            {/* Program & Duration Statement */}
            <p
              className="mt-6 max-w-[570px] text-[16.5px] leading-[1.55] text-[#1F2937] font-sans"
            >
              {template.actionVerb}{" "}
              <strong className="font-semibold text-[#0F172A]">
                {data.programTitle}
              </strong>{" "}
              at{" "}
              <strong className="font-semibold text-[#0F172A]">
                TechKnots Academy LLP
              </strong>{" "}
              {isSingleDay ? (
                <>
                  on{" "}
                  <strong className="font-semibold text-[#0F172A]">
                    {formattedStart}
                  </strong>
                  .
                </>
              ) : (
                <>
                  from{" "}
                  <strong className="font-semibold text-[#0F172A]">
                    {formattedStart}
                  </strong>{" "}
                  to{" "}
                  <strong className="font-semibold text-[#0F172A]">
                    {formattedEnd}
                  </strong>
                  .
                </>
              )}
            </p>

            {/* 3-Column Gold-Bordered Details Card */}
            <div className="mt-7 w-full max-w-[590px] border-[1.5px] border-[#C59B38] rounded-[14px] bg-[#FDFBF6]/90 grid grid-cols-3 divide-x divide-[#C59B38] font-sans">
              <div className="px-4 py-5 flex flex-col items-center justify-center">
                <span className="text-[11px] font-medium tracking-[0.09em] text-[#4B5563] uppercase">
                  {template.col1Label}
                </span>
                <span className="mt-2.5 text-[13px] font-bold leading-[1.35] text-[#111827] uppercase">
                  {data.focusArea}
                </span>
              </div>

              <div className="px-4 py-5 flex flex-col items-center justify-center">
                <span className="text-[11px] font-medium tracking-[0.09em] text-[#4B5563] uppercase">
                  {template.col2Label}
                </span>
                <span className="mt-2.5 text-[12.5px] font-bold leading-[1.38] text-[#111827]">
                  {keyAreaItems.length > 1
                    ? keyAreaItems.map((item, idx) => (
                        <span key={idx} className="block">
                          {item}
                          {idx < keyAreaItems.length - 1 ? "," : ""}
                        </span>
                      ))
                    : data.keyAreas}
                </span>
              </div>

              <div className="px-4 py-5 flex flex-col items-center justify-center">
                <span className="text-[11px] font-medium tracking-[0.09em] text-[#4B5563] uppercase">
                  {template.col3Label}
                </span>
                <span className="mt-2.5 text-[13.5px] font-bold text-[#111827]">
                  {formattedIssue}
                </span>
                {data.gradeOrHours && (
                  <span className="mt-1 text-[10.5px] font-semibold text-[#0B4F30] bg-[#0B4F30]/10 px-2 py-0.5 rounded-full">
                    {data.gradeOrHours}
                  </span>
                )}
              </div>
            </div>

            {/* Gold Diamond Divider */}
            <div className="mt-7 w-full max-w-[440px] flex items-center gap-3">
              <div className="h-[1.2px] flex-1 bg-[#C89D45]" />
              <span className="text-[#C89D45] text-[18px] leading-none">
                ✦
              </span>
              <div className="h-[1.2px] flex-1 bg-[#C89D45]" />
            </div>

            {/* Recognition Text */}
            <p className="mt-5 max-w-[565px] text-[14.5px] leading-[1.52] text-[#1F2937] font-sans">
              {data.recognitionText}
            </p>
          </main>

          {/* Footer: Signature | Gold Seal | Divider | Branded QR */}
          <footer className="pt-4">
            <div className="grid grid-cols-[1fr_auto_auto_1fr] items-end gap-5 pb-4">
              {/* Left: Signatory */}
              <div className="flex flex-col items-start font-sans pl-2">
                <div className="mb-1">
                  <SignatureMark />
                </div>
                <div className="w-[175px] h-[1px] bg-[#374151]" />
                <div className="mt-2 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                  {data.signatoryName}
                </div>
                {titleLines.map((line, i) => (
                  <div key={i} className="text-[11px] text-[#374151] leading-tight">
                    {line}
                  </div>
                ))}
              </div>

              {/* Center: Official Gold Seal */}
              <div className="flex items-center justify-center pb-1">
                <TechKnotsGoldSeal />
              </div>

              {/* Vertical Gold Divider */}
              <div className="h-[112px] w-[1.8px] bg-[#B8862D] self-center mx-1" />

              {/* Right: Branded QR Code with Corner Brackets & Center Emblem */}
              <div className="flex flex-col items-center justify-center pr-2 font-sans">
                <BrandedQrCode
                  value={verifyUrl}
                  size={84}
                  caption="Scan to Verify Authenticity"
                />
              </div>
            </div>

            {/* Bottom Gold Rule + Cryptographic Verification Micro-Bar */}
            <div className="border-t-[1.8px] border-[#B8862D] pt-2 flex items-center justify-between text-[9px] font-sans text-[#4B5563]">
              <span className="font-mono">
                Credential Digest:{" "}
                {data.credentialHash
                  ? formatFingerprint(data.credentialHash)
                  : "PENDING-ISSUE-HASH"}
              </span>
              <span>
                Verify online: techknots.in/verify/{data.id}
              </span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
