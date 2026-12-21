// Wochen und Zeiträume der Top 5: Eine Woche läuft von Montag bis Sonntag und heißt nach ihrem
// Montag, etwa „2026-11-23“; Monat, Quartal und Jahr heißen nach ihrem ersten Tag. Gerechnet wird
// mit Kalendertagen in UTC.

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

/** Zeiträume, für die die Wochen ausgewertet werden: Monat, Quartal, Jahr */
export const PERIOD_KINDS = ['month', 'quarter', 'year'] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

/** Erster Tag des Monats, Quartals oder Jahres, in dem dieser Tag („2026-11-23“) liegt */
function periodStartOf(kind: PeriodKind, day: string): string {
  const year = day.slice(0, 4);
  const month = Number(day.slice(5, 7));
  const first = kind === 'year' ? 1 : kind === 'quarter' ? month - ((month - 1) % 3) : month;
  return `${year}-${String(first).padStart(2, '0')}-01`;
}

/** Ist das der erste Tag eines solchen Zeitraums? Ein Quartal beginnt im Januar, April, Juli oder Oktober. */
export function isPeriodStart(kind: PeriodKind, text: string): boolean {
  return isCalendarDate(text) && periodStartOf(kind, text) === text;
}

/**
 * Der Zeitraum, zu dem eine Woche gehört. Es zählt ihr Donnerstag, wie bei der Kalenderwoche: So
 * gehört jede Woche zu genau einem Monat, Quartal und Jahr – zu dem, in dem die meisten ihrer Tage liegen.
 */
export function periodOfWeek(kind: PeriodKind, weekStart: string): string {
  const thursday = Date.parse(`${weekStart}T00:00:00Z`) + 3 * DAY_MS;
  return periodStartOf(kind, new Date(thursday).toISOString().slice(0, 10));
}
