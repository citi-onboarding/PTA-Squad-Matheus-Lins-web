const CIVIL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether a text is a real calendar date written as `YYYY-MM-DD`. */
export function isCivilDate(value: string | null): value is string {
  const match = value?.match(CIVIL_DATE);
  if (!match) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return date.toISOString().slice(0, 10) === value;
}

/** `30/11/2026` from `2026-11-30`, without reading it as an instant. */
export function formatCivilDate(day: string): string {
  const [year, month, date] = day.split("-");
  return `${date}/${month}/${year}`;
}

/** What is typed, as `dd`, `dd/mm`, or `dd/mm/yyyy`: digits only, at most 8. */
export function maskBrazilianDate(typed: string): string {
  const digits = typed.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("/");
}

/** `2026-12-02` from `02/12/2026`, or `null` when it is not a real date. */
export function parseBrazilianDate(typed: string): string | null {
  const match = typed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = `${match[3]}-${match[2]}-${match[1]}`;
  return isCivilDate(day) ? day : null;
}

/** A civil date moved by whole days (design D2). */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The Monday of a civil date's Monday-to-Sunday week (design D2). */
export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00.000Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

const recifeDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Recife",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today in Recife, as `YYYY-MM-DD`. */
export function todayInRecife(now: number = Date.now()): string {
  return recifeDay.format(now);
}

/** "Semana de 30/11/2026 a 06/12/2026". */
export function weekLabel(weekStart: string, weekEnd: string): string {
  return `Semana de ${formatCivilDate(weekStart)} a ${formatCivilDate(weekEnd)}`;
}

const signedMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  signDisplay: "exceptZero",
});

/** `+R$ 2.500,00`, `-R$ 300,00`, or `R$ 0,00` (RN-13). */
export function signedReais(cents: number): string {
  return signedMoney.format(cents / 100);
}

const signedPercentage = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** `+25,0%`, or the note when the previous week had no revenue (design D3). */
export function signedPercent(percent: number | null): string {
  return percent === null
    ? "Sem base para %"
    : `${signedPercentage.format(percent)}%`;
}

/** The tone of a variation: never the only signal, the sign is always shown. */
export function variationTone(cents: number): "success" | "error" | "neutral" {
  return cents > 0 ? "success" : cents < 0 ? "error" : "neutral";
}

/** "1 dia", "45 dias". */
export function daysLate(days: number): string {
  return `${days} ${days === 1 ? "dia" : "dias"}`;
}
