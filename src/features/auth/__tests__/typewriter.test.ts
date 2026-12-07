import { describe, expect, it } from "vitest";

import { HERO_PAYOFFS, typewriterFrame } from "../lib/typewriter";

// MR2-08: the charged-login payoff types one character per step, holds the
// whole word for 8 steps, deletes it one character per step, then types the
// next word (DESIGN.md §7, "Charged login").

describe("MR2-08 typewriter payoff", () => {
  const first = HERO_PAYOFFS[0]!;
  const second = HERO_PAYOFFS[1]!;

  it("cycles the four payoffs of the design system, in order", () => {
    expect(HERO_PAYOFFS).toEqual([
      "sem retrabalho",
      "com crédito checado",
      "em segundos",
      "sem planilha",
    ]);
  });

  it("types one character per step", () => {
    expect(typewriterFrame(0)).toBe("");
    expect(typewriterFrame(3)).toBe("sem");
    expect(typewriterFrame(first.length)).toBe(first);
  });

  it("holds the whole word for 8 steps, then deletes one character per step", () => {
    expect(typewriterFrame(first.length + 8)).toBe(first);
    expect(typewriterFrame(first.length + 9)).toBe(first.slice(0, -1));
    expect(typewriterFrame(first.length * 2 + 8)).toBe("");
  });

  it("then types the next word, and wraps around after the last one", () => {
    const cycle = (word: string) => word.length * 2 + 9;
    expect(typewriterFrame(cycle(first) + 3)).toBe(second.slice(0, 3));
    const total = HERO_PAYOFFS.reduce((sum, word) => sum + cycle(word), 0);
    expect(typewriterFrame(total + 3)).toBe("sem");
  });
});
