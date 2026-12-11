import {
  ClipboardList,
  FileSearch,
  FileSpreadsheet,
  FileText,
  Inbox,
  LayoutDashboard,
  RefreshCw,
  Settings,
  TriangleAlert,
  UserCog,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Ref } from "react";
import { NavLink } from "react-router-dom";

import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { canAccess } from "@/features/auth/lib/role-access";
import type { ProtectedPage } from "@/features/auth/lib/role-access";
import type { AuthUser } from "@/features/auth/types/auth";
import { BrandLockup } from "@/shared/components/brand-lockup";

import { Avatar } from "./avatar";
import { roleLabels } from "./role-label";

const items: {
  path: string;
  label: string;
  /** A label for some roles, e.g. "Pedidos da equipe" (task #36). */
  labelFor?: Partial<Record<AuthUser["role"], string>>;
  page: ProtectedPage;
  icon: LucideIcon;
}[] = [
  {
    path: "/painel",
    label: "Painel",
    page: "dashboard",
    icon: LayoutDashboard,
  },
  { path: "/clientes", label: "Clientes", page: "customers", icon: Users },
  {
    path: "/pedidos",
    label: "Meus pedidos",
    // Task #36 (US-010, §4.2): the manager and finance see the whole team.
    labelFor: { MANAGER: "Pedidos da equipe", FINANCE: "Pedidos da equipe" },
    page: "orders",
    icon: ClipboardList,
  },
  { path: "/triagem", label: "Triagem", page: "triage", icon: FileSearch },
  {
    path: "/clientes-em-risco",
    label: "Clientes em risco",
    page: "churn-risks",
    icon: TriangleAlert,
  },
  { path: "/contratos", label: "Contratos", page: "contracts", icon: FileText },
  {
    path: "/documentos/recebidos",
    label: "Documentos recebidos",
    page: "received-documents",
    icon: Inbox,
  },
  { path: "/admin", label: "Administração", page: "admin", icon: Settings },
  {
    path: "/admin/carga",
    label: "Carga do histórico",
    page: "history-load",
    icon: FileSpreadsheet,
  },
  {
    path: "/admin/usuarios",
    label: "Usuários",
    page: "admin",
    icon: UserCog,
  },
  {
    path: "/admin/sincronizacao",
    label: "Sincronização com o ERP",
    page: "admin",
    icon: RefreshCw,
  },
];

type PortalMenuProps = {
  ref?: Ref<HTMLElement>;
  id: string;
  user: AuthUser;
  /** Below `md` (768 px) the menu is a glass drop-down shown only while open. */
  open: boolean;
  onNavigate: () => void;
};

/**
 * The floating glass sidebar (MR2-04, MR2-05): the role group, the pages the
 * role may open (PRD 4.2, RN-08), Sair, and the signed-in user card.
 */
export function PortalMenu({
  ref,
  id,
  user,
  open,
  onNavigate,
}: PortalMenuProps) {
  const role = roleLabels[user.role];
  return (
    <nav
      ref={ref}
      id={id}
      aria-label="Menu principal"
      className={`rounded-menu border-hairline bg-glass-strong shadow-floating backdrop-blur-chrome md:shadow-card md:bg-canvas-secondary/60 absolute inset-x-3 top-[4.75rem] z-30 flex-col gap-4 border p-3 min-[1000px]:w-64 md:sticky md:inset-x-auto md:top-3 md:z-auto md:m-3 md:flex md:h-[calc(100dvh-1.5rem)] md:shrink-0 md:self-start md:overflow-y-auto md:rounded-3xl md:max-[1000px]:w-50 ${open ? "flex" : "hidden"}`}
    >
      {/* Below md the header already carries the brand. */}
      <BrandLockup
        className="hidden px-2 pt-1.5 pb-2 md:flex"
        areaClassName="max-[1000px]:hidden"
      />
      <p className="text-eyebrow text-text-secondary px-3 font-bold tracking-[0.16em] uppercase">
        {role}
      </p>
      <ul className="grid gap-1">
        {items
          .filter((item) => canAccess(user.role, item.page))
          .map(({ path, label, labelFor, icon: Icon }) => (
            <li key={path}>
              <NavLink
                to={path}
                // "/admin" must not stay current on "/admin/carga" (F12).
                end={items.some((other) => other.path.startsWith(`${path}/`))}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `rounded-control-v2 duration-hover ease-standard flex min-h-11 items-center gap-3 px-3 text-sm transition-[color,background-color,box-shadow,translate] ${isActive ? "bg-primary-tint text-primary shadow-glow-nav-active font-semibold" : "text-text-secondary hover:text-text hover:translate-x-1"}`
                }
              >
                <Icon aria-hidden="true" className="text-text-accent size-4" />
                {labelFor?.[user.role] ?? label}
              </NavLink>
            </li>
          ))}
      </ul>
      <div className="border-hairline grid gap-3 border-t pt-3 md:mt-auto">
        <SignOutButton />
        <div
          role="group"
          aria-label="Usuário conectado"
          className="rounded-control-v2 flex min-w-0 items-center gap-3 bg-white/4 p-2.5"
        >
          <Avatar user={user} />
          <span className="grid min-w-0">
            <span className="text-sm font-semibold wrap-anywhere">
              {user.name}
            </span>
            <span className="text-text-secondary text-xs">{role}</span>
          </span>
        </div>
      </div>
    </nav>
  );
}
