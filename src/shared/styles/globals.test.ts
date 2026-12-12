import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

const globals = readFileSync("src/shared/styles/globals.css", "utf8");
const tokens = readFileSync("src/shared/styles/tokens.generated.css", "utf8");

function luminance(token: string) {
  const hex = tokens.match(
    new RegExp(`--color-${token}: #([a-f0-9]{6});`, "i"),
  )?.[1];
  if (!hex) throw new Error(`Missing color token: ${token}`);

  const channels = [0, 2, 4].map((offset) => {
    const srgb = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

it("F04 / US-004 / RN-08 scrollbar tokens meet contrast and increase it on hover", () => {
  const track = luminance("canvas");
  const thumb = luminance("control-border");
  const hover = luminance("text-secondary");

  expect((thumb + 0.05) / (track + 0.05)).toBeGreaterThanOrEqual(3);
  expect((hover + 0.05) / (track + 0.05)).toBeGreaterThan(
    (thumb + 0.05) / (track + 0.05),
  );
});

it("F04 / US-004 / RN-08 styles the WebKit scrollbar fallback with design tokens", () => {
  expect(globals).toMatch(/::-webkit-scrollbar\s*\{/);
  expect(globals).toMatch(
    /::-webkit-scrollbar-track\s*\{[^}]*var\(--color-canvas\)/,
  );
  expect(globals).toMatch(
    /::-webkit-scrollbar-thumb\s*\{[^}]*var\(--color-control-border\)/,
  );
  expect(globals).toMatch(/::-webkit-scrollbar-thumb\s*\{[^}]*border-radius:/);
  expect(globals).toMatch(
    /::-webkit-scrollbar-thumb:hover\s*\{[^}]*var\(--color-text-secondary\)/,
  );
});
