import { z } from "zod";

// Mirrors the backend documents contracts: `main` for the list, upload,
// detail, and customer choice; `feat/f20-contract-from-pdf` (with F19) for
// `proposal`, `contractProposal`, and `order-draft`; backend PR #30 for the
// file (design D7).

export const DOCUMENT_STATUSES = [
  "RECEIVED",
  "PROCESSING",
  "DONE",
  "UNREADABLE",
  "FAILED",
] as const;
export const DOCUMENT_TYPES = ["ORDER", "CONTRACT", "OTHER"] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export type DocumentPerson = { id: number; name: string };

export type DocumentSummary = {
  id: number;
  fileName: string;
  sizeBytes: number;
  status: DocumentStatus;
  type: DocumentType | null;
  customerCode: string | null;
  uploadedAt: string;
  uploadedBy: DocumentPerson;
};

export type AgentStepKind =
  "READ" | "TOOL_CALL" | "TOOL_REFUSED" | "CONCLUSION" | "NOTE";

export type AgentStep = {
  position: number;
  kind: AgentStepKind;
  tool: string | null;
  inputSummary: string;
  outputSummary: string;
  at: string;
};

export type AgentRun = {
  id: number;
  model: string;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  inputTokens: number;
  outputTokens: number;
  estimatedCostMicroUsd: number;
  result: Record<string, unknown> | null;
  error: string | null;
  steps: AgentStep[];
};

export type DocumentCustomer = {
  code: string;
  legalName: string;
  cnpj: string;
  outsidePortfolio: boolean;
  seller: { code: string; name: string | null };
};

export type DocumentCustomerOption = {
  code: string;
  legalName: string;
  cnpj: string;
  motivo: string;
  outsidePortfolio: boolean;
};

export type ProposalSource = { page: number; text: string };

export type ProposalItem = {
  productCode: string | null;
  description: string;
  quantity: number | null;
  unit: string;
  printedPriceCents: number | null;
  source: ProposalSource;
  needsReview: boolean;
  reviewReason: string | null;
};

export type ProposalAlertKind =
  | "CUSTOMER_NOT_ACTIVE"
  | "CREDIT_LIMIT_EXCEEDED"
  | "OVERDUE_RECEIVABLES"
  | "PRODUCT_INACTIVE"
  | "PRICE_DIFFERS"
  | "DUPLICATE_PRODUCT";

export type OrderProposal = {
  customerCode: string | null;
  items: ProposalItem[];
  alerts: {
    kind: ProposalAlertKind;
    message: string;
    productCode: string | null;
  }[];
  totalCents: number;
};

export type FieldReview = {
  source: ProposalSource | null;
  needsReview: boolean;
  reviewReason: string | null;
};

export const CONTRACT_FIELDS = [
  "number",
  "customerCode",
  "startDate",
  "endDate",
  "noticeDays",
  "autoRenewal",
  "paymentTermDays",
  "minimumMonthlyVolumeCents",
] as const;
export type ContractField = (typeof CONTRACT_FIELDS)[number];

export type ContractProposal = {
  number: string | null;
  customerCode: string | null;
  startDate: string | null;
  endDate: string | null;
  endDateComputed: boolean;
  noticeDays: number | null;
  autoRenewal: boolean | null;
  paymentTermDays: number[] | null;
  minimumMonthlyVolumeCents: number | null;
  hasAmendment: boolean;
  fields: Record<ContractField, FieldReview>;
};

export type DocumentDetail = DocumentSummary & {
  confirmedBy: DocumentPerson | null;
  confirmedAt: string | null;
  typeReason: string | null;
  customer: DocumentCustomer | null;
  customerOptions: DocumentCustomerOption[];
  /** Absent on backend `main`, which has no F19 yet (design D7). */
  proposal?: OrderProposal | null | undefined;
  /** Absent on backend `main`, which has no F20 yet (design D7). */
  contractProposal?: ContractProposal | null | undefined;
  runs: AgentRun[];
};

export type DocumentCreated = { id: number; status: "RECEIVED" };

/** `POST /documents/:id/order-draft` body: the proposal as corrected. */
export type OrderConfirmation = {
  items: { productCode: string | null; quantity: number | null }[];
};

export type ConfirmedOrder = {
  completedExisting: boolean;
  order: {
    id: number;
    status: string;
    source: string;
    customerCode: string;
    totalCents: number;
    items: {
      productCode: string;
      description: string;
      unit: string;
      quantity: number;
      unitPriceCents: number;
      subtotalCents: number;
    }[];
  };
};

/** `POST /contracts` body (backend `f21-contracts`). */
export type ContractBody = {
  number: string;
  customerCode: string;
  startDate: string;
  endDate: string;
  noticeDays: number;
  autoRenewal: boolean;
  paymentTermDays: number[];
  minimumMonthlyVolumeCents: number;
  hasAmendment: boolean;
  documentId: number;
};

export type SavedContract = {
  id: number;
  number: string;
  customerCode: string;
  customerName: string;
  startDate: string;
  endDate: string;
  noticeDays: number;
  noticeDeadline: string;
  status: string;
  autoRenewal: boolean;
  paymentTermDays: number[];
  minimumMonthlyVolumeCents: number;
  hasAmendment: boolean;
  documentId: number | null;
  createdBy: DocumentPerson;
  createdAt: string;
};

// Red stubs: every schema refuses until Green writes it (task 3.2).
const notImplemented = <T>() => z.never() as unknown as z.ZodType<T>;

export const documentListSchema = notImplemented<{
  items: DocumentSummary[];
}>();
export const documentDetailSchema = notImplemented<DocumentDetail>();
export const documentCreatedSchema = notImplemented<DocumentCreated>();
export const confirmedOrderSchema = notImplemented<ConfirmedOrder>();
export const savedContractSchema = notImplemented<SavedContract>();
