// @vitest-environment node

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("CW-01 pins the canonical mobile token bytes and exposes the approved accent", () => {
  const directory = dirname(fileURLToPath(import.meta.url));
  const source = join(directory, "tokens.snapshot.json");
  const provenance = join(directory, "tokens.provenance.json");
  expect(existsSync(source), "the web build needs a local token snapshot").toBe(
    true,
  );
  expect(
    existsSync(provenance),
    "the snapshot needs its mobile revision and digest",
  ).toBe(true);
  const data = readFileSync(source);
  const { commit, path, sha256 } = JSON.parse(readFileSync(provenance, "utf8"));
  expect(commit).toMatch(/^[a-f0-9]{40}$/);
  expect(path).toBe("src/styles/tokens.json");
  expect(createHash("sha256").update(data).digest("hex")).toBe(sha256);
  expect(JSON.parse(data.toString("utf8")).colors.primary).toBe("#FFD800");
});
