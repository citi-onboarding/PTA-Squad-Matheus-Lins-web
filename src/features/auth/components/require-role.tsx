import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { useSession } from "../hooks/use-session";
import { canAccess, homePathFor } from "../lib/role-access";
import type { ProtectedPage } from "../lib/role-access";

type RequireRoleProps = {
  page: ProtectedPage;
  children: ReactNode;
};

/**
 * Shows the page only to roles allowed on it (PRD 4.2). Used inside
 * ProtectedLayout, so the session is already loaded. The API enforces the same
 * rule (RN-08); this only reflects it.
 */
export function RequireRole({ page, children }: RequireRoleProps) {
  const { data: user } = useSession();
  if (!user) return null;

  if (!canAccess(user.role, page))
    return (
      <section className="mx-auto max-w-xl">
        <h1 className="font-heading text-xl font-semibold">
          Você não tem acesso a esta página
        </h1>
        <Link
          to={homePathFor(user.role)}
          className="text-text-accent mt-4 inline-block underline"
        >
          Ir para a página inicial
        </Link>
      </section>
    );

  return children;
}
