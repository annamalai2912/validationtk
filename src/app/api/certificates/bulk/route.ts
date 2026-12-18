import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { bulkIssueCertificates } from "@/lib/db";
import {
  certificateInputSchema,
  type ValidatedCertificateInput,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const rows = Array.isArray(body?.rows) ? body.rows : null;

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { error: "Please provide at least one certificate row." },
        { status: 400 }
      );
    }

    if (rows.length > 500) {
      return NextResponse.json(
        { error: "Maximum 500 certificates per batch." },
        { status: 400 }
      );
    }

    const validated: ValidatedCertificateInput[] = [];
    const rowErrors: Array<{ rowIndex: number; errors: string[] }> = [];

    rows.forEach((row: unknown, idx: number) => {
      const parsed = certificateInputSchema.safeParse(row);
      if (!parsed.success) {
        rowErrors.push({
          rowIndex: idx + 1,
          errors: parsed.error.issues.map(
            (i) => `${i.path.join(".") || "row"}: ${i.message}`
          ),
        });
      } else {
        validated.push(parsed.data);
      }
    });

    if (rowErrors.length > 0) {
      return NextResponse.json(
        {
          error: `${rowErrors.length} row(s) failed company standard validation.`,
          rowErrors,
        },
        { status: 400 }
      );
    }

    const certificates = await bulkIssueCertificates(validated);
    return NextResponse.json(
      { certificates, count: certificates.length },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Bulk issuance failed";
    const status = message.includes("Duplicate") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
