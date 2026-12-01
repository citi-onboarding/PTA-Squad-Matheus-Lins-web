import { Menu } from "lucide-react";
import { useId, useState } from "react";
import { Outlet } from "react-router-dom";

import { SignOutButton } from "@/features/auth/components/sign-out-button";
import type { AuthUser } from "@/features/auth/types/auth";
import { ErpDownBanner } from "@/features/sync-status/components/erp-down-banner";
import { SyncIndicator } from "@/features/sync-status/components/sync-indicator";

import { PortalMenu } from "./portal-menu";

/**
 * Structure of every internal page (US-002, US-004): the last ERP sync, the
 * ERP-down banner, the role menu, and Sair.
 */
export function PortalLayout({ user }: { user: AuthUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  return (
    <div className="bg-canvas text-text flex min-h-dvh flex-col">
      <header className="border-divider bg-canvas-secondary border-b">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-control border-control-border inline-flex min-h-11 items-center gap-2 border px-3 text-sm font-semibold md:hidden"
          >
            <Menu aria-hidden="true" className="size-4" />
            Menu
          </button>
          <span className="font-heading text-xl font-bold tracking-tight">
            DistriLux<span className="text-primary">.</span>
          </span>
          <div className="order-last w-full min-w-0 md:order-none md:ms-auto md:w-auto">
            <SyncIndicator />
          </div>
          <div className="ms-auto flex items-center gap-3 md:ms-0">
            <span className="text-sm font-semibold wrap-anywhere">
              {user.name}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-[100rem] flex-1 grid-cols-1 content-start md:grid-cols-[15.5rem_minmax(0,1fr)] md:content-stretch">
        <PortalMenu
          id={menuId}
          role={user.role}
          open={menuOpen}
          onNavigate={() => setMenuOpen(false)}
        />
        <main className="grid min-w-0 content-start gap-4 px-4 pt-5 pb-9 sm:px-7">
          <ErpDownBanner />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
