"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import {
  Check,
  ClipboardCopy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LogOut,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  CERTIFICATE_TEMPLATES,
  type CertificateRecord,
  type CertificateType,
} from "@/lib/types";
import { certificateInputSchema, formatDisplayDate } from "@/lib/validation";
import { formatFingerprint } from "@/lib/crypto";
import { buildRecipientShareMessage } from "@/lib/share";
import {
  copyBrandedQrToClipboard,
  DEFAULT_QR_LOGO,
  downloadBrandedQrPng,
} from "@/lib/qr-export";
import { BrandedQrCode } from "./BrandedQrCode";

type TabId = "generator" | "bulk" | "registry";

interface FormState {
  type: CertificateType;
  recipientName: string;
  recipientEmail: string;
  programTitle: string;
  focusArea: string;
  keyAreas: string;
  startDate: string;
  endDate: string;
  issueDate: string;
  recognitionText: string;
  signatoryName: string;
  signatoryTitle: string;
  gradeOrHours: string;
}

const DEFAULT_FORM: FormState = {
  type: "INTERNSHIP",
  recipientName: "",
  recipientEmail: "",
  programTitle: CERTIFICATE_TEMPLATES.INTERNSHIP.defaultProgram,
  focusArea: CERTIFICATE_TEMPLATES.INTERNSHIP.defaultFocus,
  keyAreas: CERTIFICATE_TEMPLATES.INTERNSHIP.defaultKeyAreas,
  startDate: "2026-08-01",
  endDate: "2026-09-30",
  issueDate: "2026-09-30",
  recognitionText: CERTIFICATE_TEMPLATES.INTERNSHIP.defaultRecognition,
  signatoryName: "NIXON E",
  signatoryTitle: "Founder & Director, TechKnots Academy LLP",
  gradeOrHours: "",
};

const LOGO_STORAGE_KEY = "tk_qr_center_logo";

const SAMPLE_CSV = `type,recipientName,recipientEmail,programTitle,focusArea,keyAreas,startDate,endDate,issueDate,gradeOrHours
WORKSHOP,Ananya Krishnan,ananya.k@example.com,Hands-On Agentic AI & Modern Web Workshop,FULL-STACK WEB & AI,"Next.js Architecture, API Design, AI Workflows",2026-11-10,2026-11-12,2026-11-12,18 Hours
VAC,Rohan Deshmukh,rohan.d@example.com,Cloud-Native Engineering & Automation (30 Hours),CLOUD & DEVOPS,"2 Academic Credits, 30 Contact Hours, Grade A+",2026-10-01,2026-10-30,2026-11-02,2 Credits | Grade A+`;

