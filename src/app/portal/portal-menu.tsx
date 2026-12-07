import type { Ref } from "react";
import { NavLink } from "react-router-dom";

import { canAccess } from "@/features/auth/lib/role-access";
import type { ProtectedPage } from "@/features/auth/lib/role-access";
import type { Role } from "@/features/auth/types/auth";

const items: { path: string; label: string; page: ProtectedPage }[] = [
  { path: "/painel", label: "Painel", page: "dashboard" },
  { path: "/clientes", label: "Clientes", page: "customers" },
  { path: "/pedidos", label: "Meus pedidos", page: "orders" },
  {
    path: "/clientes-em-risco",
    label: "Clientes em risco",
    page: "churn-risks",
  },
  { path: "/contratos", label: "Contratos", page: "contracts" },
  { path: "/admin", label: "Administração", page: "admin" },
  { path: "/admin/usuarios", label: "Usuários", page: "admin" },
  {
    path: "/admin/sincronizacao",
    label: "Sincronização com o ERP",
    page: "admin",
  },
];

type PortalMenuProps = {
  ref?: Ref<HTMLElement>;
  id: string;
  role: Role;
  /** Below `lg` (1024 px) the menu is a drop-down shown only while open. */
  open: boolean;
  onNavigate: () => void;
};

/** The pages the user's role may open (PRD 4.2, RN-08). */
export function PortalMenu({
  ref,
  id,
  role,
  open,
  onNavigate,
}: PortalMenuProps) {
  return (
    <nav
      ref={ref}
      id={id}
      aria-label="Menu principal"
      className={`border-divider bg-canvas-secondary border-b px-4 py-3 lg:block lg:border-e lg:border-b-0 lg:py-7 ${open ? "block" : "hidden"}`}
    >
      <ul className="grid gap-1">
        {items
          .filter((item) => canAccess(role, item.page))
          .map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === "/admin"}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `rounded-control flex min-h-11 items-center px-3 text-sm ${isActive ? "bg-surface text-text font-semibold" : "text-text-secondary hover:bg-surface-interactive"}`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
      </ul>
    </nav>
  );
}
