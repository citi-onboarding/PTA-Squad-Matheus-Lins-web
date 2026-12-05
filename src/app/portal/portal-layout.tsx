import { Menu } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { buttonClassName } from "@/shared/components/button-styles";
import { Toast } from "@/shared/components/workspace-controls";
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
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const notice = navigationNotice(location.state);

  // While the drop-down is open, Escape closes it and returns the focus to
  // its button, and a press outside the menu and its button closes it.
  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        menuRef.current?.contains(target) ||
        toggleRef.current?.contains(target)
      )
        return;
      setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <div className="bg-canvas text-text flex min-h-dvh flex-col">
      <header className="border-divider bg-canvas-secondary border-b">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 lg:px-6">
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
            className={`${buttonClassName("secondary")} text-sm lg:hidden`}
          >
            <Menu aria-hidden="true" className="size-4" />
            Menu
          </button>
          <span className="font-heading text-xl font-bold tracking-tight">
            DistriLux<span className="text-primary">.</span>
          </span>
          <div className="order-last w-full min-w-0 lg:order-0 lg:ms-auto lg:w-auto">
            <SyncIndicator />
          </div>
          <div className="ms-auto flex items-center gap-3 lg:ms-0">
            <span className="text-sm font-semibold wrap-anywhere">
              {user.name}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="grid w-full flex-1 grid-cols-1 content-start lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:content-stretch">
        <PortalMenu
          ref={menuRef}
          id={menuId}
          role={user.role}
          open={menuOpen}
          onNavigate={() => setMenuOpen(false)}
        />
        <main className="grid min-w-0 content-start gap-4 px-4 pt-5 pb-9 sm:px-7">
          <ErpDownBanner />
          {notice && dismissed !== location.key && (
            <Toast onDismiss={() => setDismissed(location.key)}>{notice}</Toast>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** A notice a page passes on when it navigates, such as a sent order (US-007). */
function navigationNotice(state: unknown): string | null {
  if (
    state &&
    typeof state === "object" &&
    "notice" in state &&
    typeof state.notice === "string"
  )
    return state.notice;
  return null;
}
