import { describe, expect, it } from "vitest";

import { formatRecifeDate, formatRecifeDateTime } from "./format-recife";

describe("F04 / US-002 Recife date formatting", () => {
  it("formats an instant as date and time in America/Recife", () => {
    expect(formatRecifeDateTime(Date.parse("2026-11-30T17:00:00Z"))).toBe(
      "30/11/2026 às 14:00",
    );
  });

  it("formats the Recife calendar day of an instant", () => {
    // Midnight in Recife is 03:00 UTC.
    expect(formatRecifeDate(Date.parse("2026-11-20T03:00:00Z"))).toBe(
      "20/11/2026",
    );
  });
});
