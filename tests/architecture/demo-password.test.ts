// @vitest-environment node

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// MR2-10: the portal never reads a password from its configuration. Every
// `VITE_*` value is public (AGENTS.md), so the presenter types the password.

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)
      ? [path.replaceAll("\\", "/")]
      : [];
  });
}

describe("MR2-10 no password in the portal configuration", () => {
  it("finds no module that reads a password from a VITE_* value", () => {
    const readers = sourceFiles("src").filter((path) =>
      /VITE_\w*(PASSWORD|SENHA|SECRET)/i.test(readFileSync(path, "utf8")),
    );
    expect(readers).toEqual([]);
  });
});
