// Wochen der Top 5: Eine Woche läuft von Montag bis Sonntag (Kalenderwoche nach ISO 8601) und heißt
// nach ihrem Montag, etwa „2026-11-23“. Welcher Tag heute ist, sagt der Kalender des Browsers;
// gerechnet wird danach mit Kalendertagen in UTC, damit die Zeitumstellung keinen Tag verschluckt.

const DAY_MS = 86_400_000;

/** Monatsnamen, Januar zuerst */
export const MONTHS = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
] as const;

function toTime(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

function fromTime(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/** Der Kalendertag `days` Tage später; negativ: früher */
export function addDays(day: string, days: number): string {
  return fromTime(toTime(day) + days * DAY_MS);
}

/** Montag der Woche, in der dieser Kalendertag („2026-11-25“) liegt */
export function mondayOf(day: string): string {
  return addDays(day, -((new Date(toTime(day)).getUTCDay() + 6) % 7));
}

/** Montag der Woche, in der `date` liegt – nach dem Kalender des Browsers */
export function weekStartOf(date: Date): string {
  return mondayOf(fromTime(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())));
}

/** Die Woche `weeks` Wochen später; negativ: früher */
export function addWeeks(weekStart: string, weeks: number): string {
  return addDays(weekStart, weeks * 7);
}

/** Ein Montag im Format „2026-11-23“? */
export function isWeekStart(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = toTime(text);
  return !Number.isNaN(time) && fromTime(time) === text && new Date(time).getUTCDay() === 1;
}

/** Kalenderwoche nach ISO 8601: Woche 1 ist die Woche mit dem ersten Donnerstag des Jahres. */
export function isoWeekOf(weekStart: string): { year: number; week: number } {
  const thursday = toTime(weekStart) + 3 * DAY_MS;
  const year = new Date(thursday).getUTCFullYear();
  return { year, week: Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * DAY_MS)) + 1 };
}

/** „KW 48“; gehört die Woche zu einem anderen Jahr als `relativeTo`, mit Jahr: „KW 52/2025“ */
export function weekLabel(weekStart: string, relativeTo?: string): string {
  const { year, week } = isoWeekOf(weekStart);
  return relativeTo !== undefined && isoWeekOf(relativeTo).year !== year ? `KW ${week}/${year}` : `KW ${week}`;
}

function dayParts(time: number): { day: number; month: number; year: number } {
  const date = new Date(time);
  return { day: date.getUTCDate(), month: date.getUTCMonth(), year: date.getUTCFullYear() };
}

/**
 * Montag bis Sonntag ausgeschrieben: „23.–29. November 2026“, über Monats- und Jahresgrenzen
 * „30. November – 6. Dezember 2026“ bzw. „29. Dezember 2025 – 4. Januar 2026“
 */
export function formatWeekRange(weekStart: string): string {
  const start = dayParts(toTime(weekStart));
  const end = dayParts(toTime(weekStart) + 6 * DAY_MS);
  if (start.year !== end.year) {
    return `${start.day}. ${MONTHS[start.month]} ${start.year} – ${end.day}. ${MONTHS[end.month]} ${end.year}`;
  }
  if (start.month !== end.month) {
    return `${start.day}. ${MONTHS[start.month]} – ${end.day}. ${MONTHS[end.month]} ${end.year}`;
  }
  return `${start.day}.–${end.day}. ${MONTHS[end.month]} ${end.year}`;
}

/** Kurz und ohne Jahr: „23.–29.11.“, „30.11.–6.12.“ */
export function formatWeekRangeShort(weekStart: string): string {
  const start = dayParts(toTime(weekStart));
  const end = dayParts(toTime(weekStart) + 6 * DAY_MS);
  return start.month === end.month
    ? `${start.day}.–${end.day}.${end.month + 1}.`
    : `${start.day}.${start.month + 1}.–${end.day}.${end.month + 1}.`;
}
