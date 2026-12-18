import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { verifyCertificateHash } from "@/lib/crypto";
import {
  getCertificateById,
  recordVerificationHit,
  restoreCertificate,
  revokeCertificate,
} from "@/lib/db";
import { CERTIFICATE_ID_REGEX, revokeSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const trimmed = decodeURIComponent(id).trim().toUpperCase();

    if (!CERTIFICATE_ID_REGEX.test(trimmed)) {
      return NextResponse.json(
        {
          valid: false,
          formatValid: false,
          error:
            "Invalid Certificate ID format. Expected TK-<TYPE>-<YYYY>-<SEQ> (e.g. TK-INT-2026-0001).",
        },
        { status: 400 }
      );
    }

    const certificate = await getCertificateById(trimmed);
    if (!certificate) {
      return NextResponse.json(
        {
          valid: false,
          formatValid: true,
          error: "Certificate ID not found in TechKnots Academy LLP registry.",
        },
        { status: 404 }
      );
    }

    const hashValid = verifyCertificateHash(
      {
        id: certificate.id,
        type: certificate.type,
        recipientName: certificate.recipientName,
        recipientEmail: certificate.recipientEmail,
        programTitle: certificate.programTitle,
        focusArea: certificate.focusArea,
        keyAreas: certificate.keyAreas,
        startDate: certificate.startDate,
        endDate: certificate.endDate,
        issueDate: certificate.issueDate,
        signatoryName: certificate.signatoryName,
      },
      certificate.credentialHash
    );

    const valid = certificate.status === "ISSUED" && hashValid;
    let verificationCount = certificate.verificationCount;
    let lastVerifiedAt = certificate.lastVerifiedAt;

    if (valid) {
      const hit = await recordVerificationHit(
        certificate.id,
        certificate.verificationCount
      );
      if (hit) {
        verificationCount = hit.verificationCount;
        lastVerifiedAt = hit.lastVerifiedAt;
      }
    }

    return NextResponse.json({
      valid,
      formatValid: true,
      hashValid,
      certificate: {
        ...certificate,
        verificationCount,
        lastVerifiedAt,
        recipientEmail: null,
      },
    });
  } catch (error) {
    console.error("GET /api/certificates/[id] failed:", error);
    return NextResponse.json(
      { error: "Verification lookup failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const trimmed = decodeURIComponent(id).trim().toUpperCase();
    const body = await request.json();

    if (body?.action === "restore") {
      const updated = await restoreCertificate(trimmed);
      if (!updated) {
        return NextResponse.json(
          { error: "Certificate not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ certificate: updated });
    }

    const parsed = revokeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reason" },
        { status: 400 }
      );
    }

    const updated = await revokeCertificate(trimmed, parsed.data.reason);
    if (!updated) {
      return NextResponse.json(
        { error: "Certificate not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ certificate: updated });
  } catch (error) {
    console.error("PATCH /api/certificates/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update certificate status" },
      { status: 500 }
    );
  }
}
