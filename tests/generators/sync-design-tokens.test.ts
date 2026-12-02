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
