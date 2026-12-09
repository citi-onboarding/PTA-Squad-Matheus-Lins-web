import type { Role } from "@/shared/lib/auth/role";

export const roleLabels: Record<Role, string> = {
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  SELLER: "Vendedor",
  FINANCE: "Financeiro",
};
