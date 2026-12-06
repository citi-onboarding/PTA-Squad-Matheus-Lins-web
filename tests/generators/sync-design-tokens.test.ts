import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// The web projection of the mobile design tokens (ADR 0001, ADR 0002).
const stylesheet = readFileSync(
  "src/shared/styles/tokens.generated.css",
  "utf8",
);
const themeStart = stylesheet.indexOf("@theme {");
const theme = stylesheet.slice(themeStart, stylesheet.indexOf("}", themeStart));

describe("F04 design token projection", () => {
  it("defines no named spacing in the Tailwind theme, so max-w-sm and max-w-xl keep Tailwind's sizes", () => {
    expect(theme).not.toMatch(/--spacing-[a-z]/);
  });

  it("still exposes every spacing token as a CSS variable", () => {
    const snapshot = JSON.parse(
      readFileSync("src/shared/styles/tokens.snapshot.json", "utf8"),
    ) as { spacing: Record<string, string> };

    for (const [name, value] of Object.entries(snapshot.spacing))
      expect(stylesheet).toContain(`--space-${name}: ${value};`);
  });

  it("matches the pinned mobile snapshot and its generator", () => {
    expect(() =>
      execFileSync("node", ["scripts/sync-design-tokens.mjs", "--check"], {
        stdio: "pipe",
      }),
    ).not.toThrow();
  });
});

// Midnight Radiance 2 base (MR2-01): the v2 groups reach the portal by name,
// and the v1 tokens keep their names and values (ADR 0001, ADR 0003).
const rootStart = stylesheet.indexOf(":root {");
const root = stylesheet.slice(rootStart, stylesheet.indexOf("}", rootStart));
type Leaves = Record<string, unknown>;
function leaves(value: unknown, path = ""): [string, unknown][] {
  if (value === null || typeof value !== "object") return [[path, value]];
  return Object.entries(value as Leaves).flatMap(([key, child]) =>
    leaves(child, path ? `${path}.${key}` : key),
  );
}

describe("MR2-01 v2 design tokens from the canonical source", () => {
  it("projects the v2 elevation, text glow, blur, and easing groups into the theme", () => {
    for (const property of [
      "--shadow-card:",
      "--shadow-floating:",
      "--shadow-toast:",
      "--shadow-glow-primary-hover:",
      "--shadow-glow-nav-active:",
      "--shadow-glow-credit:",
      "--text-shadow-glow-value:",
      "--blur-glass: 14px;",
      "--blur-chrome: 18px;",
      "--blur-overlay: 8px;",
      "--ease-standard: cubic-bezier(.2, .8, .2, 1);",
      "--ease-in-out-cubic: cubic-bezier(.65, 0, .35, 1);",
    ])
      expect(theme).toContain(property);
  });

  it("projects the v2 colours, radii, type, and motion roles under new names", () => {
    for (const property of [
      "--color-glass-strong: #291256F5;",
      "--color-hairline: #BDA4F524;",
      "--color-primary-tint: #FFD8001F;",
      "--color-primary-ring: #FFD80024;",
      "--color-canvas-deep: #0D041B;",
      "--color-role-manager: #FFD800;",
      "--radius-control-v2: 14px;",
      "--radius-card-v2: 28px;",
      "--radius-dialog-v2: 24px;",
      "--radius-button: 999px;",
      "--radius-card-compact: 20px;",
      "--text-display: 32px;",
      "--text-eyebrow: 11px;",
      "--text-kpi-value: 26px;",
      "--duration-enter: 650ms;",
      "--duration-dialog: 300ms;",
    ])
      expect(theme).toContain(property);
  });

  it("projects the gradients and motion delays as plain custom properties", () => {
    expect(root).toMatch(/--gradient-glass: linear-gradient\(160deg/);
    expect(root).toMatch(/--gradient-energy-fill: linear-gradient\(90deg/);
    expect(root).toContain("--delay-data-grow: 300ms;");
    expect(theme).not.toContain("--gradient-");
  });

  it("keeps every v1 token with its name and value", () => {
    const v1 = JSON.parse(
      readFileSync("tests/generators/fixtures/tokens-v1.snapshot.json", "utf8"),
    ) as unknown;
    const current = new Map(
      leaves(
        JSON.parse(
          readFileSync("src/shared/styles/tokens.snapshot.json", "utf8"),
        ) as unknown,
      ),
    );
    const changed = leaves(v1).filter(
      ([path, value]) => current.get(path) !== value,
    );
    expect(changed).toEqual([]);
    expect(current.get("colors.glass-strong")).toBe("#291256F5");
  });
});
