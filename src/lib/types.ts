export type CertificateType =
  | "INTERNSHIP"
  | "WORKSHOP"
  | "VAC"
  | "TRAINING"
  | "ACHIEVEMENT";

export type CertificateStatus = "ISSUED" | "REVOKED";

export interface CertificateTemplateConfig {
  type: CertificateType;
  code: string;
  label: string;
  headingLine1: string;
  headingLine2: string;
  actionVerb: string;
  col1Label: string;
  col2Label: string;
  col3Label: string;
  defaultFocus: string;
  defaultProgram: string;
  defaultKeyAreas: string;
  defaultRecognition: string;
}

export const CERTIFICATE_TEMPLATES: Record<
  CertificateType,
  CertificateTemplateConfig
> = {
  INTERNSHIP: {
    type: "INTERNSHIP",
    code: "INT",
    label: "Internship Completion",
    headingLine1: "CERTIFICATE OF INTERNSHIP",
    headingLine2: "COMPLETION",
    actionVerb: "has successfully completed the",
    col1Label: "INTERNSHIP FOCUS",
    col2Label: "KEY AREAS",
    col3Label: "ISSUE DATE",
    defaultFocus: "GENERATIVE AI APPLICATIONS",
    defaultProgram: "Generative AI Engineering Internship",
    defaultKeyAreas:
      "LLM Integration, Prompt Engineering, AI App Development",
    defaultRecognition:
      "This certificate recognizes the intern's practical contribution, technical proficiency, and professionalism in building real-world Generative AI solutions.",
  },
  WORKSHOP: {
    type: "WORKSHOP",
    code: "WS",
    label: "Workshop Participation",
    headingLine1: "CERTIFICATE OF WORKSHOP",
    headingLine2: "COMPLETION",
    actionVerb: "has actively participated in and completed the",
    col1Label: "WORKSHOP TRACK",
    col2Label: "SKILLS COVERED",
    col3Label: "ISSUE DATE",
    defaultFocus: "FULL-STACK WEB & AI",
    defaultProgram: "Hands-On Agentic AI & Modern Web Workshop",
    defaultKeyAreas:
      "Next.js Architecture, API Design, AI Workflows",
    defaultRecognition:
      "This certificate acknowledges active hands-on participation, problem-solving ability, and successful completion of all workshop lab exercises.",
  },
  VAC: {
    type: "VAC",
    code: "VAC",
    label: "Value Added Course (VAC)",
    headingLine1: "VALUE ADDED COURSE",
    headingLine2: "CERTIFICATE",
    actionVerb: "has successfully completed the Value Added Course on",
    col1Label: "COURSE MODULE",
    col2Label: "CREDITS & HOURS",
    col3Label: "ISSUE DATE",
    defaultFocus: "CLOUD & DEVOPS",
    defaultProgram: "Cloud-Native Engineering & Automation (30 Hours)",
    defaultKeyAreas:
      "2 Academic Credits, 30 Contact Hours, Grade A+",
    defaultRecognition:
      "This certificate is awarded upon fulfilling all attendance, practical assessment, and capstone evaluation standards prescribed by TechKnots Academy LLP.",
  },
  TRAINING: {
    type: "TRAINING",
    code: "TRN",
    label: "Corporate / Technical Training",
    headingLine1: "CERTIFICATE OF TECHNICAL",
    headingLine2: "TRAINING",
    actionVerb: "has successfully completed the intensive training program in",
    col1Label: "TRAINING DOMAIN",
    col2Label: "COMPETENCIES",
    col3Label: "ISSUE DATE",
    defaultFocus: "ENTERPRISE SOFTWARE",
    defaultProgram: "Production Backend & Security Engineering",
    defaultKeyAreas:
      "System Design, TypeScript, Automated Testing",
    defaultRecognition:
      "This certificate validates the participant's technical mastery and readiness to apply industry-standard engineering practices.",
  },
  ACHIEVEMENT: {
    type: "ACHIEVEMENT",
    code: "ACH",
    label: "Merit / Excellence Award",
    headingLine1: "CERTIFICATE OF MERIT &",
    headingLine2: "ACHIEVEMENT",
    actionVerb: "is hereby recognized for outstanding performance in",
    col1Label: "AWARD CATEGORY",
    col2Label: "DISTINCTION",
    col3Label: "ISSUE DATE",
    defaultFocus: "INNOVATION & LEADERSHIP",
    defaultProgram: "TechKnots Annual Capstone & Hackathon",
    defaultKeyAreas:
      "Top Performer, Best Architecture, Live Demo",
    defaultRecognition:
      "Awarded in recognition of exceptional creativity, technical execution, and dedication demonstrated throughout the program.",
  },
};

export interface CertificateRecord {
  id: string; // e.g. TK-INT-2026-0001
  type: CertificateType;
  recipientName: string;
  recipientEmail: string | null;
  programTitle: string;
  focusArea: string;
  keyAreas: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  issueDate: string; // YYYY-MM-DD
  recognitionText: string;
  signatoryName: string;
  signatoryTitle: string;
  gradeOrHours: string | null;
  status: CertificateStatus;
  revokedReason: string | null;
  revokedAt: string | null;
  credentialHash: string;
  verificationCount: number;
  lastVerifiedAt: string | null;
  createdAt: string;
}

export interface CertificateDraftInput {
  type: CertificateType;
  recipientName: string;
  recipientEmail?: string;
  programTitle: string;
  focusArea: string;
  keyAreas: string;
  startDate: string;
  endDate: string;
  issueDate: string;
  recognitionText: string;
  signatoryName: string;
  signatoryTitle: string;
  gradeOrHours?: string;
}
