"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  PlusCircle,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import {
  CERTIFICATE_TEMPLATES,
  type CertificateRecord,
  type CertificateType,
} from "@/lib/types";
import { certificateInputSchema, formatDisplayDate } from "@/lib/validation";
import { CertificateCanvas } from "./CertificateCanvas";
import { TechKnotsEmblem } from "./TechKnotsLogo";

type TabId = "studio" | "bulk" | "registry";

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
  recipientName: "Alfredo Torres",
  recipientEmail: "alfredo.torres@example.com",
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

const SAMPLE_CSV = `type,recipientName,recipientEmail,programTitle,focusArea,keyAreas,startDate,endDate,issueDate,gradeOrHours,signatoryName,signatoryTitle,recognitionText
WORKSHOP,Ananya Krishnan,ananya.k@example.com,Hands-On Agentic AI & Modern Web Workshop,FULL-STACK WEB & AI,"Next.js Architecture, API Design, AI Workflows",2026-11-10,2026-11-12,2026-11-12,18 Hours,NIXON E,"Founder & Director, TechKnots Academy LLP",This certificate acknowledges active hands-on participation and successful completion of all workshop lab exercises.
VAC,Rohan Deshmukh,rohan.d@example.com,Cloud-Native Engineering & Automation (30 Hours),CLOUD & DEVOPS,"2 Academic Credits, 30 Contact Hours, Grade A+",2026-10-01,2026-10-30,2026-11-02,2 Credits | Grade A+,NIXON E,"Founder & Director, TechKnots Academy LLP",This certificate is awarded upon fulfilling all attendance and practical evaluation standards prescribed by TechKnots Academy LLP.`;

