import { describe, expect, it } from "vitest";

// MR2-07 and MR2-08: the living atmosphere's arithmetic (DESIGN.md v2 §6).
// The canvas strokes are visual; what the specification fixes is tested here.

type Scene = "workspace" | "login";
type Point = readonly [number, number];
type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bx: number;
  by: number;
  r: number;
  e: number;
};
type PhysicsModule = {
  SCENE_TUNING: Record<
    Scene,
    {
      field: number;
      strength: number;
      strikeMin: number;
      strikeMax: number;
      sparks: number;
      flash: boolean;
    }
  >;
  AMBIENT_SPARKS: number;
  createParticle: (
    width: number,
    height: number,
    random: () => number,
  ) => Particle;
  stepParticle: (
    particle: Particle,
    pointer: { x: number; y: number } | null,
    field: number,
    width: number,
    height: number,
  ) => void;
  nextStrikeDelay: (scene: Scene, random: () => number) => number;
  lightningPath: (
    from: Point,
    to: Point,
    roughness: number,
    random: () => number,
  ) => Point[];
  createBolt: (
    from: Point,
    to: Point,
    strength: number,
    random: () => number,
  ) => { paths: { points: Point[]; width: number }[]; life: number };
  isEmptyBackground: (target: EventTarget | null) => boolean;
};

// Loaded through a glob so a missing module fails on an assertion (Red).
const modules = import.meta.glob<PhysicsModule>(
  "../atmosphere/atmosphere-physics.ts",
);

async function load(): Promise<PhysicsModule> {
  const entry = modules["../atmosphere/atmosphere-physics.ts"];
  expect(entry, "the atmosphere physics module must exist").toBeDefined();
  return entry!();
}

/** A repeatable random source, so every case is deterministic. */
function seeded(seed = 7) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const always = (value: number) => () => value;

describe("MR2-07 living atmosphere arithmetic", () => {
  it("tunes the sign-in at full strength and the workspace reduced", async () => {
    const { SCENE_TUNING, AMBIENT_SPARKS } = await load();
    expect(SCENE_TUNING.login).toEqual({
      field: 230,
      strength: 1,
      strikeMin: 4200,
      strikeMax: 7500,
      sparks: 9,
      flash: true,
    });
    expect(SCENE_TUNING.workspace).toEqual({
      field: 180,
      strength: 0.55,
      strikeMin: 14000,
      strikeMax: 23000,
      sparks: 4,
      flash: false,
    });
    expect(AMBIENT_SPARKS).toBe(14);
  });

  it.each([0, 0.5, 0.999])(
    "creates particles of 1.5 to 4.4 px moving 0.015 to 0.04 px per frame (random %s)",
    async (value) => {
      const { createParticle } = await load();
      const particle = createParticle(1000, 800, always(value));
      expect(particle.r).toBeGreaterThanOrEqual(1.5);
      expect(particle.r).toBeLessThanOrEqual(4.4);
      const speed = Math.hypot(particle.vx, particle.vy);
      expect(speed).toBeGreaterThanOrEqual(0.015 - 1e-9);
      expect(speed).toBeLessThanOrEqual(0.04 + 1e-9);
      expect(particle.e).toBe(0);
    },
  );

  it("pushes a particle away from the pointer and brightens it", async () => {
    const { stepParticle } = await load();
    const particle: Particle = {
      x: 500,
      y: 400,
      vx: 0,
      vy: 0,
      bx: 0,
      by: 0,
      r: 2,
      e: 0,
    };
    stepParticle(particle, { x: 450, y: 400 }, 230, 1000, 800);
    expect(particle.vx).toBeGreaterThan(0);
    expect(particle.x).toBeGreaterThan(500);
    expect(particle.e).toBeGreaterThan(0);
  });

  it("leaves a particle outside the field alone and lets its glow fade", async () => {
    const { stepParticle } = await load();
    const particle: Particle = {
      x: 500,
      y: 400,
      vx: 0,
      vy: 0,
      bx: 0,
      by: 0,
      r: 2,
      e: 0.8,
    };
    stepParticle(particle, { x: 100, y: 100 }, 230, 1000, 800);
    expect(particle.vx).toBe(0);
    expect(particle.e).toBeLessThan(0.8);
    stepParticle(particle, null, 230, 1000, 800);
    expect(particle.e).toBeLessThan(0.7);
  });

  it("bounces a particle off the screen edges", async () => {
    const { stepParticle } = await load();
    const particle: Particle = {
      x: 2,
      y: 798,
      vx: -0.03,
      vy: 0.03,
      bx: -0.03,
      by: 0.03,
      r: 2,
      e: 0,
    };
    stepParticle(particle, null, 230, 1000, 800);
    expect(particle.x).toBeGreaterThanOrEqual(0);
    expect(particle.y).toBeLessThanOrEqual(800);
    expect(particle.vx).toBeGreaterThan(0);
    expect(particle.vy).toBeLessThan(0);
  });

  it.each<[Scene, number, number]>([
    ["login", 4200, 7500],
    ["workspace", 14000, 23000],
  ])(
    "schedules the next %s strike between %i and %i ms",
    async (scene, min, max) => {
      const { nextStrikeDelay } = await load();
      expect(nextStrikeDelay(scene, always(0))).toBe(min);
      expect(nextStrikeDelay(scene, always(0.999999))).toBeCloseTo(max, -1);
    },
  );

  it("draws a bolt as a 6-subdivision path that keeps its endpoints", async () => {
    const { lightningPath } = await load();
    const path = lightningPath([0, 0], [0, 400], 0.22, seeded());
    expect(path).toHaveLength(65);
    expect(path[0]).toEqual([0, 0]);
    expect(path.at(-1)).toEqual([0, 400]);
    expect(path.some(([x]) => x !== 0)).toBe(true);
  });

  it("gives each bolt a main path, possible branches and a 420 to 680 ms life", async () => {
    const { createBolt } = await load();
    for (const value of [0, 0.5, 0.999]) {
      const bolt = createBolt([100, -10], [300, 500], 1, always(value));
      expect(bolt.life).toBeGreaterThanOrEqual(420);
      expect(bolt.life).toBeLessThanOrEqual(680);
      expect(bolt.paths[0]!.width).toBe(1);
    }
    const branched = createBolt([100, -10], [300, 500], 1, always(0.1));
    expect(branched.paths.length).toBeGreaterThan(1);
    expect(branched.paths.slice(1).every((path) => path.width < 1)).toBe(true);
  });

  it("treats only empty background as a strike target", async () => {
    const { isEmptyBackground } = await load();
    document.body.innerHTML = `
      <main id="empty"><div id="blank"></div>
        <form><input id="field" /></form>
        <button id="action">Entrar</button>
        <a id="link" href="/x">x</a>
        <section data-glass id="card"><p id="inside">x</p></section>
        <table><tbody><tr><td id="cell">x</td></tr></tbody></table>
        <nav><span id="menu">x</span></nav>
      </main>`;
    const byId = (id: string) => document.getElementById(id);
    expect(isEmptyBackground(byId("empty"))).toBe(true);
    expect(isEmptyBackground(byId("blank"))).toBe(true);
    for (const id of ["field", "action", "link", "inside", "cell", "menu"])
      expect(isEmptyBackground(byId(id)), id).toBe(false);
    expect(isEmptyBackground(null)).toBe(false);
    document.body.innerHTML = "";
  });
});
