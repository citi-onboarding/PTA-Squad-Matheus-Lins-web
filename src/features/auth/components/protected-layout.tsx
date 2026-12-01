import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useSession } from "../hooks/use-session";
import type { AuthUser } from "../types/auth";

type ProtectedLayoutProps = {
  /** The app's portal structure for the signed-in user, including the Outlet. */
  children: (user: AuthUser) => ReactNode;
};

/**
 * Wraps every internal page: without a session it sends the visitor to
 * `/entrar`, remembering the page; with one it renders the portal structure
 * the app gives for the signed-in user.
 */
export function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const location = useLocation();
  const session = useSession();

  if (!session.token)
    return (
      <Navigate
        to="/entrar"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );

  if (session.isPending)
    return (
      <p role="status" className="text-text-secondary p-6">
        Carregando…
      </p>
    );

  // A 401 has already cleared the token, which redirects above; this is any
  // other failure, so the token is kept.
  if (session.isError)
    return (
      <p role="alert" className="text-error p-6">
        Não foi possível carregar sua sessão. Recarregue a página.
      </p>
    );

  return children(session.data);
}
