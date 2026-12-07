/** Where the constellation draws: the sign-in is denser than the workspace. */
export type AtmosphereScene = "workspace" | "login";

type Screen = {
  width: number;
  height: number;
  devicePixelRatio: number;
  scene?: AtmosphereScene;
};

/** Square CSS pixels per particle, and the particle ceiling, per scene. */
const SCENES: Record<AtmosphereScene, { area: number; max: number }> = {
  workspace: { area: 60_000, max: 30 },
  login: { area: 24_000, max: 44 },
};

/** Every scene keeps at least this many particles. */
const MIN_PARTICLES = 18;

/**
 * The constellation's cost for a screen (MR2-07, MR2-08, DESIGN.md
 * "Performance budget"): 18 to 30 particles in the workspace, 18 to 44 on the
 * sign-in, and a device pixel ratio capped at 2.
 */
export function constellationBudget(screen: Screen) {
  const { area, max } = SCENES[screen.scene ?? "workspace"];
  const particles = Math.min(
    max,
    Math.max(MIN_PARTICLES, Math.round((screen.width * screen.height) / area)),
  );
  return { particles, pixelRatio: Math.min(2, screen.devicePixelRatio) };
}
