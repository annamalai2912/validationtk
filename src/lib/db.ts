import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { signCertificatePayload } from "./crypto";
import {
  CERTIFICATE_TEMPLATES,
  type CertificateRecord,
  type CertificateStatus,
  type CertificateType,
} from "./types";
import type { ValidatedCertificateInput } from "./validation";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "certificates.db");

let sqliteInstance: DatabaseSync | null = null;
let supabaseInstance: SupabaseClient | null = null;

export function getStorageBackend(): "supabase" | "sqlite" {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? "supabase" : "sqlite";
}

function getSupabase(): SupabaseClient {
  if (supabaseInstance) return supabaseInstance;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;

  supabaseInstance = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseInstance;
}

function getSqlite(): DatabaseSync {
  if (sqliteInstance) return sqliteInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT,
      program_title TEXT NOT NULL,
      focus_area TEXT NOT NULL,
      key_areas TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      recognition_text TEXT NOT NULL,
      signatory_name TEXT NOT NULL,
      signatory_title TEXT NOT NULL,
      grade_or_hours TEXT,
      status TEXT NOT NULL DEFAULT 'ISSUED',
      revoked_reason TEXT,
      revoked_at TEXT,
      credential_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_certificates_type ON certificates(type);
    CREATE INDEX IF NOT EXISTS idx_certificates_status ON certificates(status);
    CREATE INDEX IF NOT EXISTS idx_certificates_recipient ON certificates(recipient_name);
  `);

  // Safe migration for existing SQLite databases
  const cols = db
    .prepare(`PRAGMA table_info(certificates)`)
    .all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has("verification_count")) {
    db.exec(
      `ALTER TABLE certificates ADD COLUMN verification_count INTEGER NOT NULL DEFAULT 0;`
    );
  }
  if (!colNames.has("last_verified_at")) {
    db.exec(`ALTER TABLE certificates ADD COLUMN last_verified_at TEXT;`);
  }

  sqliteInstance = db;
  seedInitialSqliteData(db);
  return db;
}

function rowToRecord(row: Record<string, unknown>): CertificateRecord {
  return {
    id: String(row.id),
    type: String(row.type) as CertificateType,
    recipientName: String(row.recipient_name),
    recipientEmail: row.recipient_email ? String(row.recipient_email) : null,
    programTitle: String(row.program_title),
    focusArea: String(row.focus_area),
    keyAreas: String(row.key_areas),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    issueDate: String(row.issue_date),
    recognitionText: String(row.recognition_text),
    signatoryName: String(row.signatory_name),
    signatoryTitle: String(row.signatory_title),
    gradeOrHours: row.grade_or_hours ? String(row.grade_or_hours) : null,
    status: String(row.status) as CertificateStatus,
    revokedReason: row.revoked_reason ? String(row.revoked_reason) : null,
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
    credentialHash: String(row.credential_hash),
    verificationCount:
      typeof row.verification_count === "number"
        ? row.verification_count
        : Number(row.verification_count || 0),
    lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
    createdAt: String(row.created_at),
  };
}

function buildInsertRow(
  id: string,
  input: ValidatedCertificateInput
): Record<string, unknown> {
  const recipientEmail = input.recipientEmail?.trim() || null;
  const gradeOrHours = input.gradeOrHours?.trim() || null;
  const createdAt = new Date().toISOString();

  const credentialHash = signCertificatePayload({
    id,
    type: input.type,
    recipientName: input.recipientName,
    recipientEmail,
    programTitle: input.programTitle,
    focusArea: input.focusArea,
    keyAreas: input.keyAreas,
    startDate: input.startDate,
    endDate: input.endDate,
    issueDate: input.issueDate,
    signatoryName: input.signatoryName,
  });

  return {
    id,
    type: input.type,
    recipient_name: input.recipientName.trim(),
    recipient_email: recipientEmail,
    program_title: input.programTitle.trim(),
    focus_area: input.focusArea.trim(),
    key_areas: input.keyAreas.trim(),
    start_date: input.startDate,
    end_date: input.endDate,
    issue_date: input.issueDate,
    recognition_text: input.recognitionText.trim(),
    signatory_name: input.signatoryName.trim(),
    signatory_title: input.signatoryTitle.trim(),
    grade_or_hours: gradeOrHours,
    status: "ISSUED",
    credential_hash: credentialHash,
    created_at: createdAt,
  };
}

function formatSeqId(prefix: string, lastId?: string | null): string {
  let nextSeq = 1;
  if (lastId) {
    const tail = lastId.slice(prefix.length);
    const parsed = Number.parseInt(tail, 10);
    if (!Number.isNaN(parsed)) nextSeq = parsed + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}

function seedInitialSqliteData(db: DatabaseSync) {
  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM certificates`)
    .get() as { total: number };
  if (countRow.total > 0) return;

  const samples: Array<{ id: string; data: ValidatedCertificateInput }> = [
    {
      id: "TK-INT-2026-0001",
      data: {
        type: "INTERNSHIP",
        recipientName: "Alfredo Torres",
        recipientEmail: "alfredo.torres@example.com",
        programTitle: "Generative AI Engineering Internship",
        focusArea: "GENERATIVE AI APPLICATIONS",
        keyAreas: "LLM Integration, Prompt Engineering, AI App Development",
        startDate: "2026-08-01",
        endDate: "2026-09-30",
        issueDate: "2026-09-30",
        recognitionText:
          "This certificate recognizes the intern's practical contribution, technical proficiency, and professionalism in building real-world Generative AI solutions.",
        signatoryName: "NIXON E",
        signatoryTitle: "Founder & Director, TechKnots Academy LLP",
        gradeOrHours: "Distinction",
      },
    },
    {
      id: "TK-WS-2026-0001",
      data: {
        type: "WORKSHOP",
        recipientName: "Priya Nair",
        recipientEmail: "priya.nair@example.com",
        programTitle: "Hands-On Agentic AI & Modern Web Workshop",
        focusArea: "FULL-STACK WEB & AI",
        keyAreas: "Next.js Architecture, API Design, AI Workflows",
        startDate: "2026-10-12",
        endDate: "2026-10-14",
        issueDate: "2026-10-14",
        recognitionText:
          "This certificate acknowledges active hands-on participation, problem-solving ability, and successful completion of all workshop lab exercises.",
        signatoryName: "NIXON E",
        signatoryTitle: "Founder & Director, TechKnots Academy LLP",
        gradeOrHours: "18 Hours",
      },
    },
    {
      id: "TK-VAC-2026-0001",
      data: {
        type: "VAC",
        recipientName: "Karthik Subramanian",
        recipientEmail: "karthik.s@example.com",
        programTitle: "Cloud-Native Engineering & Automation (30 Hours)",
        focusArea: "CLOUD & DEVOPS",
        keyAreas: "2 Academic Credits, 30 Contact Hours, Grade A+",
        startDate: "2026-07-01",
        endDate: "2026-07-30",
        issueDate: "2026-08-05",
        recognitionText:
          "This certificate is awarded upon fulfilling all attendance, practical assessment, and capstone evaluation standards prescribed by TechKnots Academy LLP.",
        signatoryName: "NIXON E",
        signatoryTitle: "Founder & Director, TechKnots Academy LLP",
        gradeOrHours: "2 Credits | Grade A+",
      },
    },
  ];

  for (const sample of samples) {
    insertSqliteRow(db, sample.data, sample.id);
  }
}

