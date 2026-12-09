import type { AtmosphereScene } from "./constellation-budget";

/** A canvas point in CSS pixels. */
export type Point = readonly [number, number];

/** One constellation particle: position, velocity, base drift, radius, glow. */
export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bx: number;
  by: number;
  r: number;
  e: number;
};

/** A lightning bolt: its main path and branches, and how long it lives. */
export type Bolt = {
  paths: { points: Point[]; width: number }[];
  life: number;
};

/**
 * Per-scene values of the living atmosphere (DESIGN.md v2 §6): the pointer
 * field radius, the drawing strength, the strike interval, the sparks per
 * strike, and whether a strike flashes the screen.
 */
export const SCENE_TUNING: Record<
  AtmosphereScene,
  {
    field: number;
    strength: number;
    strikeMin: number;
    strikeMax: number;
    sparks: number;
    flash: boolean;
  }
> = {
  login: {
    field: 230,
    strength: 1,
    strikeMin: 4200,
    strikeMax: 7500,
    sparks: 9,
    flash: true,
  },
  workspace: {
    field: 180,
    strength: 0.55,
    strikeMin: 14000,
    strikeMax: 23000,
    sparks: 4,
    flash: false,
  },
};

/** Lightning strength per scene: the workspace strikes at 42 %. */
export const BOLT_STRENGTH: Record<AtmosphereScene, number> = {
  login: 1,
  workspace: 0.42,
};

/** Tiny yellow points that rise slowly behind everything. */
export const AMBIENT_SPARKS = 14;

const REPEL_FORCE = 0.016;
const DAMPING = 0.985;
const DRIFT_RETURN = 0.02;
const GLOW_EASE = 0.15;
const EDGE = 8;

/** A particle with a radius of 1.5 to 4.4 px and 0.015 to 0.04 px per frame. */
export function createParticle(
  width: number,
  height: number,
  random: () => number,
): Particle {
  const size = random();
  const r =
    size < 0.18
      ? 3.6 + random() * 0.8
      : size < 0.55
        ? 2.3 + random()
        : 1.5 + random() * 0.6;
  const angle = random() * Math.PI * 2;
  const speed = 0.015 + random() * 0.025;
  const vx = Math.cos(angle) * speed;
  const vy = Math.sin(angle) * speed;
  return {
    x: random() * width,
    y: random() * height,
    vx,
    vy,
    bx: vx,
    by: vy,
    r,
    e: 0,
  };
}

/**
 * Advances a particle one frame: repelled inside the pointer field, eased
 * back to its drift with damping, bounced off the edges, and brightened in
 * proportion to its closeness to the pointer.
 */
export function stepParticle(
  particle: Particle,
  pointer: { x: number; y: number } | null,
  field: number,
  width: number,
  height: number,
) {
  const p = particle;
  let target = 0;
  if (pointer) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const distance = Math.hypot(dx, dy);
    if (distance < field && distance > 0) {
      const force = 1 - distance / field;
      const mass = 6 / (p.r + 2);
      p.vx += (dx / distance) * force * REPEL_FORCE * mass;
      p.vy += (dy / distance) * force * REPEL_FORCE * mass;
      target = force;
    }
  }
  p.vx = (p.vx + (p.bx - p.vx) * DRIFT_RETURN) * DAMPING;
  p.vy = (p.vy + (p.by - p.vy) * DRIFT_RETURN) * DAMPING;
  p.x += p.vx;
  p.y += p.vy;

  if (p.x < EDGE) {
    p.x = EDGE;
    p.vx = Math.abs(p.vx);
    p.bx = Math.abs(p.bx);
  } else if (p.x > width - EDGE) {
    p.x = width - EDGE;
    p.vx = -Math.abs(p.vx);
    p.bx = -Math.abs(p.bx);
  }
  if (p.y < EDGE) {
    p.y = EDGE;
    p.vy = Math.abs(p.vy);
    p.by = Math.abs(p.by);
  } else if (p.y > height - EDGE) {
    p.y = height - EDGE;
    p.vy = -Math.abs(p.vy);
    p.by = -Math.abs(p.by);
  }

  p.e += (target - p.e) * GLOW_EASE;
}

/** Milliseconds until the next automatic strike in a scene. */
export function nextStrikeDelay(scene: AtmosphereScene, random: () => number) {
  const { strikeMin, strikeMax } = SCENE_TUNING[scene];
  return strikeMin + random() * (strikeMax - strikeMin);
}

/**
 * A jagged path by midpoint displacement: 6 subdivisions, the displacement
 * starting at `roughness` of the length and decaying by 0.55 each time.
 */
export function lightningPath(
  from: Point,
  to: Point,
  roughness: number,
  random: () => number,
): Point[] {
  let points: Point[] = [from, to];
  let displacement = Math.hypot(to[0] - from[0], to[1] - from[1]) * roughness;
  for (let level = 0; level < 6; level += 1) {
    const next: Point[] = [points[0]!];
    for (let i = 0; i < points.length - 1; i += 1) {
      const [ax, ay] = points[i]!;
      const [bx, by] = points[i + 1]!;
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const offset = (random() - 0.5) * displacement;
      next.push(
        [
          (ax + bx) / 2 + (-(by - ay) / length) * offset,
          (ay + by) / 2 + ((bx - ax) / length) * offset,
        ],
        points[i + 1]!,
      );
    }
    points = next;
    displacement *= 0.55;
  }
  return points;
}

/**
 * A bolt from `from` to `to`: the main path at width 1, and branches (18 %
 * chance every few segments, 0.35 to 0.95 rad off, 12 to 37 % of the length)
 * at width 0.55. It lives 420 to 680 ms.
 */
export function createBolt(
  from: Point,
  to: Point,
  strength: number,
  random: () => number,
): Bolt & { strength: number } {
  const main = lightningPath(from, to, 0.22, random);
  const paths = [{ points: main, width: 1 }];
  const heading = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (let i = 8; i < main.length - 8; i += 6) {
    if (random() >= 0.18) continue;
    const [x, y] = main[i]!;
    const side = random() < 0.5 ? -1 : 1;
    const angle = heading + side * (0.35 + random() * 0.6);
    const reach = length * (0.12 + random() * 0.25);
    paths.push({
      points: lightningPath(
        [x, y],
        [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach],
        0.3,
        random,
      ),
      width: 0.55,
    });
  }
  return { paths, life: 420 + random() * 260, strength };
}

/** What a click must not land on for it to send a strike. */
const NOT_BACKGROUND = [
  "input",
  "button",
  "select",
  "textarea",
  "a",
  "label",
  "form",
  "table",
  "nav",
  "summary",
  "li",
  "[role]",
  "[contenteditable]",
  "[data-glass]",
  "[class*='backdrop-blur']",
].join(",");

/** True only for empty background: never a control, card, table, form or menu. */
export function isEmptyBackground(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return target.closest(NOT_BACKGROUND) === null;
}
