import { useEffect, useRef } from "react";

import {
  AMBIENT_SPARKS,
  BOLT_STRENGTH,
  SCENE_TUNING,
  createBolt,
  createParticle,
  isEmptyBackground,
  lightningPath,
  nextStrikeDelay,
  stepParticle,
} from "./atmosphere-physics";
import type { Bolt, Particle, Point } from "./atmosphere-physics";
import { constellationBudget } from "./constellation-budget";
import type { AtmosphereScene } from "./constellation-budget";

/** Linked particles closer than this, in CSS pixels, draw a line. */
const LINK_DISTANCE: Record<AtmosphereScene, number> = {
  workspace: 140,
  login: 175,
};

/** Arcs reach particles within this share of the pointer field. */
const ARC_REACH = 0.78;
/** Arcs are redrawn this often, in milliseconds, so they crackle. */
const ARC_REFRESH_MS = 60;
/** Half the cursor glow's 560 px size, to centre it on the pointer. */
const GLOW_HALF = 280;

/** A static film grain: SVG turbulence, drawn once by the browser. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  strength: number;
  ambient: boolean;
};

type Pointer = { x: number; y: number } | null;

function useCursorGlow(glowRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    let frame = 0;
    let x = 0;
    let y = 0;
    function onMove(event: PointerEvent | MouseEvent) {
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const glow = glowRef.current;
        if (glow)
          glow.style.transform = `translate3d(${x - GLOW_HALF}px, ${y - GLOW_HALF}px, 0)`;
      });
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [glowRef]);
}

function useConstellation(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  scene: AtmosphereScene,
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const ctx = context;

    const tuning = SCENE_TUNING[scene];
    const linkDistance = LINK_DISTANCE[scene];
    const strength = tuning.strength;
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let running = false;
    let pointer: Pointer = null;
    let arcs: { particle: Particle; points: Point[] }[] = [];
    let arcsAt = -Infinity;
    let nextStrike = performance.now() + 900;
    const bolts: (Bolt & { strength: number; born: number })[] = [];
    const sparks: Spark[] = [];

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const budget = constellationBudget({
        width,
        height,
        devicePixelRatio: window.devicePixelRatio || 1,
        scene,
      });
      canvas!.width = Math.round(width * budget.pixelRatio);
      canvas!.height = Math.round(height * budget.pixelRatio);
      ctx.setTransform(budget.pixelRatio, 0, 0, budget.pixelRatio, 0, 0);
      particles = Array.from({ length: budget.particles }, () =>
        createParticle(width, height, Math.random),
      );
    }

    function seedAmbient() {
      for (let i = 0; i < AMBIENT_SPARKS; i += 1)
        sparks.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          vx: (Math.random() - 0.5) * 0.07,
          vy: -0.05 - Math.random() * 0.1,
          life: 1,
          strength: 1,
          ambient: true,
        });
    }

    function strike(x?: number, y?: number) {
      const tx = x ?? width * (0.1 + Math.random() * 0.8);
      const ty =
        y ??
        height *
          (scene === "login"
            ? 0.45 + Math.random() * 0.4
            : 0.18 + Math.random() * 0.25);
      const sx = tx + (Math.random() - 0.5) * width * 0.35;
      const power = BOLT_STRENGTH[scene];
      bolts.push({
        ...createBolt([sx, -10], [tx, ty], power, Math.random),
        born: performance.now(),
      });
      for (let i = 0; i < tuning.sparks; i += 1)
        sparks.push({
          x: tx,
          y: ty,
          vx: (Math.random() - 0.5) * 3.2,
          vy: -Math.random() * 2.6,
          life: 1,
          strength: power,
          ambient: false,
        });
    }

    function line(points: readonly Point[], lineWidth: number, color: string) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(points[0]![0], points[0]![1]);
      for (let i = 1; i < points.length; i += 1)
        ctx.lineTo(points[i]![0], points[i]![1]);
      ctx.stroke();
    }

    function dot(x: number, y: number, radius: number, color: string) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawConstellation(now: number) {
      for (const particle of particles)
        stepParticle(particle, pointer, tuning.field, width, height);
      ctx.globalCompositeOperation = "lighter";
      drawLinks();
      if (pointer) drawArcs(now, pointer);
      drawParticles();
    }

    /** Lavender links, or flickering sparks between particles near the pointer. */
    function drawLinks() {
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i]!;
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j]!;
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance >= linkDistance) continue;
          const closeness = 1 - distance / linkDistance;
          const glow = Math.max(a.e, b.e);
          if (glow > 0.12) {
            const points = lightningPath(
              [a.x, a.y],
              [b.x, b.y],
              0.16,
              Math.random,
            );
            const flicker = 0.55 + Math.random() * 0.45;
            const alpha = glow * closeness * flicker * strength;
            line(points, 4, `rgba(255,216,0,${0.16 * alpha})`);
            line(points, 1.1, `rgba(255,246,200,${0.75 * alpha})`);
          } else {
            line(
              [
                [a.x, a.y],
                [b.x, b.y],
              ],
              1,
              `rgba(189,164,245,${0.22 * closeness * strength})`,
            );
          }
        }
      }
    }

    /** Arcs from the pointer to nearby particles, redrawn so they crackle. */
    function drawArcs(now: number, from: { x: number; y: number }) {
      if (now - arcsAt > ARC_REFRESH_MS) {
        arcsAt = now;
        arcs = particles
          .filter(
            (p) =>
              Math.hypot(p.x - from.x, p.y - from.y) < tuning.field * ARC_REACH,
          )
          .map((particle) => ({
            particle,
            points: lightningPath(
              [from.x, from.y],
              [particle.x, particle.y],
              0.22,
              Math.random,
            ),
          }));
      }
      for (const { particle, points } of arcs) {
        const k =
          1 -
          Math.hypot(particle.x - from.x, particle.y - from.y) / tuning.field;
        if (k <= 0) continue;
        line(points, 5, `rgba(146,90,255,${0.14 * k * strength})`);
        line(points, 2.4, `rgba(255,216,0,${0.3 * k * strength})`);
        line(points, 1, `rgba(255,250,220,${0.85 * k * strength})`);
      }
    }

    /** Each particle's halo and dot, warmer while the pointer charges it. */
    function drawParticles() {
      for (const p of particles) {
        dot(
          p.x,
          p.y,
          p.r * (2.2 + p.e * 1.4),
          `rgba(189,164,245,${(0.08 + p.e * 0.14) * strength})`,
        );
        dot(
          p.x,
          p.y,
          p.r * (1 + p.e * 0.4),
          p.e > 0.1
            ? `rgba(255,236,140,${(0.6 + p.e * 0.4) * strength})`
            : `rgba(214,198,255,${0.6 * strength})`,
        );
      }
    }

    function drawLightning(now: number) {
      if (now > nextStrike) {
        strike();
        nextStrike = now + nextStrikeDelay(scene, Math.random);
      }
      for (let i = bolts.length - 1; i >= 0; i -= 1) {
        const bolt = bolts[i]!;
        const age = (now - bolt.born) / bolt.life;
        if (age >= 1) {
          bolts.splice(i, 1);
          continue;
        }
        const flicker =
          age < 0.12 ? 1 : (1 - age) * (0.45 + Math.random() * 0.55);
        const alpha = flicker * bolt.strength;
        if (age < 0.12 && tuning.flash) {
          ctx.fillStyle = `rgba(255,216,0,${0.02 * alpha})`;
          ctx.fillRect(0, 0, width, height);
        }
        for (const path of bolt.paths) {
          line(path.points, 12 * path.width, `rgba(146,90,255,${0.1 * alpha})`);
          line(path.points, 5 * path.width, `rgba(255,216,0,${0.32 * alpha})`);
          line(
            path.points,
            1.6 * path.width,
            `rgba(255,250,215,${0.95 * alpha})`,
          );
        }
      }
    }

    function drawSparks(now: number) {
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i]!;
        spark.x += spark.vx;
        spark.y += spark.vy;
        if (spark.ambient) {
          if (spark.y < -10) {
            spark.y = height + 10;
            spark.x = Math.random() * width;
          }
          const twinkle = 0.25 + 0.35 * Math.abs(Math.sin(now / 600 + i));
          dot(spark.x, spark.y, 1.3, `rgba(255,226,110,${twinkle * strength})`);
          continue;
        }
        spark.vy += 0.08;
        spark.life -= 0.03;
        if (spark.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        dot(
          spark.x,
          spark.y,
          1.8 * spark.life + 0.4,
          `rgba(255,240,170,${spark.life * spark.strength})`,
        );
      }
    }

    function draw(now: number) {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      drawConstellation(now);
      drawLightning(now);
      drawSparks(now);
      ctx.globalCompositeOperation = "source-over";
      frame = requestAnimationFrame(draw);
    }

    function start() {
      if (running || document.hidden) return;
      running = true;
      frame = requestAnimationFrame(draw);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(frame);
    }

    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    function onPointerMove(event: PointerEvent | MouseEvent) {
      pointer = { x: event.clientX, y: event.clientY };
    }

    function onPointerLeave() {
      pointer = null;
    }

    function onPointerDown(event: PointerEvent | MouseEvent) {
      if (isEmptyBackground(event.target)) strike(event.clientX, event.clientY);
    }

    resize();
    seedAmbient();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave,
      );
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [canvasRef, scene]);
}