function insertSqliteRow(
  db: DatabaseSync,
  input: ValidatedCertificateInput,
  explicitId?: string
): CertificateRecord {
  const duplicate = db
    .prepare(
      `SELECT id FROM certificates
       WHERE LOWER(recipient_name) = LOWER(?)
         AND type = ?
         AND LOWER(program_title) = LOWER(?)
         AND start_date = ?
         AND end_date = ?
         AND status = 'ISSUED'
       LIMIT 1`
    )
    .get(
      input.recipientName.trim(),
      input.type,
      input.programTitle.trim(),
      input.startDate,
      input.endDate
    ) as { id?: string } | undefined;

  if (duplicate?.id) {
    throw new Error(
      `Duplicate active certificate already exists (${duplicate.id}) for ${input.recipientName} in "${input.programTitle}".`
    );
  }

  const code = CERTIFICATE_TEMPLATES[input.type].code;
  const year = input.issueDate.slice(0, 4) || String(new Date().getFullYear());
  const prefix = `TK-${code}-${year}-`;
  const lastRow = db
    .prepare(`SELECT id FROM certificates WHERE id LIKE ? ORDER BY id DESC LIMIT 1`)
    .get(`${prefix}%`) as { id?: string } | undefined;

  const id = explicitId || formatSeqId(prefix, lastRow?.id);
  const row = buildInsertRow(id, input);

  db.prepare(
    `INSERT INTO certificates (
      id, type, recipient_name, recipient_email, program_title,
      focus_area, key_areas, start_date, end_date, issue_date,
      recognition_text, signatory_name, signatory_title, grade_or_hours,
      status, credential_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ISSUED', ?, ?)`
  ).run(
    row.id,
    row.type,
    row.recipient_name,
    row.recipient_email,
    row.program_title,
    row.focus_area,
    row.key_areas,
    row.start_date,
    row.end_date,
    row.issue_date,
    row.recognition_text,
    row.signatory_name,
    row.signatory_title,
    row.grade_or_hours,
    row.credential_hash,
    row.created_at
  );

  const created = db
    .prepare(`SELECT * FROM certificates WHERE id = ?`)
    .get(id) as Record<string, unknown>;
  return rowToRecord(created);
}

