import { describe, expect, it } from "vitest";

import { canAccess, homePathFor } from "../lib/role-access";
import type { ProtectedPage } from "../lib/role-access";
import type { Role } from "../types/auth";

describe("F01 / US-001 / RN-08 role access (PRD 4.2)", () => {
  it.each([
    ["SELLER", "/clientes"],
    ["MANAGER", "/painel"],
    ["FINANCE", "/painel"],
    ["ADMIN", "/admin/usuarios"],
  ] as const)("sends %s to %s", (role, path) => {
    expect(homePathFor(role)).toBe(path);
  });

  const matrix: Record<ProtectedPage, Role[]> = {
    customers: ["SELLER", "MANAGER", "FINANCE"],
    "new-order": ["SELLER", "MANAGER"],
    // F09 / US-009: Meus pedidos.
    orders: ["SELLER", "MANAGER", "FINANCE"],
    // F18 / US-018: Triagem.
    triage: ["SELLER", "MANAGER"],
    // F27 / US-027: Clientes em risco.
    "churn-risks": ["MANAGER", "FINANCE"],
    // F08 / US-008: Fila do financeiro.
    "finance-queue": ["FINANCE"],
    dashboard: ["MANAGER", "FINANCE"],
    contracts: ["MANAGER"],
    // F24 / US-024: Documentos recebidos.
    "received-documents": ["FINANCE", "MANAGER"],
    // F12 / US-012: Carga do histórico.
    "history-load": ["ADMIN"],
    admin: ["ADMIN"],
  };
  const roles: Role[] = ["SELLER", "MANAGER", "FINANCE", "ADMIN"];

  it.each(Object.entries(matrix) as [ProtectedPage, Role[]][])(
    "allows only the PRD roles on %s",
    (page, allowed) => {
      for (const role of roles) {
        expect(canAccess(role, page), `${role} on ${page}`).toBe(
          allowed.includes(role),
        );
      }
    },
  );
});
