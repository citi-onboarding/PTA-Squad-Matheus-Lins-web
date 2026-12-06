import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { BrandLockup } from "@/shared/components/brand-lockup";
import { buttonClassName } from "@/shared/components/button-styles";

/**
 * A page outside the portal shell (not found, route error) in v2 (MR2-09):
 * a glass card on the canvas with the brand, an optional eyebrow, the heading,
 * a message and the link home.
 */
export function StandalonePanel({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="text-text flex min-h-dvh items-center px-4 py-12 sm:px-8">
      <section className="rounded-card-v2 border-hairline shadow-card mx-auto grid w-full max-w-xl gap-4 border bg-(image:--gradient-glass) p-[clamp(22px,5vw,40px)]">
        <BrandLockup className="flex" />
        <div>
          {eyebrow && (
            <p className="text-eyebrow text-primary font-bold tracking-[0.14em] uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="font-display mt-2 text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-extrabold tracking-[-0.04em]">
            {title}
          </h1>
          <p className="text-text-secondary mt-3">{children}</p>
        </div>
        <Link
          className={`${buttonClassName("secondary")} justify-self-start`}
          to="/"
        >
          Return home
        </Link>
      </section>
    </main>
  );
}
