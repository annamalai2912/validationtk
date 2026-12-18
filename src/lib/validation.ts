import { z } from "zod";

export const CERTIFICATE_ID_REGEX = /^TK-(INT|WS|VAC|TRN|ACH)-\d{4}-\d{4,6}$/;

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const certificateInputSchema = z
  .object({
    type: z.enum(["INTERNSHIP", "WORKSHOP", "VAC", "TRAINING", "ACHIEVEMENT"]),
    recipientName: z
      .string()
      .trim()
      .min(2, "Recipient name must be at least 2 characters")
      .max(100, "Recipient name must be under 100 characters"),
    recipientEmail: z
      .string()
      .trim()
      .email("Invalid email address")
      .optional()
      .or(z.literal("")),
    programTitle: z
      .string()
      .trim()
      .min(3, "Program / course title must be at least 3 characters")
      .max(160, "Program title must be under 160 characters"),
    focusArea: z
      .string()
      .trim()
      .min(2, "Focus / track is required")
      .max(80, "Focus / track must be under 80 characters"),
    keyAreas: z
      .string()
      .trim()
      .min(2, "Key areas / skills are required")
      .max(200, "Key areas must be under 200 characters"),
    startDate: z
      .string()
      .regex(isoDateRegex, "Start date must be YYYY-MM-DD"),
    endDate: z
      .string()
      .regex(isoDateRegex, "End date must be YYYY-MM-DD"),
    issueDate: z
      .string()
      .regex(isoDateRegex, "Issue date must be YYYY-MM-DD"),
    recognitionText: z
      .string()
      .trim()
      .min(10, "Recognition statement must be at least 10 characters")
      .max(400, "Recognition statement must be under 400 characters"),
    signatoryName: z
      .string()
      .trim()
      .min(2, "Signatory name is required")
      .max(80, "Signatory name must be under 80 characters"),
    signatoryTitle: z
      .string()
      .trim()
      .min(2, "Signatory title is required")
      .max(100, "Signatory title must be under 100 characters"),
    gradeOrHours: z
      .string()
      .trim()
      .max(60, "Grade/hours must be under 60 characters")
      .optional()
      .or(z.literal("")),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date cannot be earlier than start date",
    path: ["endDate"],
  })
  .refine((data) => data.issueDate >= data.startDate, {
    message: "Issue date cannot be earlier than start date",
    path: ["issueDate"],
  });

export type ValidatedCertificateInput = z.infer<typeof certificateInputSchema>;

export const revokeSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a clear revocation reason (min 5 chars)")
    .max(250, "Reason must be under 250 characters"),
});

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !isoDateRegex.test(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split("-").map(Number);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const m = months[(month - 1) % 12] ?? "";
  return `${String(day).padStart(2, "0")} ${m} ${year}`;
}
