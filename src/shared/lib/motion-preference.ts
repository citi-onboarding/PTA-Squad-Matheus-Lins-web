import { useCallback, useEffect, useSyncExternalStore } from "react";

/** Where the Movimento switch keeps its choice: "on" or "off" (MR2-06). */
export const MOTION_STORAGE_KEY = "distrilux.motion";

const listeners = new Set<() => void>();

/**
 * Motion is on unless the switch turned it off: the system reduced-motion
 * preference does not turn it off (MR2-06).
 */
function readMotion() {
  return localStorage.getItem(MOTION_STORAGE_KEY) !== "off";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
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
