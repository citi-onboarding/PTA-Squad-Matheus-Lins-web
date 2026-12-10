import { Menu } from "lucide-react";
import { useCallback, useId, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { BrandLockup } from "@/shared/components/brand-lockup";
import { buttonClassName } from "@/shared/components/button-styles";
import { Toast } from "@/shared/components/workspace-controls";
import { useMotionPreference } from "@/shared/lib/motion-preference";
import { useSessionToken } from "@/features/auth/hooks/use-session";
import type { AuthUser } from "@/features/auth/types/auth";
import { ContractNoticeBanner } from "@/features/contracts/components/contract-notice-banner";
import { ErpDownBanner } from "@/features/sync-status/components/erp-down-banner";
import { SyncIndicator } from "@/features/sync-status/components/sync-indicator";

import { AccountMenu } from "./account-menu";
import { PortalMenu } from "./portal-menu";
import { TruckTransition } from "./truck-transition";
import { useDismiss } from "./use-dismiss";

/**
 * Structure of every internal page (US-002, US-004, MR2-04, MR2-05): the
 * header with the brand, the floating sidebar with the role menu, Sair and the
 * user card, the status strip with the last ERP sync, the account menu, and
 * the ERP-down banner.
 */
export function PortalLayout({ user }: { user: AuthUser }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const notice = navigationNotice(location.state);
  const navigate = useNavigate();
  const { motion } = useMotionPreference();
  const truck = motion && arrivedByTruck(location.state);
  const mainRef = useRef<HTMLElement>(null);
  const sessionKey = useSessionToken();

  /** The truck has delivered the page: focus its heading, forget the trip. */
  const finishTruck = useCallback(() => {
    const heading = mainRef.current?.querySelector<HTMLElement>("h1");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
      heading.focus();
    }
    void navigate(
      { pathname: location.pathname, search: location.search },
      { replace: true, state: null },
    );
  }, [location.pathname, location.search, navigate]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuOpen, closeMenu, toggleRef, menuRef);

  return (
    <div className="text-text relative isolate flex min-h-dvh flex-col">
      {truck && <TruckTransition onEnd={finishTruck} />}
      <header className="border-hairline backdrop-blur-chrome bg-canvas-deep/72 sticky top-0 z-20 flex h-16 items-center gap-3 border-b px-4 md:hidden">
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((open) => !open)}
          className={`${buttonClassName("secondary")} text-sm md:hidden`}
        >
          <Menu aria-hidden="true" className="size-4" />
          Menu
        </button>
        <BrandLockup className="flex" areaClassName="max-[360px]:hidden" />
      </header>
      <div className="relative flex w-full flex-1 items-start">
        <PortalMenu
          ref={menuRef}
          id={menuId}
          user={user}
          open={menuOpen}
          onNavigate={() => setMenuOpen(false)}
        />
        <main
          ref={mainRef}
          className="mx-auto grid w-full max-w-[1180px] min-w-0 content-start gap-4 px-4 pt-5 pb-9 sm:px-7"
        >
          <div className="flex min-w-0 items-center justify-between gap-3">
            <SyncIndicator />
            <AccountMenu user={user} />
          </div>
          <ErpDownBanner />
          <ContractNoticeBanner
            sessionKey={sessionKey}
            isManager={user.role === "MANAGER"}
          />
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
/** Whether the sign-in sent the user here with the truck transition. */
function arrivedByTruck(state: unknown) {
  return (
    !!state &&
    typeof state === "object" &&
    "truck" in state &&
    state.truck === true
  );
}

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
