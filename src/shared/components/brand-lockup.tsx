import { Zap } from "lucide-react";

/**
 * The typographic lockup around the brand mark (DESIGN.md v2, Brand lockup):
 * the pulsing yellow tile, "DistriLux", a fading divider, and "Portal" in the
 * shimmering brand-word gradient with its breathing dot. The `html.rm` rule
 * stops every animation when motion is off. `areaClassName` lets a narrow
 * place hide the divider and "Portal", e.g. the 200 px sidebar (MR2-05).
 */
export function BrandLockup({
  className = "",
  areaClassName = "",
}: {
  className?: string;
  areaClassName?: string;
}) {
  return (
    <span data-brand-lockup="" className={`items-center gap-2.5 ${className}`}>
      <span
        aria-hidden="true"
        className="bg-primary text-on-primary animate-brand-pulse grid size-7.5 shrink-0 place-items-center rounded-[10px]"
      >
        <Zap className="size-4" />
      </span>
      <span className="font-display text-lg leading-none font-extrabold tracking-tight">
        DistriLux
      </span>
      <span
        aria-hidden="true"
        data-brand-area=""
        className={`via-primary/70 h-6 w-px bg-linear-to-b from-transparent to-transparent ${areaClassName}`}
      />
      <span
        data-brand-area=""
        className={`font-display animate-brand-shimmer relative bg-(image:--gradient-brand-word) bg-size-[220%_100%] bg-clip-text pe-2.5 text-lg leading-none font-extrabold tracking-tight text-transparent ${areaClassName}`}
      >
        Portal
        <span
          aria-hidden="true"
          className="bg-primary animate-brand-breathe absolute end-0 top-0 size-1.25 rounded-full shadow-[0_0_10px_1px_var(--color-primary)]"
        />
      </span>
    </span>
  );
}
