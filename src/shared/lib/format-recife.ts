const recifeDateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function recifeParts(timestamp: number): Record<string, string> {
  return Object.fromEntries(
    recifeDateTime
      .formatToParts(timestamp)
      .map((part) => [part.type, part.value]),
  );
}

/** `30/11/2026 às 14:00` in America/Recife. */
export function formatRecifeDateTime(timestamp: number): string {
  const { day, month, year, hour, minute } = recifeParts(timestamp);
  return `${day}/${month}/${year} às ${hour}:${minute}`;
}

/** `20/11/2026` in America/Recife. */
export function formatRecifeDate(timestamp: number): string {
  const { day, month, year } = recifeParts(timestamp);
  return `${day}/${month}/${year}`;
}

/** `12:08` in America/Recife. */
export function formatRecifeTime(timestamp: number): string {
  const { hour, minute } = recifeParts(timestamp);
  return `${hour}:${minute}`;
}
