import { describe, expect, it } from "vitest";

import {
  averageOfYear,
  axisLabel,
  barName,
  calendarYear,
  isMonth,
  lastYearText,
  lastMonthWithRevenue,
  monthLabel,
  monthTitle,
  semesterOf,
  semestersOf,
  semesterTitle,
  shortReais,
  standingBars,
  valueTicks,
  yearOf,
  yearsOf,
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

describe("F15 / US-015 years and months of the calendar", () => {
  it.each([
    ["2025-01", "2025"],
    ["2026-12", "2026"],
  ])("puts %s in the year %s", (month, year) => {
    expect(yearOf(month)).toBe(year);
  });

  it("lists each year of the history once, oldest first", () => {
    expect(yearsOf(["2024-07", "2024-12", "2025-01", "2026-03"])).toEqual([
      "2024",
      "2025",
      "2026",
    ]);
    expect(yearsOf([])).toEqual([]);
  });

  it("gives the twelve months of a year, capitalized, with the listed totals", () => {
    const year = calendarYear("2026", [
      { month: "2025-12", totalCents: 500 },
      { month: "2026-01", totalCents: 100 },
      { month: "2026-02", totalCents: 0 },
      { month: "2026-03", totalCents: 1_100 },
    ]);

    expect(year).toHaveLength(12);
    expect(year.map((each) => each.name)).toEqual([
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ]);
    expect(year[0]).toMatchObject({ month: "2026-01", totalCents: 100 });
    expect(year[1]).toMatchObject({ month: "2026-02", totalCents: 0 });
    expect(year[3]).toEqual({
      month: "2026-04",
      name: "Abril",
      totalCents: undefined,
      versusAverage: undefined,
      lastYear: undefined,
    });
    expect(year[11]?.month).toBe("2026-12");
  });

  it("compares each listed month with the average of the year's listed months", () => {
    // 100 + 0 + 1.100 = 1.200 over 3 months: the average is 400.
    const year = calendarYear("2026", [
      { month: "2025-12", totalCents: 999_999 },
      { month: "2026-01", totalCents: 100 },
      { month: "2026-02", totalCents: 0 },
      { month: "2026-03", totalCents: 1_100 },
    ]);

    expect(year.slice(0, 4).map((each) => each.versusAverage)).toEqual([
      "below",
      "below",
      "above",
      undefined,
    ]);
  });

  it("puts a month equal to the average within it, without rounding", () => {
    // 1 + 2 = 3 over 2 months: an average of 1,5 cents that rounding would
    // turn into 1 or 2.
    expect(
      calendarYear("2026", [
        { month: "2026-01", totalCents: 1 },
        { month: "2026-02", totalCents: 2 },
      ])
        .slice(0, 2)
        .map((each) => each.versusAverage),
    ).toEqual(["below", "above"]);
    expect(
      calendarYear("2026", [
        { month: "2026-01", totalCents: 400 },
        { month: "2026-02", totalCents: 300 },
        { month: "2026-03", totalCents: 500 },
      ])[0]?.versusAverage,
    ).toBe("within");
  });

  it("puts a year's only listed month within the average", () => {
    const year = calendarYear("2024", [
      { month: "2024-12", totalCents: 1_200 },
      { month: "2025-01", totalCents: 100 },
    ]);

    expect(year.slice(0, 11).map((each) => each.totalCents)).toEqual(
      Array.from({ length: 11 }, () => undefined),
    );
    expect(year[11]).toEqual({
      month: "2024-12",
      name: "Dezembro",
      totalCents: 1_200,
      versusAverage: "within",
      lastYear: { kind: "no-data", year: "2023" },
    });
  });
});

describe("F15 / US-015 the year's average in the calendar", () => {
  it("is the mean of the year's listed months, other years left out", () => {
    // 100 + 0 + 1.100 = 1.200 over 3 months.
    expect(
      averageOfYear("2026", [
        { month: "2025-12", totalCents: 999_999 },
        { month: "2026-01", totalCents: 100 },
        { month: "2026-02", totalCents: 0 },
        { month: "2026-03", totalCents: 1_100 },
      ]),
    ).toBe(400);
  });

  it("is rounded to the nearest cent", () => {
    // 1 + 2 = 3 over 2 months: 1,5 cents.
    expect(
      averageOfYear("2026", [
        { month: "2026-01", totalCents: 1 },
        { month: "2026-02", totalCents: 2 },
      ]),
    ).toBe(2);
    // 36.845.678 over 12 months: 3.070.473,17 cents.
    expect(
      averageOfYear("2026", [
        ...Array.from({ length: 11 }, (_, index) => ({
          month: `2026-${String(index + 1).padStart(2, "0")}`,
          totalCents: 0,
        })),
        { month: "2026-12", totalCents: 36_845_678 },
      ]),
    ).toBe(3_070_473);
  });

  it("is the only month of a year with one listed month", () => {
    expect(
      averageOfYear("2024", [
        { month: "2024-12", totalCents: 1_200 },
        { month: "2025-01", totalCents: 100 },
      ]),
    ).toBe(1_200);
  });
});

describe("F15 / US-015 the same month of the previous year", () => {
  const history = [
    { month: "2025-03", totalCents: 0 },
    { month: "2025-08", totalCents: 800_000 },
    { month: "2025-12", totalCents: 1_200_000 },
    { month: "2026-03", totalCents: 1_500_000 },
    { month: "2026-08", totalCents: 12_345_678 },
    { month: "2026-12", totalCents: 0 },
  ];

  it("gives the change from the same month of the previous year", () => {
    const august = calendarYear("2026", history)[7]?.lastYear;

    expect(august).toMatchObject({
      kind: "change",
      previousMonth: "2025-08",
      partial: false,
    });
    expect(august?.kind === "change" && august.percent).toBeCloseTo(
      1_443.209_75,
      4,
    );
  });

  it("marks the last listed month, still open, as partial", () => {
    expect(calendarYear("2026", history)[11]?.lastYear).toEqual({
      kind: "change",
      percent: -100,
      previousMonth: "2025-12",
      partial: true,
    });
  });

  it("says when the previous year is not listed", () => {
    expect(calendarYear("2025", history)[7]?.lastYear).toEqual({
      kind: "no-data",
      year: "2024",
    });
  });

  it("says when the same month of the previous year had no revenue", () => {
    expect(calendarYear("2026", history)[2]?.lastYear).toEqual({
      kind: "no-revenue",
      previousMonth: "2025-03",
    });
  });

  it.each([
    [
      {
        kind: "change",
        percent: 1_443.209_75,
        previousMonth: "2025-08",
        partial: false,
      },
      "+1.443,2% vs. ago/2025",
    ],
    [
      {
        kind: "change",
        percent: -100,
        previousMonth: "2025-12",
        partial: true,
      },
      "-100,0% vs. dez/2025 (parcial)",
    ],
    [
      { kind: "change", percent: 0, previousMonth: "2025-05", partial: false },
      "0,0% vs. mai/2025",
    ],
    [{ kind: "no-data", year: "2024" }, "Sem dados de 2024"],
    [
      { kind: "no-revenue", previousMonth: "2025-03" },
      "Sem faturamento em mar/2025",
    ],
  ] as const)("writes %o as %s", (lastYear, text) => {
    expect(spaced(lastYearText(lastYear))).toBe(text);
  });
});
