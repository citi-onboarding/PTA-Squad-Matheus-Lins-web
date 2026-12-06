// @vitest-environment node

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// MR2-10: the presentation password is used only by the local development
// server. Vite replaces `import.meta.env.DEV` with `false` in a production
// build, so the password read behind it is dropped from the built files.

const ROUTE = "src/app/routes/sign-in-route.tsx";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)
      ? [path.replaceAll("\\", "/")]
      : [];
  });
}

describe("MR2-10 presentation password stays out of production builds", () => {
  it("reads the presentation password only behind import.meta.env.DEV", () => {
    expect(readFileSync(ROUTE, "utf8")).toMatch(
      /import\.meta\.env\.DEV\s*\?\s*\(?\s*import\.meta\.env\.VITE_DEMO_PASSWORD/,
    );
  });

  it("reads it nowhere else, not even through the env module", () => {
    const readers = sourceFiles("src").filter((path) =>
      readFileSync(path, "utf8").includes("VITE_DEMO_PASSWORD"),
    );
    expect(readers).toEqual([ROUTE]);
  });
});
