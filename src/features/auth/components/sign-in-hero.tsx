import { FileText, ShieldCheck, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { HERO_PAYOFFS, typewriterFrame } from "../lib/typewriter";

/** One typewriter step, in milliseconds (DESIGN.md §7). */
const TYPEWRITER_STEP_MS = 110;

/** The hero follows the pointer by at most this much, in pixels (MR2-08). */
const PARALLAX_X = 12;
const PARALLAX_Y = 8;
/** Each hero item rises this long after the previous one. */
const RISE_STEP_MS = 90;

/** Where a pointer coordinate sits on an axis, from -1 to 1. */
function axis(position: number, size: number) {
  return Math.min(1, Math.max(-1, (position / size) * 2 - 1));
}

/** Moves the hero up to 12 px by 8 px with the pointer; the card stays put. */
function useHeroParallax(motion: boolean) {
  const heroRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const hero = heroRef.current;
    if (!motion || !hero) return;
    function onMove(event: PointerEvent | MouseEvent) {
      const x = Math.round(axis(event.clientX, window.innerWidth) * PARALLAX_X);
      const y = Math.round(
        axis(event.clientY, window.innerHeight) * PARALLAX_Y,
      );
      hero!.style.setProperty("--parallax-x", `${x}px`);
      hero!.style.setProperty("--parallax-y", `${y}px`);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      hero.style.removeProperty("--parallax-x");
      hero.style.removeProperty("--parallax-y");
    };
  }, [motion]);
  return heroRef;
}

/** The staggered entrance of the hero item at `index` (MR2-08). */
function rise(motion: boolean, index: number, className: string) {
  return {
    "data-rise": "",
    style: { "--i": index, animationDelay: `${index * RISE_STEP_MS}ms` },
    className: motion ? `animate-rise ${className}` : className,
  };
}
/** The hero column (MR2-08): hidden below 900 px, shown left of the card. */
export function SignInHero({ motion }: { motion: boolean }) {
  const heroRef = useHeroParallax(motion);
  return (
    <aside
      ref={heroRef}
      aria-label="Sobre o portal"
      className="relative hidden translate-x-(--parallax-x) translate-y-(--parallax-y) content-center transition-[translate] duration-500 ease-out [--parallax-x:0px] [--parallax-y:0px] min-[900px]:order-first min-[900px]:grid"
    >
      <div aria-hidden="true" className="hero-art animate-hero-zoom" />
      <p
        {...rise(
          motion,
          0,
          "text-eyebrow text-primary mb-3.5 flex items-center gap-2 font-bold tracking-[0.14em] uppercase",
        )}
      >
        <span
          aria-hidden="true"
          className="bg-primary animate-brand-pulse size-2 rounded-full"
        />
        Portal de pedidos · DistriLux
      </p>
      <h2
        {...rise(
          motion,
          1,
          "font-display m-0 text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[1.02] tracking-[-0.045em]",
        )}
      >
        <span className="font-light">Do pedido ao ERP,</span>{" "}
        <span aria-hidden="true" className="block min-h-[1.02em]">
          <Typewriter motion={motion} />
          <span className="text-primary animate-caret font-light">|</span>
        </span>
        <span className="sr-only">{HERO_PAYOFFS[0]}</span>
      </h2>
      <p
        {...rise(
          motion,
          2,
          "text-text-secondary mt-4.5 max-w-[440px] text-base leading-relaxed",
        )}
      >
        Busque o cliente, veja o limite disponível, monte o pedido e envie ao
        ERP. A triagem com IA lê os PDFs que chegam por e-mail.
      </p>
      <ul {...rise(motion, 3, "mt-6.5 flex flex-wrap gap-2.5")}>
        <HeroStat icon={Users}>
          <b className="text-text font-bold">120</b> clientes
        </HeroStat>
        <HeroStat icon={ShieldCheck}>crédito conferido no envio</HeroStat>
        <HeroStat icon={FileText}>triagem de PDFs</HeroStat>
      </ul>
    </aside>
  );
}

function HeroStat({
  icon: Icon,
  children,
}: {
  icon: typeof Users;
  children: React.ReactNode;
}) {
  return (
    <li className="rounded-pill border-hairline bg-canvas-secondary/55 text-text-secondary backdrop-blur-glass inline-flex items-center gap-2 border px-3.5 py-2 text-[0.8rem]">
      <Icon aria-hidden="true" className="text-primary size-4" />
      <span>{children}</span>
    </li>
  );
}

/**
 * The cycling payoff (DESIGN.md §7). With motion off it shows the first
 * payoff, still.
 */
function Typewriter({ motion }: { motion: boolean }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!motion) return;
    const timer = window.setInterval(
      () => setStep((value) => value + 1),
      TYPEWRITER_STEP_MS,
    );
    return () => window.clearInterval(timer);
  }, [motion]);

  return (
    <span
      data-typewriter=""
      className="animate-brand-shimmer bg-(image:--gradient-brand-word) bg-size-[220%_100%] bg-clip-text font-extrabold text-transparent"
    >
      {motion ? typewriterFrame(step) : HERO_PAYOFFS[0]}
    </span>
  );
}
