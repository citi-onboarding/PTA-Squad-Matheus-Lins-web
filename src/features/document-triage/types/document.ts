import { z } from "zod";

// Mirrors the backend documents contracts on `main` after F19 and F20; backend
// PR #30 for the file (design D7).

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
  printedUnit?: string | null;
  /** The printed price in the ERP unit, converted by the API. */
  printedPriceInErpUnitCents?: number | null;
  /** The roll length the API used to convert a price per metre. */
  metresPerRoll?: number | null;
  erpPriceCents?: number | null;
  priceDifferenceCents?: number | null;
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
  printedTotalCents?: number | null;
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
  /** The order the proposal became; null again if its draft was removed. */
  orderId: number | null;
  orderConfirmedBy: DocumentPerson | null;
  /** Set once: a document becomes an order only once (PM, 2026-12-08). */
  orderConfirmedAt: string | null;
  typeReason: string | null;
  customer: DocumentCustomer | null;
  customerOptions: DocumentCustomerOption[];
  proposal: OrderProposal | null;
  contractProposal: ContractProposal | null;
  runs: AgentRun[];
  /** Backend F24's block of an OTHER document; its shape is F24's (design D12). */
  other?: unknown;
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

const timestamp = z.iso.datetime({ offset: true });
const calendarDate = z.iso.date();
const person = z.object({ id: z.number().int(), name: z.string() });
const source = z.object({ page: z.number(), text: z.string() });

const documentSummarySchema = z.object({
  id: z.number().int(),
  fileName: z.string(),
  sizeBytes: z.number().int(),
  status: z.enum(DOCUMENT_STATUSES),
  type: z.enum(DOCUMENT_TYPES).nullable(),
  customerCode: z.string().nullable(),
  uploadedAt: timestamp,
  uploadedBy: person,
});

const agentRunSchema = z.object({
  id: z.number().int(),
  model: z.string(),
  startedAt: timestamp,
  finishedAt: timestamp.nullable(),
  durationMs: z.number().int().nullable(),
  inputTokens: z.number().int(),
  outputTokens: z.number().int(),
  estimatedCostMicroUsd: z.number().int(),
  result: z.record(z.string(), z.unknown()).nullable(),
  error: z.string().nullable(),
  steps: z.array(
    z.object({
      position: z.number().int(),
      kind: z.enum(["READ", "TOOL_CALL", "TOOL_REFUSED", "CONCLUSION", "NOTE"]),
      tool: z.string().nullable(),
      inputSummary: z.string(),
      outputSummary: z.string(),
      at: timestamp,
    }),
  ),
});

const orderProposalSchema = z.object({
  customerCode: z.string().nullable(),
  items: z.array(
    z.object({
      productCode: z.string().nullable(),
      description: z.string(),
      quantity: z.number().int().nullable(),
      unit: z.string(),
      printedPriceCents: z.number().nullable(),
      printedUnit: z.string().nullable().optional(),
      printedPriceInErpUnitCents: z.number().int().nullable().optional(),
      metresPerRoll: z.number().int().positive().nullable().optional(),
      erpPriceCents: z.number().int().nullable().optional(),
      priceDifferenceCents: z.number().int().nullable().optional(),
      source,
      needsReview: z.boolean(),
      reviewReason: z.string().nullable(),
    }),
  ),
  alerts: z.array(
    z.object({
      kind: z.enum([
        "CUSTOMER_NOT_ACTIVE",
        "CREDIT_LIMIT_EXCEEDED",
        "OVERDUE_RECEIVABLES",
        "PRODUCT_INACTIVE",
        "PRICE_DIFFERS",
        "DUPLICATE_PRODUCT",
      ]),
      message: z.string(),
      productCode: z.string().nullable(),
    }),
  ),
  totalCents: z.number().int(),
  printedTotalCents: z.number().int().nullable().optional(),
});

const fieldReviewSchema = z.object({
  source: source.nullable(),
  needsReview: z.boolean(),
  reviewReason: z.string().nullable(),
});

