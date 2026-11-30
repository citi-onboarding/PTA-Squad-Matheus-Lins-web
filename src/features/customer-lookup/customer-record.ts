export type CustomerStatus = "Ativo" | "Bloqueado" | "Inativo";

export type CustomerRecord = {
  name: string;
  code: string;
  taxId: string;
  segment: string;
  location: string;
  seller: string;
  status: CustomerStatus;
  erpStatus: CustomerStatus;
  syncedAt: string;
  credit: {
    availableCents: number | null;
    limitCents: number | null;
    outstandingCents: number | null;
    overdueCents: number | null;
    utilization: number | null;
  };
  risk?: {
    band: string;
    reason: string;
    lastPurchase: string;
    calculatedAt: string;
  };
  overdue: { dueDate: string; daysLate: number; cents: number }[];
  orders: {
    number: string;
    date: string;
    status: string;
    cents: number;
  }[];
  orderRestriction?: string;
  stale?: boolean;
};

export type CustomerViewer = {
  name: string;
  role: string;
};
