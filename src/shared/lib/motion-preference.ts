import { useCallback, useEffect, useSyncExternalStore } from "react";

/** Where the Movimento switch keeps its choice: "on" or "off" (MR2-06). */
export const MOTION_STORAGE_KEY = "distrilux.motion";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const listeners = new Set<() => void>();

/** The system preference; browsers without `matchMedia` allow motion. */
function systemReduced() {
  return typeof window.matchMedia === "function"
    ? window.matchMedia(REDUCED_MOTION).matches
    : false;
}

/**
 * The switch's stored choice wins; without one, motion follows the system
 * reduced-motion preference (MR2-06, DESIGN.md "Motion control").
 */
function readMotion() {
  const stored = localStorage.getItem(MOTION_STORAGE_KEY);
  if (stored === "on") return true;
  if (stored === "off") return false;
  return !systemReduced();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  const query =
    typeof window.matchMedia === "function"
      ? window.matchMedia(REDUCED_MOTION)
      : undefined;
  query?.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    query?.removeEventListener("change", listener);
  };
}

/**
 * Whether the portal animates. The `html.rm` class mirrors it, so the CSS turns
 * transitions and animations off.
 */
export function useMotionPreference() {
  const motion = useSyncExternalStore(subscribe, readMotion, () => true);

  useEffect(() => {
    document.documentElement.classList.toggle("rm", !motion);
  }, [motion]);

  const setMotion = useCallback((on: boolean) => {
    localStorage.setItem(MOTION_STORAGE_KEY, on ? "on" : "off");
    for (const listener of listeners) listener();
  }, []);

  return { motion, setMotion };
}
