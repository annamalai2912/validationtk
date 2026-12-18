import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getRegistryStats, issueCertificate, listCertificates } from "@/lib/db";
import { certificateInputSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const type = searchParams.get("type") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const certificates = await listCertificates({ search, type, status });
    const stats = await getRegistryStats();

    return NextResponse.json({ certificates, stats });
  } catch (error) {
    console.error("GET /api/certificates failed:", error);
    return NextResponse.json(
      { error: "Failed to load certificates" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = certificateInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const certificate = await issueCertificate(parsed.data);
    return NextResponse.json({ certificate }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to issue certificate";
    const status = message.includes("Duplicate") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
