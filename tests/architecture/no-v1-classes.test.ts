// @vitest-environment node

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// MR2-09: no screen keeps a v1-only class that DESIGN.md v2 replaced. A v2
// value whose v1 key already existed carries the `-v2` suffix in the
// generated tokens, so every suffixed token names a v1 class that must go.

const TOKENS = "src/shared/styles/tokens.generated.css";
const UTILITY: Record<string, string> = {
  radius: "rounded",
  text: "text",
  duration: "duration",
  ease: "ease",
};

/** The v1 utilities replaced by a `-v2` token, e.g. `rounded-card`. */
function replacedClasses() {
  const css = readFileSync(TOKENS, "utf8");
  const names = [
    ...css.matchAll(/--(radius|text|duration|ease)-([a-z-]+?)-v2:/g),
  ].map(([, group, name]) => `${UTILITY[group!]}-${name}`);
  return [...new Set(names)];
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return name === "__tests__" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)
      ? [path.replaceAll("\\", "/")]
      : [];
  });
}

describe("MR2-09 existing screens use v2 classes only", () => {
  it("knows which v1 classes the v2 tokens replaced", () => {
    expect(replacedClasses()).toEqual(
      expect.arrayContaining([
        "rounded-control",
        "rounded-card",
        "rounded-dialog",
        "text-section-title",
      ]),
    );
  });

  it("finds no replaced v1 class in any screen or shared component", () => {
    const classes = replacedClasses();
    const found = sourceFiles("src").flatMap((path) => {
      const source = readFileSync(path, "utf8");
      return classes
        .filter((name) =>
          new RegExp(String.raw`(?<![\w-])${name}(?![\w-])`).test(source),
        )
        .map((name) => `${path}: ${name}`);
    });
    expect(found).toEqual([]);
  });
});
