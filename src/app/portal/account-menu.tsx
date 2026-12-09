import { ChevronDown } from "lucide-react";
import { useCallback, useId, useRef, useState } from "react";

import type { AuthUser } from "@/features/auth/types/auth";
import { useMotionPreference } from "@/shared/lib/motion-preference";

import { Avatar } from "./avatar";
import { roleLabels } from "./role-label";
import { useDismiss } from "./use-dismiss";

/**
 * The account menu (MR2-04): who is signed in and the Movimento switch
 * (MR2-06). Escape and a press outside close it; Escape returns the focus.
 */
export function AccountMenu({ user }: { user: AuthUser }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { motion, setMotion } = useMotionPreference();

  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, triggerRef, panelRef);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={`rounded-pill border-hairline hover:border-primary hover:bg-primary/8 duration-hover ease-standard flex min-h-11 max-w-[min(18rem,60vw)] items-center gap-2 border py-1 ps-1 pe-3 text-sm font-semibold transition-colors ${open ? "border-primary bg-primary/8" : "bg-white/4"}`}
      >
        {/* The name comes from the content, so the visible text stays part of it. */}
        <span className="sr-only">Menu da conta de </span>
        <Avatar user={user} className="size-8 text-xs" />
        <span className="sr-only truncate sm:not-sr-only">{user.name}</span>
        <ChevronDown
          aria-hidden="true"
          className={`text-text-secondary duration-hover ease-standard size-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className="rounded-menu border-primary/25 shadow-floating backdrop-blur-chrome bg-canvas-secondary/97 absolute end-0 top-full z-40 mt-2 grid w-[min(18rem,calc(100vw-2rem))] gap-3 border p-4"
        >
          <div className="grid min-w-0">
            <span className="font-semibold wrap-anywhere">{user.name}</span>
            <span className="text-text-secondary text-sm">
              {roleLabels[user.role]}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={motion}
            onClick={() => setMotion(!motion)}
            className="rounded-control-v2 hover:bg-primary-tint flex min-h-11 items-center justify-between gap-3 px-2 text-sm font-semibold"
          >
            Movimento
            <span
              aria-hidden="true"
              className={`rounded-pill duration-hover ease-standard relative h-6 w-10 border transition-colors ${motion ? "bg-primary border-primary" : "border-control-border bg-transparent"}`}
            >
              <span
                className={`rounded-pill duration-hover ease-standard absolute top-0.5 size-4.5 transition-[inset-inline-start] ${motion ? "bg-on-primary start-[1.125rem]" : "bg-text-secondary start-0.5"}`}
              />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