/**
 * The decorative layer behind the sign-in (MR2-07, MR2-08): the drifting
 * aurora, the grain, the cursor glow and the living electric constellation
 * with its lightning and sparks. Hidden from assistive technology and the
 * pointer; rendered only while motion is on. The internal pages do not load
 * it: it cost frames behind dense tables. The reduced "workspace" scene stays
 * so that the PM can bring it back by rendering it in the portal layout.
 */
export function Atmosphere({
  scene = "workspace",
}: {
  scene?: AtmosphereScene;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  useConstellation(canvasRef, scene);
  useCursorGlow(glowRef);

  return (
    <div
      aria-hidden="true"
      data-atmosphere=""
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        data-aurora=""
        className="animate-aurora-drift absolute -inset-1/4 bg-(image:--gradient-aurora)"
      />
      <div
        className="absolute inset-0 opacity-[.07] mix-blend-overlay"
        style={{ backgroundImage: GRAIN }}
      />
      <div
        ref={glowRef}
        data-cursor-glow=""
        className="pointer-events-none absolute top-0 left-0 size-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(255,216,0,.07),rgba(146,90,255,.05)_45%,transparent)] will-change-transform [@media(hover:none)]:hidden"
        style={{ transform: "translate3d(-999px, -999px, 0)" }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full mix-blend-screen"
      />
    </div>
  );
}
