"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";

export default function VerifyLookupPage() {
  const [certId, setCertId] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = certId.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col">
      <header className="bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="font-semibold text-sm">
            TechKnots Academy LLP — Credential Verification
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-950"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Generator
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-lg border border-neutral-200 p-6 space-y-5">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900">
              Verify Certificate
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Enter a TechKnots Certificate ID to verify its authenticity and
              cryptographic signature.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="TK-INT-2026-0001"
                className="w-full pl-9 pr-3 py-2 rounded border border-neutral-300 font-mono text-sm uppercase focus:outline-none focus:border-neutral-900"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-sm cursor-pointer"
            >
              Verify
            </button>
          </form>

          <div className="pt-3 border-t border-neutral-100 space-y-2">
            <div className="text-[11px] text-neutral-500">Sample IDs:</div>
            <div className="flex flex-wrap gap-1.5">
              {["TK-INT-2026-0001", "TK-WS-2026-0001", "TK-VAC-2026-0001"].map(
                (sampleId) => (
                  <Link
                    key={sampleId}
                    href={`/verify/${sampleId}`}
                    className="px-2.5 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-mono text-xs"
                  >
                    {sampleId}
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
