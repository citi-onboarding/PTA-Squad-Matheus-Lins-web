import type { CustomerRecord, CustomerViewer } from "./customer-record";

const active: CustomerRecord = {
  name: "Instaladora Garanhuns Ltda",
  code: "C0016",
  taxId: "46.042.350/0001-11",
  segment: "Instaladora",
  location: "Natal/RN",
  seller: "Patrícia Lins",
  status: "Ativo",
  erpStatus: "Ativo",
  syncedAt: "19/11/2026 14:02",
  credit: {
    availableCents: 4147962,
    limitCents: 5200000,
    outstandingCents: 1052038,
    overdueCents: 0,
    utilization: 20.23,
  },
  risk: {
    band: "Risco alto",
    reason:
      "Comprou 62% menos nos últimos 3 meses do que nos 3 meses anteriores.",
    lastPurchase: "02/09/2026",
    calculatedAt: "16/11/2026",
  },
  overdue: [],
  orders: [
    { number: "#1033", date: "13/11/2026", status: "Recusado", cents: 359400 },
  ],
};

const examples = new Map<string, CustomerRecord | null>([
  [
    "bloqueado",
    {
      ...active,
      status: "Bloqueado",
      erpStatus: "Bloqueado",
      orderRestriction: "Novo pedido indisponível. O cliente está bloqueado.",
    },
  ],
  [
    "inativo",
    {
      ...active,
      status: "Inativo",
      erpStatus: "Inativo",
      orderRestriction: "Novo pedido indisponível. O cliente está inativo.",
    },
  ],
  ["sem-acesso", null],
  [
    "sem-valor",
    {
      ...active,
      credit: { ...active.credit, availableCents: null, utilization: null },
    },
  ],
  ["erp-indisponivel", { ...active, stale: true }],
  [
    "titulos-vencidos",
    {
      ...active,
      credit: {
        ...active.credit,
        availableCents: 4022962,
        overdueCents: 125000,
        utilization: 22.63,
      },
      overdue: [{ dueDate: "10/11/2026", daysLate: 9, cents: 125000 }],
    },
  ],
]);

export function getCustomerFixture(scenario: string | null) {
  const example = scenario === null ? undefined : examples.get(scenario);
  return example === undefined ? active : example;
}

export const customerPreviewUser: CustomerViewer = {
  name: "Patrícia Lins",
  role: "Vendedor",
};