async function insertSupabaseRow(
  input: ValidatedCertificateInput
): Promise<CertificateRecord> {
  const supabase = getSupabase();

  const { data: dup, error: dupErr } = await supabase
    .from("certificates")
    .select("id")
    .ilike("recipient_name", input.recipientName.trim())
    .eq("type", input.type)
    .ilike("program_title", input.programTitle.trim())
    .eq("start_date", input.startDate)
    .eq("end_date", input.endDate)
    .eq("status", "ISSUED")
    .limit(1);

  if (dupErr) throw new Error(dupErr.message);
  if (dup && dup.length > 0) {
    throw new Error(
      `Duplicate active certificate already exists (${dup[0].id}) for ${input.recipientName} in "${input.programTitle}".`
    );
  }

  const code = CERTIFICATE_TEMPLATES[input.type].code;
  const year = input.issueDate.slice(0, 4) || String(new Date().getFullYear());
  const prefix = `TK-${code}-${year}-`;

  const { data: lastRows, error: lastErr } = await supabase
    .from("certificates")
    .select("id")
    .like("id", `${prefix}%`)
    .order("id", { ascending: false })
    .limit(1);

  if (lastErr) throw new Error(lastErr.message);

  const id = formatSeqId(prefix, lastRows?.[0]?.id);
  const row = buildInsertRow(id, input);

  const { data: inserted, error: insertErr } = await supabase
    .from("certificates")
    .insert(row)
    .select()
    .single();

  if (insertErr) throw new Error(insertErr.message);
  return rowToRecord(inserted as Record<string, unknown>);
}

export async function issueCertificate(
  input: ValidatedCertificateInput
): Promise<CertificateRecord> {
  if (getStorageBackend() === "supabase") {
    return insertSupabaseRow(input);
  }
  const db = getSqlite();
  return insertSqliteRow(db, input);
}

export async function bulkIssueCertificates(
  inputs: ValidatedCertificateInput[]
): Promise<CertificateRecord[]> {
  if (getStorageBackend() === "supabase") {
    const created: CertificateRecord[] = [];
    for (const input of inputs) {
      created.push(await insertSupabaseRow(input));
    }
    return created;
  }

  const db = getSqlite();
  const created: CertificateRecord[] = [];
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const input of inputs) {
      created.push(insertSqliteRow(db, input));
    }
    db.exec("COMMIT");
    return created;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export async function getCertificateById(
  id: string
): Promise<CertificateRecord | null> {
  const trimmed = id.trim().toUpperCase();
  if (getStorageBackend() === "supabase") {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("certificates")
      .select("*")
      .ilike("id", trimmed)
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToRecord(data as Record<string, unknown>) : null;
  }

  const db = getSqlite();
  const row = db
    .prepare(`SELECT * FROM certificates WHERE UPPER(id) = UPPER(?)`)
    .get(trimmed) as Record<string, unknown> | undefined;
  return row ? rowToRecord(row) : null;
}

