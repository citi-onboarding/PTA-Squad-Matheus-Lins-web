/** The payoffs the charged-login sentence cycles through (DESIGN.md §7). */
export const HERO_PAYOFFS = [
  "sem retrabalho",
  "com crédito checado",
  "em segundos",
  "sem planilha",
] as const;

/** Steps the whole word stays on screen before it is deleted. */
const HOLD_STEPS = 8;

/** Steps one word takes: type it, hold it, delete it, one blank step. */
const cycleOf = (word: string) => word.length * 2 + HOLD_STEPS + 1;

const TOTAL_STEPS = HERO_PAYOFFS.reduce((sum, word) => sum + cycleOf(word), 0);

/**
 * The payoff text at a typewriter step (MR2-08): one character per step,
 * an 8-step hold, then one character deleted per step, and on to the next
 * word, wrapping after the last one.
 */
export function typewriterFrame(step: number): string {
  let t = step % TOTAL_STEPS;
  for (const word of HERO_PAYOFFS) {
    const cycle = cycleOf(word);
    if (t >= cycle) {
      t -= cycle;
      continue;
    }
    const length = word.length;
    if (t <= length) return word.slice(0, t);
    if (t <= length + HOLD_STEPS) return word;
    return word.slice(0, Math.max(0, 2 * length + HOLD_STEPS - t));
  }
  return "";
}
