// Wochen der Top 5: Eine Woche läuft von Montag bis Sonntag und heißt nach ihrem Montag, etwa
// „2026-11-23“. Gerechnet wird mit Kalendertagen in UTC.

const DAY_MS = 86_400_000;

/** Ein echtes Kalenderdatum im Format „2026-11-23“ (kein 30. Februar) */
export function isCalendarDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Fällt das Datum („2026-11-23“) auf einen Montag? */
export function isMonday(text: string): boolean {
  return isCalendarDate(text) && new Date(`${text}T00:00:00Z`).getUTCDay() === 1;
}

/** Montag der Woche, in der dieser Zeitpunkt liegt (nach dem Kalendertag in UTC) */
export function weekStartOf(date: Date): string {
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const sinceMonday = (new Date(day).getUTCDay() + 6) % 7;
  return new Date(day - sinceMonday * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Die jüngste Woche, die schon begonnen hat. Großzügig gerechnet: Die Oberfläche rechnet in der
 * Zeitzone des Browsers, und dort kann der Montag bis zu 14 Stunden früher beginnen als in UTC.
 */
export function latestWeekStart(now: Date): string {
  return weekStartOf(new Date(now.getTime() + 14 * 3_600_000));
}
