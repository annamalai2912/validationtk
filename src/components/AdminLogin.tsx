"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export function AdminLogin() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid passcode.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col">
      <header className="bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <span className="font-semibold text-sm">
            TechKnots Credential &amp; QR Tool
          </span>
          <Link
            href="/verify"
            className="text-xs font-medium text-neutral-700 hover:text-neutral-950 border border-neutral-300 px-3 py-1.5 rounded-md"
          >
            Public Verify Portal
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-neutral-700" />
            <h1 className="text-base font-semibold text-neutral-900">
              Admin Access Only
            </h1>
          </div>
          <p className="text-xs text-neutral-500">
            Enter your admin passcode to issue Certificate IDs, generate QR
            codes, or manage the registry.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="p-2.5 rounded border border-red-300 bg-red-50 text-red-800 text-xs">
                {error}
              </div>
            )}
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Admin passcode"
              autoFocus
              className="w-full px-3 py-2 text-sm rounded border border-neutral-300 focus:outline-none focus:border-neutral-900"
            />
            <button
              type="submit"
              disabled={loading || !passcode}
              className="w-full py-2 rounded bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Signing in..." : "Unlock Generator"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
