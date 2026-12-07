// @vitest-environment node

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("MR2-02 display typeface served by the portal", () => {
  it("loads Bricolage Grotesque from the portal's own bundle, like Inter and Manrope", () => {
    expect(read("src/main.tsx")).toContain(
      'import "@fontsource-variable/bricolage-grotesque";',
    );
  });

  it("uses the display face for headings, with Manrope and the system sans as fallbacks", () => {
    expect(read("src/shared/styles/globals.css")).toMatch(
      /--font-display:\s*"Bricolage Grotesque Variable",\s*"Manrope Variable",\s*system-ui,\s*sans-serif;/,
    );
  });

  it("requests no font from another origin", () => {
    for (const path of ["index.html", "src/shared/styles/globals.css"])
      expect(read(path)).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});

describe("MR2-04 brand motion keyframes", () => {
  it("defines the pulse, shimmer and breathe animations with the prototype timings", () => {
    const css = read("src/shared/styles/globals.css");
    expect(css).toMatch(/--animate-brand-pulse:\s*brand-pulse 2\.6s/);
    expect(css).toMatch(/--animate-brand-shimmer:\s*brand-shimmer 9s/);
    expect(css).toMatch(/--animate-brand-breathe:\s*brand-breathe 2\.6s/);
    for (const name of ["brand-pulse", "brand-shimmer", "brand-breathe"])
      expect(css).toContain(`@keyframes ${name}`);
  });
});

describe("MR2-06 motion switched off by the html.rm class", () => {
  it("does not switch motion off from the system reduced-motion preference", () => {
    const css = read("src/shared/styles/globals.css");
    expect(css).not.toMatch(/prefers-reduced-motion/);
  });

  it("turns off animations and transitions under html.rm", () => {
    const css = read("src/shared/styles/globals.css");
    expect(css).toMatch(
      /html\.rm \*,\s*html\.rm \*::before,\s*html\.rm \*::after\s*\{[^}]*animation-duration: 0\.01ms !important;[^}]*transition-duration: 0\.01ms !important;/,
    );
  });
});

describe("MR2-08 delivery-truck motion (DESIGN.md §7)", () => {
  it("drives for 2100 ms with in-out-cubic, bobs, spins its wheels and flickers its seam", () => {
    const css = read("src/shared/styles/globals.css");
    expect(css).toMatch(
      /--animate-truck-drive:\s*truck-drive 2100ms var\(--ease-in-out-cubic\) both;/,
    );
    expect(css).toMatch(
      /--animate-truck-reveal:\s*truck-reveal 2100ms var\(--ease-in-out-cubic\) both;/,
    );
    expect(css).toMatch(/--animate-truck-bob:\s*truck-bob [^;]*infinite/);
    expect(css).toMatch(
      /--animate-wheel-spin:\s*wheel-spin 0\.28s linear infinite;/,
    );
    expect(css).toMatch(
      /--animate-seam-flicker:\s*seam-flicker 90ms steps\(1\) infinite;/,
    );
    expect(css).toMatch(/@keyframes truck-bob[^}]*1\.4px/);
    expect(css).toMatch(
      /@keyframes truck-reveal[^@]*clip-path:\s*inset\(0 0 0 100%\)/,
    );
  });
});
