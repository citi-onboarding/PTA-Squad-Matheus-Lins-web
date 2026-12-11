import type { Role } from "../types/auth";

export type ProtectedPage =
  | "customers"
  | "new-order"
  | "orders"
  | "triage"
  | "churn-risks"
  | "finance-queue"
  | "dashboard"
  | "contracts"
  | "received-documents"
  | "history-load"
  | "admin";

/** Who may open each page (PRD 4.2). The API enforces the same rules (RN-08). */
const allowedRoles: Record<ProtectedPage, readonly Role[]> = {
  customers: ["SELLER", "MANAGER", "FINANCE"],
  "new-order": ["SELLER", "MANAGER"],
  orders: ["SELLER", "MANAGER", "FINANCE"],
  // F18 / US-018: Triagem de documentos.
  triage: ["SELLER", "MANAGER"],
  // F27 / US-027: Clientes em risco.
  "churn-risks": ["MANAGER", "FINANCE"],
  // F08 / US-008: Fila do financeiro.
  "finance-queue": ["FINANCE"],
  dashboard: ["MANAGER", "FINANCE"],
  contracts: ["MANAGER"],
  // F24 / US-024: Documentos recebidos.
  "received-documents": ["FINANCE", "MANAGER"],
  // F12 / US-012: Carga do histórico (RN-16).
  "history-load": ["ADMIN"],
  admin: ["ADMIN"],
};

const homePaths: Record<Role, string> = {
  SELLER: "/clientes",
  MANAGER: "/painel",
  FINANCE: "/painel",
  ADMIN: "/admin/usuarios",
};

export function homePathFor(role: Role): string {
  return homePaths[role];
}

export function canAccess(role: Role, page: ProtectedPage): boolean {
  return allowedRoles[page].includes(role);
}