export function CertificateStudio() {
  const [activeTab, setActiveTab] = useState<TabId>("studio");
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [issuedPreview, setIssuedPreview] = useState<CertificateRecord | null>(
    null
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Registry state
  const [records, setRecords] = useState<CertificateRecord[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, revoked: 0 });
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

  // Base URL for QR codes
  const [origin, setOrigin] = useState("https://verify.techknots.in");
  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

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
    setIssuedPreview(null);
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

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = certificateInputSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setSubmitError("Please fix the highlighted validation errors.");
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
        setSubmitError(data.error || "Failed to issue certificate.");
        return;
      }

      setIssuedPreview(data.certificate);
      loadRegistry();
    } catch {
      setSubmitError("Network error while issuing certificate.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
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
        setBulkResult({ error: data.error || "Bulk issuance failed." });
      } else {
        setBulkResult({
          count: data.count,
          certificates: data.certificates,
        });
        loadRegistry();
      }
    } catch {
      setBulkResult({ error: "Network error during bulk issuance." });
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "techknots-certificates-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRevokeOrRestore = async (record: CertificateRecord) => {
    if (record.status === "ISSUED") {
      const reason = window.prompt(
        `Enter revocation reason for ${record.id} (${record.recipientName}):`,
        "Issued with incorrect program dates"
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

  const handleLoadIntoStudio = (record: CertificateRecord) => {
    setForm({
      type: record.type,
      recipientName: record.recipientName,
      recipientEmail: record.recipientEmail || "",
      programTitle: record.programTitle,
      focusArea: record.focusArea,
      keyAreas: record.keyAreas,
      startDate: record.startDate,
      endDate: record.endDate,
      issueDate: record.issueDate,
      recognitionText: record.recognitionText,
      signatoryName: record.signatoryName,
      signatoryTitle: record.signatoryTitle,
      gradeOrHours: record.gradeOrHours || "",
    });
    setIssuedPreview(record);
    setActiveTab("studio");
  };

  const previewData = useMemo(() => {
    if (issuedPreview) {
      return issuedPreview;
    }
    const code = CERTIFICATE_TEMPLATES[form.type].code;
    const year = form.issueDate?.slice(0, 4) || "2026";
    return {
      id: `TK-${code}-${year}-PREVIEW`,
      ...form,
      status: "ISSUED" as const,
      credentialHash: undefined,
    };
  }, [form, issuedPreview]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation Bar */}
      <header className="no-print sticky top-0 z-40 bg-[#0B4F30] text-white border-b border-[#186A43] shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-lg">
              <TechKnotsEmblem className="w-6 h-6" color="#0B4F30" />
            </div>
            <div>
              <div className="font-bold tracking-tight text-base leading-tight">
                TechKnots Academy LLP
              </div>
              <div className="text-[11px] text-emerald-200/90">
                Certificate Studio &amp; Credential Validation System
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1.5 bg-[#083B23] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab("studio")}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeTab === "studio"
                  ? "bg-white text-[#0B4F30] shadow-xs"
                  : "text-emerald-100 hover:bg-white/10"
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              Single Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("bulk")}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeTab === "bulk"
                  ? "bg-white text-[#0B4F30] shadow-xs"
                  : "text-emerald-100 hover:bg-white/10"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              Bulk CSV
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("registry")}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                activeTab === "registry"
                  ? "bg-white text-[#0B4F30] shadow-xs"
                  : "text-emerald-100 hover:bg-white/10"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Registry ({stats.total})
            </button>
          </nav>

          <Link
            href="/verify"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C59B27] hover:bg-[#b58c1e] text-[#0F172A] font-semibold text-sm transition"
          >
            <Search className="w-4 h-4" />
            Public Verify Portal
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 print:p-0 print:max-w-none">
        {/* TAB 1: SINGLE STUDIO */}
        {activeTab === "studio" && (
          <div className="grid grid-cols-1 xl:grid-cols-[460px_1fr] gap-6 items-start print:block">
            {/* Left Form Panel */}
            <section className="no-print bg-white rounded-2xl border border-emerald-900/10 shadow-sm p-5 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#0B4F30]" />
                  Configure &amp; Validate Certificate
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  All credentials are validated against TechKnots standards and
                  signed with an HMAC-SHA256 digest + QR verification link.
                </p>
              </div>

              {/* Template Type Pills */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                  Certificate Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    Object.keys(CERTIFICATE_TEMPLATES) as CertificateType[]
                  ).map((t) => {
                    const active = form.type === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleTypeChange(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? "bg-[#0B4F30] text-white border-[#0B4F30]"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50"
                        }`}
                      >
                        {CERTIFICATE_TEMPLATES[t].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleIssueCertificate} className="space-y-3.5">
                {submitError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {issuedPreview && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        Issued: {issuedPreview.id}
                      </span>
                      <Link
                        href={`/verify/${issuedPreview.id}`}
                        className="inline-flex items-center gap-1 text-[#0B4F30] underline font-semibold"
                      >
                        Verify Live <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      QR code is now embedded with the official verification
                      URL. Click &ldquo;Print / Save PDF&rdquo; to export.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Recipient Full Name *
                    </label>
                    <input
                      type="text"
                      value={form.recipientName}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, recipientName: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                      placeholder="e.g. Alfredo Torres"
                    />
                    {fieldErrors.recipientName && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.recipientName[0]}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Recipient Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={form.recipientEmail}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, recipientEmail: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                      placeholder="name@example.com"
                    />
                    {fieldErrors.recipientEmail && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.recipientEmail[0]}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Program / Course / Workshop Title *
                  </label>
                  <input
                    type="text"
                    value={form.programTitle}
                    onChange={(e) => {
                      setIssuedPreview(null);
                      setForm({ ...form, programTitle: e.target.value });
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                  />
                  {fieldErrors.programTitle && (
                    <p className="text-[11px] text-red-600 mt-1">
                      {fieldErrors.programTitle[0]}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {CERTIFICATE_TEMPLATES[form.type].col1Label} *
                    </label>
                    <input
                      type="text"
                      value={form.focusArea}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, focusArea: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Grade / Credits / Hours Badge
                    </label>
                    <input
                      type="text"
                      value={form.gradeOrHours}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, gradeOrHours: e.target.value });
                      }}
                      placeholder="e.g. 30 Hours | Grade A+"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {CERTIFICATE_TEMPLATES[form.type].col2Label} (comma-separated) *
                  </label>
                  <input
                    type="text"
                    value={form.keyAreas}
                    onChange={(e) => {
                      setIssuedPreview(null);
                      setForm({ ...form, keyAreas: e.target.value });
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, startDate: e.target.value });
                      }}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      End Date *
                    </label>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, endDate: e.target.value });
                      }}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                    {fieldErrors.endDate && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.endDate[0]}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Issue Date *
                    </label>
                    <input
                      type="date"
                      value={form.issueDate}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, issueDate: e.target.value });
                      }}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                    {fieldErrors.issueDate && (
                      <p className="text-[11px] text-red-600 mt-1">
                        {fieldErrors.issueDate[0]}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Recognition Statement *
                  </label>
                  <textarea
                    rows={3}
                    value={form.recognitionText}
                    onChange={(e) => {
                      setIssuedPreview(null);
                      setForm({ ...form, recognitionText: e.target.value });
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Signatory Name *
                    </label>
                    <input
                      type="text"
                      value={form.signatoryName}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, signatoryName: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Signatory Title *
                    </label>
                    <input
                      type="text"
                      value={form.signatoryTitle}
                      onChange={(e) => {
                        setIssuedPreview(null);
                        setForm({ ...form, signatoryTitle: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B4F30] hover:bg-[#083B23] text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    {submitting
                      ? "Validating & Signing..."
                      : "Issue & Save Credential"}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C59B27] hover:bg-[#b28b1f] text-slate-950 font-semibold text-sm transition cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Print / Save PDF
                  </button>
                </div>
              </form>
            </section>

            {/* Right Live Certificate Preview */}
            <section className="flex flex-col items-center print:block">
              <div className="no-print w-full flex items-center justify-between mb-3 px-1">
                <div className="text-xs font-medium text-slate-600">
                  Live A4 Portrait Preview • QR points to{" "}
                  <span className="font-mono text-[#0B4F30]">
                    {origin}/verify/{previewData.id}
                  </span>
                </div>
                {issuedPreview ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" /> Cryptographically
                    Signed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
                    Draft Preview (Issue to Register)
                  </span>
                )}
              </div>

              {/* Screen-scaled preview */}
              <div className="no-print overflow-x-auto pb-4 flex justify-center w-full">
                <CertificateCanvas
                  data={previewData}
                  verifyBaseUrl={origin}
                  scale={0.76}
                />
              </div>

              {/* Full-size Print Sheet */}
              <div className="hidden print:block print-only-sheet">
                <CertificateCanvas
                  data={previewData}
                  verifyBaseUrl={origin}
                  scale={1}
                />
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: BULK CSV ISSUANCE */}
        {activeTab === "bulk" && (
          <div className="no-print max-w-5xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl border border-emerald-900/10 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Bulk CSV Certificate Issuance
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Upload a CSV roster for Workshops, Internships, or VAC
                    batches. Every row is validated against company standards
                    before issuance.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-700 text-[#0B4F30] hover:bg-emerald-50 font-semibold text-sm transition cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Download Sample CSV
                </button>
              </div>

              <label className="mt-6 flex flex-col items-center justify-center border-2 border-dashed border-emerald-800/30 rounded-2xl p-8 bg-emerald-50/40 hover:bg-emerald-50/80 transition cursor-pointer">
                <Upload className="w-8 h-8 text-[#0B4F30] mb-2" />
                <span className="text-sm font-semibold text-slate-800">
                  Click to upload CSV file
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Required columns: type, recipientName, programTitle,
                  focusArea, keyAreas, startDate, endDate, issueDate
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>

              {bulkResult?.error && (
                <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
                  {bulkResult.error}
                </div>
              )}

              {bulkResult?.count && (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                  <div className="font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                    Successfully issued {bulkResult.count} certificates!
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {bulkResult.certificates?.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleLoadIntoStudio(c)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-mono font-semibold text-[#0B4F30] hover:bg-emerald-100 cursor-pointer"
                      >
                        {c.id} — {c.recipientName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {csvRows.length > 0 && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-slate-800">
                      Parsed {csvRows.length} row(s) •{" "}
                      <span className="text-emerald-700">
                        {csvRows.filter((r) => r.valid).length} valid
                      </span>{" "}
                      •{" "}
                      <span className="text-red-600">
                        {csvRows.filter((r) => !r.valid).length} invalid
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={
                        bulkSubmitting ||
                        csvRows.filter((r) => r.valid).length === 0
                      }
                      onClick={handleBulkIssue}
                      className="px-4 py-2 rounded-xl bg-[#0B4F30] hover:bg-[#083B23] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {bulkSubmitting
                        ? "Issuing Batch..."
                        : `Issue ${
                            csvRows.filter((r) => r.valid).length
                          } Valid Certificate(s)`}
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 uppercase">
                        <tr>
                          <th className="px-3 py-2.5">Row</th>
                          <th className="px-3 py-2.5">Type</th>
                          <th className="px-3 py-2.5">Recipient</th>
                          <th className="px-3 py-2.5">Program</th>
                          <th className="px-3 py-2.5">Dates</th>
                          <th className="px-3 py-2.5">Validation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {csvRows.map((row) => (
                          <tr key={row.rowNumber}>
                            <td className="px-3 py-2.5 font-mono">
                              #{row.rowNumber}
                            </td>
                            <td className="px-3 py-2.5 font-semibold">
                              {row.raw.type}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.raw.recipientName || "—"}
                            </td>
                            <td className="px-3 py-2.5 max-w-[220px] truncate">
                              {row.raw.programTitle}
                            </td>
                            <td className="px-3 py-2.5 font-mono">
                              {row.raw.startDate} → {row.raw.endDate}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.valid ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                                </span>
                              ) : (
                                <span className="text-red-600 font-medium">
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
          </div>
        )}

        {/* TAB 3: CREDENTIAL REGISTRY */}
        {activeTab === "registry" && (
          <div className="no-print space-y-6">
            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-emerald-900/10 p-5 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Issued Credentials
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-1">
                  {stats.total}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-emerald-900/10 p-5 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Active &amp; Verified
                </div>
                <div className="text-3xl font-bold text-[#0B4F30] mt-1">
                  {stats.active}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-emerald-900/10 p-5 shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wider text-red-600">
                  Revoked Credentials
                </div>
                <div className="text-3xl font-bold text-red-700 mt-1">
                  {stats.revoked}
                </div>
              </div>
            </div>

            {/* Filters & Table */}
            <div className="bg-white rounded-2xl border border-emerald-900/10 shadow-sm p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by Certificate ID, Recipient Name, or Program..."
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0B4F30]"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="ALL">All Categories</option>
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
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ISSUED">Issued (Valid)</option>
                  <option value="REVOKED">Revoked</option>
                </select>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Certificate ID</th>
                      <th className="px-4 py-3">Recipient</th>
                      <th className="px-4 py-3">Category &amp; Program</th>
                      <th className="px-4 py-3">Issue Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {loadingRegistry ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-slate-500"
                        >
                          Loading registry...
                        </td>
                      </tr>
                    ) : records.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-slate-500"
                        >
                          No certificates match your filters.
                        </td>
                      </tr>
                    ) : (
                      records.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono font-semibold text-[#0B4F30] text-xs whitespace-nowrap">
                            {rec.id}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">
                              {rec.recipientName}
                            </div>
                            {rec.recipientEmail && (
                              <div className="text-xs text-slate-500">
                                {rec.recipientEmail}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-[#0B4F30] mb-1">
                              {CERTIFICATE_TEMPLATES[rec.type].code}
                            </span>
                            <div className="text-xs font-medium text-slate-800 max-w-[260px] truncate">
                              {rec.programTitle}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                            {formatDisplayDate(rec.issueDate)}
                          </td>
                          <td className="px-4 py-3">
                            {rec.status === "ISSUED" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                                <ShieldCheck className="w-3.5 h-3.5" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                <XCircle className="w-3.5 h-3.5" /> Revoked
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => handleLoadIntoStudio(rec)}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                            >
                              Preview / Print
                            </button>
                            <Link
                              href={`/verify/${rec.id}`}
                              className="inline-block px-2.5 py-1 rounded-lg bg-[#0B4F30] text-white text-xs font-medium hover:bg-[#083B23]"
                            >
                              Verify
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleRevokeOrRestore(rec)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                rec.status === "ISSUED"
                                  ? "text-red-700 hover:bg-red-50 border border-red-200"
                                  : "text-emerald-700 hover:bg-emerald-50 border border-emerald-200"
                              }`}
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
          </div>
        )}
      </main>
    </div>
  );
}
