import { describe, expect, it } from "vitest";

import {
  contractStatusLabel,
  contractStatusTone,
  formatCalendarDate,
} from "../lib/contract-view";

describe("F21 / US-021 contract view", () => {
  it.each([
    ["2026-12-15", "15/12/2026"],
    ["2027-01-01", "01/01/2027"],
    ["2028-02-29", "29/02/2028"],
  ])("shows the calendar date %s as %s", (date, shown) => {
    expect(formatCalendarDate(date)).toBe(shown);
  });

  it("keeps the calendar day whatever the timezone (no Date parsing)", () => {
    // In UTC−3, new Date("2026-12-01") is 30/11/2026 21:00 local time.
    expect(formatCalendarDate("2026-12-01")).toBe("01/12/2026");
  });

  it.each([
    ["ON_TIME", "Em dia"],
    ["NOTICE_DUE", "Avisar até 20/12/2026"],
    ["NOTICE_OVERDUE", "Prazo de aviso vencido"],
    ["EXPIRED", "Vencido"],
  ] as const)("labels %s as %s", (status, label) => {
    expect(contractStatusLabel({ status, noticeDeadline: "2026-12-20" })).toBe(
      label,
    );
  });

  it.each([
    ["ON_TIME", "success"],
    ["NOTICE_DUE", "warning"],
    ["NOTICE_OVERDUE", "error"],
    ["EXPIRED", "neutral"],
  ] as const)("gives %s the %s tone (design D5)", (status, tone) => {
    expect(contractStatusTone(status)).toBe(tone);
  });
});
