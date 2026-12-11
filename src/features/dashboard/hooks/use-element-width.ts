import { useLayoutEffect, useRef, useState } from "react";

/**
 * The rendered width of an element: measured before the first paint, so the
 * first frame already has the right layout, then followed with a
 * `ResizeObserver` where the browser has one; `undefined` until measured
 * (F15 design D3).
 */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number>();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}
