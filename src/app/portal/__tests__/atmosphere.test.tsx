import { render } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type AtmosphereModule = { Atmosphere: ComponentType };
type BudgetModule = {
  constellationBudget: (screen: {
    width: number;
    height: number;
    devicePixelRatio: number;
    scene?: "workspace" | "login";
  }) => { particles: number; pixelRatio: number };
};

// Loaded through a glob so a missing module fails on an assertion (Red).
const modules = import.meta.glob<AtmosphereModule>(
  "../atmosphere/atmosphere.tsx",
);
const budgets = import.meta.glob<BudgetModule>(
  "../atmosphere/constellation-budget.ts",
);

async function load(): Promise<AtmosphereModule> {
  const entry = modules["../atmosphere/atmosphere.tsx"];
  expect(entry, "the atmosphere module must exist").toBeDefined();
  return entry!();
}

async function loadBudget(): Promise<BudgetModule> {
  const entry = budgets["../atmosphere/constellation-budget.ts"];
  expect(entry, "the constellation budget module must exist").toBeDefined();
  return entry!();
}

let frames: FrameRequestCallback[];
let hidden: boolean;

beforeEach(() => {
  frames = [];
  hidden = false;
  // jsdom has no canvas drawing or animation frames: both are browser APIs.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy({}, { get: () => () => undefined }) as CanvasRenderingContext2D,
  );
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((callback: FrameRequestCallback) => frames.push(callback)),
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hidden,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Runs the frames scheduled so far, as the browser would on one tick. */
function tick() {
  const pending = frames;
  frames = [];
  for (const frame of pending) frame(performance.now());
}

describe("MR2-07 decorative atmosphere layer", () => {
  it("sits behind the content, hidden from assistive technology and from the pointer", async () => {
    const { Atmosphere } = await load();
    const { container } = render(<Atmosphere />);

    const layer = container.firstElementChild;
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer).toHaveClass("pointer-events-none", "fixed", "-z-10");
    expect(layer?.querySelector("canvas")).not.toBeNull();
  });

  it.each([
    [{ width: 3840, height: 2160, devicePixelRatio: 3 }],
    [{ width: 7680, height: 4320, devicePixelRatio: 4 }],
  ])(
    "draws at most 44 particles at a pixel ratio of at most 2 on %o",
    async (screen) => {
      const { constellationBudget } = await loadBudget();
      const budget = constellationBudget(screen);
      expect(budget.particles).toBeLessThanOrEqual(44);
      expect(budget.pixelRatio).toBe(2);
    },
  );

  it("MR2-08 draws the login denser, up to 44 particles, one per 24 000 px²", async () => {
    const { constellationBudget } = await loadBudget();
    expect(
      constellationBudget({
        width: 1280,
        height: 900,
        devicePixelRatio: 1,
        scene: "login",
      }).particles,
    ).toBe(44);
    expect(
      constellationBudget({
        width: 900,
        height: 600,
        devicePixelRatio: 1,
        scene: "login",
      }).particles,
    ).toBe(23);
  });

  it("keeps a small phone screen at the minimum of 18 particles", async () => {
    const { constellationBudget } = await loadBudget();
    expect(
      constellationBudget({ width: 390, height: 844, devicePixelRatio: 3 }),
    ).toEqual({ particles: 18, pixelRatio: 2 });
  });

  it("stops drawing frames while the page is hidden and resumes when it is visible", async () => {
    const { Atmosphere } = await load();
    render(<Atmosphere />);
    tick();
    expect(frames.length).toBeGreaterThan(0);

    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    tick();
    expect(frames).toHaveLength(0);

    hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames.length).toBeGreaterThan(0);
  });
  it("drifts the aurora and adds a cursor glow, both hidden from assistive technology", async () => {
    const { Atmosphere } = await load();
    const { container } = render(<Atmosphere />);
    const layer = container.firstElementChild!;

    expect(layer.querySelector("[data-aurora]")).toHaveClass(
      "animate-aurora-drift",
    );
    const glow = layer.querySelector<HTMLElement>("[data-cursor-glow]");
    expect(glow).not.toBeNull();
    expect(glow).toHaveClass("pointer-events-none");
  });

  it("moves the cursor glow to the pointer on the next frame", async () => {
    const { Atmosphere } = await load();
    const { container } = render(<Atmosphere />);
    const glow = container.querySelector<HTMLElement>("[data-cursor-glow]")!;

    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 300, clientY: 200 }),
    );
    tick();

    // The 560 px glow is centred on the pointer.
    expect(glow.style.transform).toBe("translate3d(20px, -80px, 0)");
  });
});
