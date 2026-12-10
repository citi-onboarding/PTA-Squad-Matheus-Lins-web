import { describe, expect, it } from "vitest";

import {
  axisLabel,
  barName,
  isMonth,
  lastMonthWithRevenue,
  monthLabel,
  monthTitle,
  semesterOf,
  semestersOf,
  semesterTitle,
  shortReais,
  standingBars,
  valueTicks,
} from "../lib/month-view";

// F15 (US-015, RN-13): how a `YYYY-MM` month of the API is read and written.

/** `Intl` writes `R$ 1,00` with a no-break space. */
const spaced = (value: string) => value.replace(/\s/g, " ");

describe("F15 / US-015 a month in the address", () => {
  it.each(["2025-01", "2026-08", "2026-12"])("accepts %s", (month) => {
    expect(isMonth(month)).toBe(true);
  });

  it.each(["2026-13", "2026-00", "2026-8", "10/2026", "agosto", "", null])(
    "rejects %s",
    (month) => {
      expect(isMonth(month)).toBe(false);
    },
  );
});

describe("F15 / US-015 month labels", () => {
  it.each([
    ["2025-01", "jan/2025"],
    ["2026-03", "mar/2026"],
    ["2026-08", "ago/2026"],
    ["2026-12", "dez/2026"],
  ])("writes %s as %s in the table", (month, label) => {
    expect(monthLabel(month)).toBe(label);
  });

  it.each([
    ["2025-01", "jan 2025"],
    ["2026-01", "jan 2026"],
    ["2026-02", "fev"],
    ["2026-09", "set"],
  ])("writes %s as %s under its bar", (month, label) => {
    expect(axisLabel(month)).toBe(label);
  });

  it.each([
    ["2026-08", "Agosto de 2026"],
    ["2025-03", "Março de 2025"],
  ])("writes %s as %s in the detail heading", (month, title) => {
    expect(monthTitle(month)).toBe(title);
  });

  it("announces a bar with its month in full and its amount", () => {
    expect(spaced(barName("2026-08", 12_345_678))).toBe(
      "agosto de 2026, R$ 123.456,78",
    );
    expect(spaced(barName("2025-03", 0))).toBe("março de 2025, R$ 0,00");
  });
});

describe("F15 / US-015 the month chosen by default", () => {
  it("is the last month with revenue", () => {
    expect(
      lastMonthWithRevenue([
        { month: "2026-10", totalCents: 500 },
        { month: "2026-11", totalCents: 900 },
        { month: "2026-12", totalCents: 0 },
      ]),
    ).toBe("2026-11");
  });

  it("does not exist when no month has revenue", () => {
    expect(
      lastMonthWithRevenue([
        { month: "2026-11", totalCents: 0 },
        { month: "2026-12", totalCents: 0 },
      ]),
    ).toBeUndefined();
  });
});

describe("F15 / US-015 standing or lying bars", () => {
  it("stands the bars when each gets at least 28 px", () => {
    // 24 × 28 px + 23 gaps of 4 px.
    expect(standingBars(764, 24)).toBe(true);
    expect(standingBars(1000, 24)).toBe(true);
  });

  it("lays the bars down when a bar would be narrower", () => {
    expect(standingBars(763, 24)).toBe(false);
    // 1024 px with 25 months: the case of January 2027.
    expect(standingBars(690, 25)).toBe(false);
  });

  it("lays the bars down before the width is measured", () => {
    expect(standingBars(undefined, 24)).toBe(false);
  });
});

describe("F15 / US-015 value reference lines", () => {
  it("steps by round amounts up to the largest month", () => {
    // R$ 43.800,00 → R$ 10 mil to R$ 50 mil.
    expect(valueTicks(4_380_000, 5)).toEqual([
      1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000,
    ]);
    // R$ 123.456,78 → steps of R$ 25 mil, or R$ 50 mil with 3 lines.
    expect(valueTicks(12_345_678, 5)).toEqual([
      2_500_000, 5_000_000, 7_500_000, 10_000_000, 12_500_000,
    ]);
    expect(valueTicks(12_345_678, 3)).toEqual([
      5_000_000, 10_000_000, 15_000_000,
    ]);
  });

  it("ends on the largest month when it is round", () => {
    expect(valueTicks(5_000_000, 5)).toEqual([
      1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000,
    ]);
  });

  it("draws no line without revenue", () => {
    expect(valueTicks(0, 5)).toEqual([]);
  });

  it.each([
    [1_000_000, "R$ 10 mil"],
    [2_500_000, "R$ 25 mil"],
    [15_000_000, "R$ 150 mil"],
    [150_000_000, "R$ 1,5 mi"],
  ])("writes %i cents as %s", (cents, label) => {
    expect(spaced(shortReais(cents))).toBe(label);
  });
});

describe("F15 / US-015 semesters of the table", () => {
  it.each([
    ["2025-01", "2025-1"],
    ["2025-06", "2025-1"],
    ["2026-07", "2026-2"],
    ["2026-12", "2026-2"],
  ])("puts %s in the semester %s", (month, semester) => {
    expect(semesterOf(month)).toBe(semester);
  });

  it.each([
    ["2026-1", "1º semestre de 2026"],
    ["2026-2", "2º semestre de 2026"],
  ])("titles %s as %s", (semester, title) => {
    expect(semesterTitle(semester)).toBe(title);
  });

  it("lists each semester of the history once, oldest first", () => {
    expect(
      semestersOf(["2025-05", "2025-06", "2025-07", "2025-12", "2026-01"]),
    ).toEqual(["2025-1", "2025-2", "2026-1"]);
    expect(semestersOf([])).toEqual([]);
  });
});
