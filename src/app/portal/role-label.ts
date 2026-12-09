import type { AuthUser, Role } from "@/features/auth/types/auth";

/** The role names the shell shows next to role colours (DESIGN.md v2). */
export const roleLabels: Record<Role, string> = {
  SELLER: "Vendedor",
  MANAGER: "Gerente comercial",
  FINANCE: "Financeiro",
  ADMIN: "Administrador (TI)",
};

/** "Fernanda Albuquerque" → "FA"; a single name gives one letter. */
export function initials(name: AuthUser["name"]): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}