export async function listCertificates(filters?: {
  search?: string;
  type?: string;
  status?: string;
}): Promise<CertificateRecord[]> {
  if (getStorageBackend() === "supabase") {
    const supabase = getSupabase();
    let query = supabase
      .from("certificates")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });

    if (filters?.type && filters.type !== "ALL") {
      query = query.eq("type", filters.type);
    }
    if (filters?.status && filters.status !== "ALL") {
      query = query.eq("status", filters.status);
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim();
      query = query.or(
        `id.ilike.%${q}%,recipient_name.ilike.%${q}%,program_title.ilike.%${q}%,focus_area.ilike.%${q}%`
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map((r) => rowToRecord(r as Record<string, unknown>));
  }

  const db = getSqlite();
  const clauses: string[] = [];
  const params: string[] = [];

  if (filters?.type && filters.type !== "ALL") {
    clauses.push("type = ?");
    params.push(filters.type);
  }
  if (filters?.status && filters.status !== "ALL") {
    clauses.push("status = ?");
    params.push(filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    clauses.push(
      "(id LIKE ? OR recipient_name LIKE ? OR program_title LIKE ? OR focus_area LIKE ?)"
    );
    params.push(q, q, q, q);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(
      `SELECT * FROM certificates ${where} ORDER BY created_at DESC, id DESC`
    )
    .all(...params) as Record<string, unknown>[];

  return rows.map(rowToRecord);
}

export async function revokeCertificate(
  id: string,
  reason: string
): Promise<CertificateRecord | null> {
  const existing = await getCertificateById(id);
  if (!existing) return null;

  const now = new Date().toISOString();

  if (getStorageBackend() === "supabase") {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("certificates")
      .update({
        status: "REVOKED",
        revoked_reason: reason.trim(),
        revoked_at: now,
      })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return rowToRecord(data as Record<string, unknown>);
  }

  const db = getSqlite();
  db.prepare(
    `UPDATE certificates SET status = 'REVOKED', revoked_reason = ?, revoked_at = ? WHERE id = ?`
  ).run(reason.trim(), now, existing.id);

  return getCertificateById(existing.id);
}

export async function restoreCertificate(
  id: string
): Promise<CertificateRecord | null> {
  const existing = await getCertificateById(id);
  if (!existing) return null;

  if (getStorageBackend() === "supabase") {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("certificates")
      .update({
        status: "ISSUED",
        revoked_reason: null,
        revoked_at: null,
      })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return rowToRecord(data as Record<string, unknown>);
  }

  const db = getSqlite();
  db.prepare(
    `UPDATE certificates SET status = 'ISSUED', revoked_reason = NULL, revoked_at = NULL WHERE id = ?`
  ).run(existing.id);

  return getCertificateById(existing.id);
}

export async function getRegistryStats() {
  if (getStorageBackend() === "supabase") {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("certificates")
      .select("status");
    if (error) throw new Error(error.message);

    const rows = data || [];
    const total = rows.length;
    const active = rows.filter((r) => r.status === "ISSUED").length;
    const revoked = rows.filter((r) => r.status === "REVOKED").length;
    return { total, active, revoked, storage: "supabase" as const };
  }

  const db = getSqlite();
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'ISSUED' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'REVOKED' THEN 1 ELSE 0 END) as revoked
       FROM certificates`
    )
    .get() as { total: number; active: number; revoked: number };

  return {
    total: totals.total ?? 0,
    active: totals.active ?? 0,
    revoked: totals.revoked ?? 0,
    storage: "sqlite" as const,
  };
}

export async function recordVerificationHit(
  id: string,
  currentCount: number
): Promise<{ verificationCount: number; lastVerifiedAt: string } | null> {
  const now = new Date().toISOString();
  const nextCount = (currentCount || 0) + 1;

  try {
    if (getStorageBackend() === "supabase") {
      const supabase = getSupabase();
      const { error } = await supabase
        .from("certificates")
        .update({
          verification_count: nextCount,
          last_verified_at: now,
        })
        .eq("id", id);
      if (error) return null;
      return { verificationCount: nextCount, lastVerifiedAt: now };
    }

    const db = getSqlite();
    db.prepare(
      `UPDATE certificates SET verification_count = ?, last_verified_at = ? WHERE id = ?`
    ).run(nextCount, now, id);
    return { verificationCount: nextCount, lastVerifiedAt: now };
  } catch {
    return null;
  }
}