const contractProposalSchema = z.object({
  number: z.string().nullable(),
  customerCode: z.string().nullable(),
  startDate: calendarDate.nullable(),
  endDate: calendarDate.nullable(),
  endDateComputed: z.boolean(),
  noticeDays: z.number().int().nullable(),
  autoRenewal: z.boolean().nullable(),
  paymentTermDays: z.array(z.number().int()).nullable(),
  minimumMonthlyVolumeCents: z.number().int().nullable(),
  hasAmendment: z.boolean(),
  fields: z.object(
    Object.fromEntries(
      CONTRACT_FIELDS.map((field) => [field, fieldReviewSchema]),
    ) as Record<ContractField, typeof fieldReviewSchema>,
  ),
});

export const documentListSchema: z.ZodType<{ items: DocumentSummary[] }> =
  z.object({ items: z.array(documentSummarySchema) });

export const documentDetailSchema: z.ZodType<DocumentDetail> =
  documentSummarySchema.extend({
    confirmedBy: person.nullable(),
    confirmedAt: timestamp.nullable(),
    orderId: z.number().int().nullable(),
    orderConfirmedBy: person.nullable(),
    orderConfirmedAt: timestamp.nullable(),
    typeReason: z.string().nullable(),
    customer: z
      .object({
        code: z.string(),
        legalName: z.string(),
        cnpj: z.string(),
        outsidePortfolio: z.boolean(),
        seller: z.object({ code: z.string(), name: z.string().nullable() }),
      })
      .nullable(),
    customerOptions: z
      .array(
        z.object({
          code: z.string(),
          legalName: z.string(),
          cnpj: z.string(),
          motivo: z.string(),
          outsidePortfolio: z.boolean(),
        }),
      )
      .max(5),
    proposal: orderProposalSchema.nullable(),
    contractProposal: contractProposalSchema.nullable(),
    runs: z.array(agentRunSchema),
    other: z.unknown().optional(),
  });

/** Normalize omitted comparison fields on GET. PATCH retains its response shape. */
export const documentReadSchema = documentDetailSchema.transform(
  (document) => ({
    ...document,
    proposal: document.proposal && {
      ...document.proposal,
      printedTotalCents: document.proposal.printedTotalCents ?? null,
      items: document.proposal.items.map((item) => ({
        ...item,
        printedUnit: item.printedUnit ?? null,
        printedPriceInErpUnitCents: item.printedPriceInErpUnitCents ?? null,
        metresPerRoll: item.metresPerRoll ?? null,
        erpPriceCents: item.erpPriceCents ?? null,
        priceDifferenceCents: item.priceDifferenceCents ?? null,
      })),
    },
  }),
);

export const documentCreatedSchema: z.ZodType<DocumentCreated> = z.object({
  id: z.number().int(),
  status: z.literal("RECEIVED"),
});

export const confirmedOrderSchema: z.ZodType<ConfirmedOrder> = z.object({
  completedExisting: z.boolean(),
  order: z.object({
    id: z.number().int(),
    status: z.string(),
    source: z.string(),
    customerCode: z.string(),
    totalCents: z.number().int(),
    items: z.array(
      z.object({
        productCode: z.string(),
        description: z.string(),
        unit: z.string(),
        quantity: z.number().int(),
        unitPriceCents: z.number().int(),
        subtotalCents: z.number().int(),
      }),
    ),
  }),
});

export const savedContractSchema: z.ZodType<SavedContract> = z.object({
  id: z.number().int(),
  number: z.string(),
  customerCode: z.string(),
  customerName: z.string(),
  startDate: calendarDate,
  endDate: calendarDate,
  noticeDays: z.number().int(),
  noticeDeadline: calendarDate,
  status: z.string(),
  autoRenewal: z.boolean(),
  paymentTermDays: z.array(z.number().int()),
  minimumMonthlyVolumeCents: z.number().int(),
  hasAmendment: z.boolean(),
  documentId: z.number().int().nullable(),
  createdBy: person,
  createdAt: timestamp,
});