export function CredentialQrStudio() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("generator");
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [issued, setIssued] = useState<CertificateRecord | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // QR settings & default TechKnots logo
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(DEFAULT_QR_LOGO);
  const [transparentBg, setTransparentBg] = useState(true);
  const [includeCaption, setIncludeCaption] = useState(true);
  const [copiedState, setCopiedState] = useState<string | null>(null);

  // Registry state
  const [records, setRecords] = useState<CertificateRecord[]>([]);
  const [stats, setStats] = useState<{
    total: number;
    active: number;
    revoked: number;
    storage?: "supabase" | "sqlite";
  }>({ total: 0, active: 0, revoked: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [loadingRegistry, setLoadingRegistry] = useState(false);

  // Bulk CSV state
  const [csvRows, setCsvRows] = useState<
    Array<{
      rowNumber: number;
      raw: FormState;
      valid: boolean;
      errors: string[];
    }>
  >([]);
  const [bulkResult, setBulkResult] = useState<{
    count?: number;
    error?: string;
    certificates?: CertificateRecord[];
  } | null>(null);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  const [origin, setOrigin] = useState("https://verify.techknots.in");
  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      const savedLogo = window.localStorage.getItem(LOGO_STORAGE_KEY);
      if (savedLogo) setLogoDataUrl(savedLogo);
    }
  }, []);

  const flashCopied = (key: string) => {
    setCopiedState(key);
    setTimeout(() => setCopiedState(null), 1800);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (result) {
        setLogoDataUrl(result);
        window.localStorage.setItem(LOGO_STORAGE_KEY, result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearLogo = () => {
    setLogoDataUrl(DEFAULT_QR_LOGO);
    window.localStorage.removeItem(LOGO_STORAGE_KEY);
  };

  const loadRegistry = useCallback(async () => {
    setLoadingRegistry(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (filterType !== "ALL") params.set("type", filterType);
      if (filterStatus !== "ALL") params.set("status", filterStatus);

      const res = await fetch(`/api/certificates?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setRecords(data.certificates || []);
        setStats(data.stats || { total: 0, active: 0, revoked: 0 });
      }
    } catch (err) {
      console.error("Failed to load registry:", err);
    } finally {
      setLoadingRegistry(false);
    }
  }, [searchQuery, filterType, filterStatus]);

  useEffect(() => {
    loadRegistry();
  }, [loadRegistry]);

  const handleTypeChange = (newType: CertificateType) => {
    const tpl = CERTIFICATE_TEMPLATES[newType];
    setIssued(null);
    setFieldErrors({});
    setSubmitError(null);
    setForm((prev) => ({
      ...prev,
      type: newType,
      programTitle: tpl.defaultProgram,
      focusArea: tpl.defaultFocus,
      keyAreas: tpl.defaultKeyAreas,
      recognitionText: tpl.defaultRecognition,
    }));
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = certificateInputSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setSubmitError("Fix the highlighted fields before generating.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setSubmitError(data.error || "Failed to generate credential.");
        return;
      }

      setIssued(data.certificate);
      loadRegistry();
    } catch {
      setSubmitError("Network error while generating credential.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeId =
    issued?.id ||
    `TK-${CERTIFICATE_TEMPLATES[form.type].code}-${
      form.issueDate?.slice(0, 4) || "2026"
    }-XXXX`;
  const verifyUrl = `${origin}/verify/${encodeURIComponent(activeId)}`;

  const handleCopyId = async (id: string, key = "id") => {
    await navigator.clipboard.writeText(id);
    flashCopied(key);
  };

  const handleCopyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    flashCopied("url");
  };

  const handleCopyShareMessage = async (
    cert: CertificateRecord,
    key = "share"
  ) => {
    const msg = buildRecipientShareMessage(cert, origin);
    await navigator.clipboard.writeText(msg);
    flashCopied(key);
  };

  const handleCopyQr = async (id: string) => {
    const url = `${origin}/verify/${encodeURIComponent(id)}`;
    await copyBrandedQrToClipboard({
      url,
      logoDataUrl,
      transparentBg,
      includeCaption,
      size: 600,
    });
    flashCopied("qr");
  };

  const handleDownloadQr = async (id: string, recipientName?: string) => {
    const url = `${origin}/verify/${encodeURIComponent(id)}`;
    const safeName = recipientName
      ? `${id}-${recipientName.replace(/[^a-zA-Z0-9]+/g, "-")}`
      : id;
    await downloadBrandedQrPng({
      url,
      logoDataUrl,
      transparentBg,
      includeCaption,
      size: 800,
      filename: `${safeName}-QR.png`,
    });
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkResult(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedRows = results.data.map((row, idx) => {
          const typeRaw = (row.type || "WORKSHOP").trim().toUpperCase();
          const validType: CertificateType = [
            "INTERNSHIP",
            "WORKSHOP",
            "VAC",
            "TRAINING",
            "ACHIEVEMENT",
          ].includes(typeRaw)
            ? (typeRaw as CertificateType)
            : "WORKSHOP";

          const tpl = CERTIFICATE_TEMPLATES[validType];
          const candidate: FormState = {
            type: validType,
            recipientName: (row.recipientName || "").trim(),
            recipientEmail: (row.recipientEmail || "").trim(),
            programTitle: (row.programTitle || tpl.defaultProgram).trim(),
            focusArea: (row.focusArea || tpl.defaultFocus).trim(),
            keyAreas: (row.keyAreas || tpl.defaultKeyAreas).trim(),
            startDate: (row.startDate || "").trim(),
            endDate: (row.endDate || "").trim(),
            issueDate: (row.issueDate || row.endDate || "").trim(),
            gradeOrHours: (row.gradeOrHours || "").trim(),
            signatoryName: (row.signatoryName || "NIXON E").trim(),
            signatoryTitle: (
              row.signatoryTitle || "Founder & Director, TechKnots Academy LLP"
            ).trim(),
            recognitionText: (
              row.recognitionText || tpl.defaultRecognition
            ).trim(),
          };

          const check = certificateInputSchema.safeParse(candidate);
          return {
            rowNumber: idx + 1,
            raw: candidate,
            valid: check.success,
            errors: check.success
              ? []
              : check.error.issues.map(
                  (i) => `${i.path.join(".")}: ${i.message}`
                ),
          };
        });
        setCsvRows(parsedRows);
      },
    });
  };

  const handleBulkIssue = async () => {
    const validRows = csvRows.filter((r) => r.valid).map((r) => r.raw);
    if (validRows.length === 0) return;

    setBulkSubmitting(true);
    setBulkResult(null);
    try {
      const res = await fetch("/api/certificates/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: validRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBulkResult({ error: data.error || "Bulk generation failed." });
      } else {
        setBulkResult({
          count: data.count,
          certificates: data.certificates,
        });
        loadRegistry();
      }
    } catch {
      setBulkResult({ error: "Network error during bulk generation." });
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleDownloadAllBulkQrs = async () => {
    if (!bulkResult?.certificates) return;
    for (const cert of bulkResult.certificates) {
      await handleDownloadQr(cert.id, cert.recipientName);
      await new Promise((r) => setTimeout(r, 150));
    }
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "techknots-canva-batch-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRevokeOrRestore = async (record: CertificateRecord) => {
    if (record.status === "ISSUED") {
      const reason = window.prompt(
        `Revocation reason for ${record.id} (${record.recipientName}):`,
        "Issued with incorrect details"
      );
      if (!reason || reason.trim().length < 5) return;

      await fetch(`/api/certificates/${encodeURIComponent(record.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
    } else {
      await fetch(`/api/certificates/${encodeURIComponent(record.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
    }
    loadRegistry();
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans">
      {/* Clean Top Bar */}
      <header className="bg-white border-b border-neutral-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-sm tracking-tight text-neutral-900">
              TechKnots Credential &amp; QR Tool
            </span>
            {stats.storage && (
              <span
                className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                  stats.storage === "supabase"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-neutral-100 text-neutral-600 border-neutral-200"
                }`}
              >
                {stats.storage === "supabase" ? "Supabase" : "Local SQLite"}
              </span>
            )}
          </div>

          <nav className="flex items-center gap-1">
            {(
              [
                { id: "generator", label: "ID & QR" },
                { id: "bulk", label: "Bulk CSV" },
                { id: "registry", label: `Registry (${stats.total})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/verify"
              className="text-xs font-medium text-neutral-700 hover:text-neutral-950 border border-neutral-300 px-3 py-1.5 rounded-md bg-white"
            >
              Verify Portal
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.refresh();
              }}
              title="Lock generator"
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-950 border border-neutral-300 px-2.5 py-1.5 rounded-md bg-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* TAB 1: SINGLE ID & QR GENERATOR */}
        {activeTab === "generator" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
            {/* Left Form */}
            <section className="bg-white border border-neutral-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h1 className="text-sm font-semibold text-neutral-900">
                  Certificate Details
                </h1>
                <span className="text-[11px] text-neutral-500">
                  Validated &amp; HMAC-SHA256 signed
                </span>
              </div>

              {/* Type Selector */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  Object.keys(CERTIFICATE_TEMPLATES) as CertificateType[]
                ).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleTypeChange(t)}
                    className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer ${
                      form.type === t
                        ? "bg-neutral-900 text-white border-neutral-900"
                        : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"
                    }`}
                  >
                    {CERTIFICATE_TEMPLATES[t].label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleIssue} className="space-y-3">
                {submitError && (
                  <div className="p-2.5 rounded border border-red-300 bg-red-50 text-red-800 text-xs">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Recipient Name *
                    </label>
                    <input
                      type="text"
                      value={form.recipientName}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, recipientName: e.target.value });
                      }}
                      placeholder="e.g. Alfredo Torres"
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                    />
                    {fieldErrors.recipientName && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.recipientName[0]}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Recipient Email
                    </label>
                    <input
                      type="email"
                      value={form.recipientEmail}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, recipientEmail: e.target.value });
                      }}
                      placeholder="optional"
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                    />
                    {fieldErrors.recipientEmail && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.recipientEmail[0]}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Program / Course / Workshop Title *
                  </label>
                  <input
                    type="text"
                    value={form.programTitle}
                    onChange={(e) => {
                      setIssued(null);
                      setForm({ ...form, programTitle: e.target.value });
                    }}
                    className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      {CERTIFICATE_TEMPLATES[form.type].col1Label} *
                    </label>
                    <input
                      type="text"
                      value={form.focusArea}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, focusArea: e.target.value });
                      }}
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Hours / Credits / Grade
                    </label>
                    <input
                      type="text"
                      value={form.gradeOrHours}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, gradeOrHours: e.target.value });
                      }}
                      placeholder="e.g. 30 Hours"
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {CERTIFICATE_TEMPLATES[form.type].col2Label} *
                  </label>
                  <input
                    type="text"
                    value={form.keyAreas}
                    onChange={(e) => {
                      setIssued(null);
                      setForm({ ...form, keyAreas: e.target.value });
                    }}
                    className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, startDate: e.target.value });
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded border border-neutral-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      End Date *
                    </label>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, endDate: e.target.value });
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded border border-neutral-300"
                    />
                    {fieldErrors.endDate && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.endDate[0]}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Issue Date *
                    </label>
                    <input
                      type="date"
                      value={form.issueDate}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, issueDate: e.target.value });
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded border border-neutral-300"
                    />
                    {fieldErrors.issueDate && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.issueDate[0]}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Signatory Name *
                    </label>
                    <input
                      type="text"
                      value={form.signatoryName}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, signatoryName: e.target.value });
                      }}
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Signatory Title *
                    </label>
                    <input
                      type="text"
                      value={form.signatoryTitle}
                      onChange={(e) => {
                        setIssued(null);
                        setForm({ ...form, signatoryTitle: e.target.value });
                      }}
                      className="w-full px-3 py-1.5 text-sm rounded border border-neutral-300"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-md bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? "Generating..."
                    : "Generate Certificate ID & QR"}
                </button>
              </form>
            </section>

            {/* Right Output Panel */}
            <section className="bg-white border border-neutral-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h2 className="text-sm font-semibold text-neutral-900">
                  Canva Output
                </h2>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                    issued
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {issued ? "Issued & Signed" : "Preview"}
                </span>
              </div>

              {/* Certificate ID */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-neutral-600">
                  Certificate ID
                </label>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-neutral-300 bg-neutral-50">
                  <span className="font-mono text-base font-bold text-neutral-900">
                    {activeId}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyId(activeId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium cursor-pointer"
                  >
                    {copiedState === "id" ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3.5 h-3.5" /> Copy ID
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Logo Upload for QR Center */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded border border-neutral-200 bg-neutral-50">
                <div className="text-xs text-neutral-700">
                  <span className="font-medium">QR Center Logo:</span>{" "}
                  {logoDataUrl === DEFAULT_QR_LOGO
                    ? "TechKnots Official Logo"
                    : "Custom logo"}
                </div>
                <div className="flex items-center gap-2">
                  <label className="px-2.5 py-1 rounded border border-neutral-300 bg-white hover:bg-neutral-100 text-xs font-medium cursor-pointer">
                    Change Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {logoDataUrl !== DEFAULT_QR_LOGO && (
                    <button
                      type="button"
                      onClick={handleClearLogo}
                      title="Reset to TechKnots logo"
                      className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* QR Preview */}
              <div className="p-4 rounded border border-neutral-200 bg-white flex flex-col items-center space-y-3">
                <BrandedQrCode
                  value={verifyUrl}
                  logoDataUrl={logoDataUrl}
                  size={136}
                  caption={
                    includeCaption ? "Scan to Verify Authenticity" : ""
                  }
                />

                <div className="flex items-center gap-4 text-xs text-neutral-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={transparentBg}
                      onChange={(e) => setTransparentBg(e.target.checked)}
                    />
                    Transparent PNG
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCaption}
                      onChange={(e) => setIncludeCaption(e.target.checked)}
                    />
                    Caption
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyQr(activeId)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium cursor-pointer"
                  >
                    {copiedState === "qr" ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied!
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-3.5 h-3.5" /> Copy QR Image
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadQr(activeId, form.recipientName)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-900 text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PNG
                  </button>
                </div>
              </div>

              {/* Verification URL */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Verification URL</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(verifyUrl)}
                      className="text-neutral-900 font-medium hover:underline cursor-pointer"
                    >
                      {copiedState === "url" ? "Copied" : "Copy"}
                    </button>
                    {issued && (
                      <Link
                        href={`/verify/${issued.id}`}
                        className="inline-flex items-center gap-1 text-neutral-900 font-medium hover:underline"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
                <div className="font-mono text-[11px] text-neutral-600 break-all bg-neutral-50 px-2.5 py-1.5 rounded border border-neutral-200">
                  {verifyUrl}
                </div>
                {issued && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500">
                      <span>Signature Digest</span>
                      <span className="font-mono text-neutral-800">
                        {formatFingerprint(issued.credentialHash)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyShareMessage(issued)}
                      className="w-full py-2 rounded border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 text-xs font-medium cursor-pointer"
                    >
                      {copiedState === "share"
                        ? "Recipient Message Copied!"
                        : "Copy Recipient Share Message (Email / WhatsApp)"}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: BULK CSV */}
        {activeTab === "bulk" && (
          <div className="bg-white border border-neutral-200 rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-neutral-900">
                  Bulk CSV → Certificate IDs &amp; QR PNGs
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Upload participant CSV to validate, issue IDs, and download QR
                  PNGs.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-neutral-300 text-xs font-medium hover:bg-neutral-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Sample CSV
              </button>
            </div>

            <label className="flex flex-col items-center justify-center border border-dashed border-neutral-300 rounded-lg p-8 bg-neutral-50 hover:bg-neutral-100/70 transition cursor-pointer">
              <Upload className="w-6 h-6 text-neutral-600 mb-2" />
              <span className="text-xs font-medium text-neutral-800">
                Upload CSV file
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>

            {bulkResult?.error && (
              <div className="p-3 rounded border border-red-300 bg-red-50 text-red-800 text-xs">
                {bulkResult.error}
              </div>
            )}

            {bulkResult?.certificates && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-900">
                    Issued {bulkResult.count} credentials
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadAllBulkQrs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-neutral-900 text-white text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download All QR PNGs
                  </button>
                </div>

                <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-600 uppercase">
                      <tr>
                        <th className="px-3 py-2">ID</th>
                        <th className="px-3 py-2">Recipient</th>
                        <th className="px-3 py-2">Program</th>
                        <th className="px-3 py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {bulkResult.certificates.map((c) => (
                        <tr key={c.id}>
                          <td className="px-3 py-2 font-mono font-semibold">
                            {c.id}
                          </td>
                          <td className="px-3 py-2">{c.recipientName}</td>
                          <td className="px-3 py-2 text-neutral-600">
                            {c.programTitle}
                          </td>
                          <td className="px-3 py-2 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => handleCopyId(c.id, c.id)}
                              className="px-2 py-1 rounded border border-neutral-300 hover:bg-neutral-50 cursor-pointer"
                            >
                              {copiedState === c.id ? "Copied" : "Copy ID"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadQr(c.id, c.recipientName)
                              }
                              className="px-2 py-1 rounded bg-neutral-900 text-white cursor-pointer"
                            >
                              QR PNG
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {csvRows.length > 0 && !bulkResult?.certificates && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span>
                    {csvRows.length} rows •{" "}
                    <strong className="text-emerald-700">
                      {csvRows.filter((r) => r.valid).length} valid
                    </strong>{" "}
                    •{" "}
                    <strong className="text-red-600">
                      {csvRows.filter((r) => !r.valid).length} invalid
                    </strong>
                  </span>
                  <button
                    type="button"
                    disabled={
                      bulkSubmitting ||
                      csvRows.filter((r) => r.valid).length === 0
                    }
                    onClick={handleBulkIssue}
                    className="px-3 py-1.5 rounded bg-neutral-900 text-white font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {bulkSubmitting ? "Issuing..." : "Generate Valid IDs & QRs"}
                  </button>
                </div>

                <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-600 uppercase">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Recipient</th>
                        <th className="px-3 py-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {csvRows.map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="px-3 py-2 font-mono">
                            #{row.rowNumber}
                          </td>
                          <td className="px-3 py-2">{row.raw.type}</td>
                          <td className="px-3 py-2">
                            {row.raw.recipientName || "—"}
                          </td>
                          <td className="px-3 py-2">
                            {row.valid ? (
                              <span className="text-emerald-700 font-medium">
                                Valid
                              </span>
                            ) : (
                              <span className="text-red-600">
                                {row.errors.join("; ")}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REGISTRY */}
        {activeTab === "registry" && (
          <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, recipient, or program..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-1.5 text-sm rounded border border-neutral-300 bg-white"
              >
                <option value="ALL">All Types</option>
                {(
                  Object.keys(CERTIFICATE_TEMPLATES) as CertificateType[]
                ).map((t) => (
                  <option key={t} value={t}>
                    {CERTIFICATE_TEMPLATES[t].label}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 text-sm rounded border border-neutral-300 bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="ISSUED">Issued</option>
                <option value="REVOKED">Revoked</option>
              </select>
            </div>

            <div className="overflow-x-auto border border-neutral-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-600 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">ID</th>
                    <th className="px-3 py-2.5">Recipient</th>
                    <th className="px-3 py-2.5">Program</th>
                    <th className="px-3 py-2.5">Issue Date</th>
                    <th className="px-3 py-2.5">Scans</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {loadingRegistry ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-6 text-center text-neutral-500"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-6 text-center text-neutral-500"
                      >
                        No matching certificates.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-neutral-50">
                        <td className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap">
                          {rec.id}
                        </td>
                        <td className="px-3 py-2.5 font-medium">
                          {rec.recipientName}
                        </td>
                        <td className="px-3 py-2.5 text-neutral-600">
                          {rec.programTitle}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {formatDisplayDate(rec.issueDate)}
                        </td>
                        <td
                          className="px-3 py-2.5 font-mono text-neutral-700"
                          title={
                            rec.lastVerifiedAt
                              ? `Last verified: ${rec.lastVerifiedAt}`
                              : "Not verified yet"
                          }
                        >
                          {rec.verificationCount ?? 0}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded font-medium ${
                              rec.status === "ISSUED"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyId(rec.id, rec.id)}
                            className="px-2 py-1 rounded border border-neutral-300 hover:bg-neutral-100 cursor-pointer"
                          >
                            {copiedState === rec.id ? "Copied" : "Copy ID"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyShareMessage(rec, `msg-${rec.id}`)
                            }
                            className="px-2 py-1 rounded border border-neutral-300 hover:bg-neutral-100 cursor-pointer"
                          >
                            {copiedState === `msg-${rec.id}`
                              ? "Copied"
                              : "Copy Msg"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadQr(rec.id, rec.recipientName)
                            }
                            className="px-2 py-1 rounded border border-neutral-300 hover:bg-neutral-100 cursor-pointer"
                          >
                            QR PNG
                          </button>
                          <Link
                            href={`/verify/${rec.id}`}
                            className="inline-block px-2 py-1 rounded bg-neutral-900 text-white"
                          >
                            Verify
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRevokeOrRestore(rec)}
                            className="px-2 py-1 rounded border border-neutral-300 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                          >
                            {rec.status === "ISSUED" ? (
                              "Revoke"
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <RotateCcw className="w-3 h-3" /> Restore
                              </span>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
