// Monat, Quartal und Jahr der Top 5. Ein Zeitraum heißt nach seinem ersten Tag: „2026-10-01“ ist
// der Oktober 2026, als Quartal das vierte. Eine Woche gehört zu dem Zeitraum, in dem ihr
// Donnerstag liegt, wie bei der Kalenderwoche – so zählt jede Woche genau einmal, auch wenn sie
// über den Monatswechsel reicht.

import { addDays, addWeeks, isoWeekOf, mondayOf, MONTHS } from './weeks.ts';

export const PERIOD_KINDS = ['month', 'quarter', 'year'] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

const LENGTH_IN_MONTHS: Record<PeriodKind, number> = { month: 1, quarter: 3, year: 12 };
const PATH_SEGMENT: Record<PeriodKind, string> = { month: 'monat', quarter: 'quartal', year: 'jahr' };

/** Fortlaufend gezählte Monate; damit lässt sich über Jahresgrenzen rechnen. */
function monthCount(day: string): number {
  return Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
}

function firstOfMonth(count: number): string {
  return `${String(Math.floor(count / 12)).padStart(4, '0')}-${String((count % 12) + 1).padStart(2, '0')}-01`;
}

function yearOf(start: string): number {
  return Number(start.slice(0, 4));
}

function quarterOf(start: string): number {
  return Math.floor((monthCount(start) % 12) / 3) + 1;
}

/** Der Zeitraum, zu dem eine Woche gehört */
export function periodOfWeek(kind: PeriodKind, weekStart: string): string {
  const count = monthCount(addDays(weekStart, 3));
  return firstOfMonth(count - (count % LENGTH_IN_MONTHS[kind]));
}

/** Der Zeitraum `count` Schritte später; negativ: früher */
export function addPeriods(kind: PeriodKind, start: string, count: number): string {
  return firstOfMonth(monthCount(start) + count * LENGTH_IN_MONTHS[kind]);
}

/** Erste Woche, die zu einem Zeitraum mit diesem ersten Tag gehört: die mit dem ersten Donnerstag darin */
function firstWeekOf(start: string): string {
  const week = mondayOf(start);
  return addDays(week, 3) < start ? addWeeks(week, 1) : week;
}

/** Montage der ersten und der letzten Woche eines Zeitraums */
export function weeksOf(kind: PeriodKind, start: string): { first: string; last: string } {
  return { first: firstWeekOf(start), last: addWeeks(firstWeekOf(addPeriods(kind, start, 1)), -1) };
}

/**
 * Die jüngste Woche des Zeitraums, die schon begonnen hat. Sie hält die Stelle, wenn man zwischen
 * Woche, Monat, Quartal und Jahr wechselt.
 */
export function latestWeekOf(kind: PeriodKind, start: string, currentWeek: string): string {
  const { last } = weeksOf(kind, start);
  return last < currentWeek ? last : currentWeek;
}

/** „KW 49–53“ */
export function weeksLabel(kind: PeriodKind, start: string): string {
  const { first, last } = weeksOf(kind, start);
  return `KW ${isoWeekOf(first).week}–${isoWeekOf(last).week}`;
}

/** „Dezember 2026“, „4. Quartal 2026“, „2026“; ohne Jahr, wenn es dasselbe ist wie bei `relativeTo` */
export function periodLabel(kind: PeriodKind, start: string, relativeTo?: string): string {
  const year = yearOf(start);
  if (kind === 'year') return String(year);
  const name = kind === 'month' ? MONTHS[monthCount(start) % 12]! : `${quarterOf(start)}. Quartal`;
  return relativeTo !== undefined && yearOf(relativeTo) === year ? name : `${name} ${year}`;
}

/** Im Satz: „im Dezember 2026“, „im 4. Quartal 2026“, „2026“ */
export function inPeriod(kind: PeriodKind, start: string): string {
  return kind === 'year' ? periodLabel(kind, start) : `im ${periodLabel(kind, start)}`;
}

/** Adresse eines Zeitraums, etwa /top5/monat/2026-12, /top5/quartal/2026-4 oder /top5/jahr/2026; der laufende kommt ohne Angabe aus. */
export function periodPath(kind: PeriodKind, start: string, currentWeek: string): string {
  const base = `/top5/${PATH_SEGMENT[kind]}`;
  if (start === periodOfWeek(kind, currentWeek)) return base;
  if (kind === 'year') return `${base}/${yearOf(start)}`;
  return `${base}/${kind === 'month' ? start.slice(0, 7) : `${yearOf(start)}-${quarterOf(start)}`}`;
}

/** Liest den Zeitraum aus der Adresse („2026-12“, „2026-4“, „2026“); null, wenn es ihn nicht gibt. */
export function parsePeriod(kind: PeriodKind, text: string): string | null {
  const pattern = { month: /^(\d{4})-(0[1-9]|1[0-2])$/, quarter: /^(\d{4})-([1-4])$/, year: /^(\d{4})$/ }[kind];
  const match = pattern.exec(text);
  if (!match) return null;
  const month = kind === 'month' ? Number(match[2]) : kind === 'quarter' ? Number(match[2]) * 3 - 2 : 1;
  return firstOfMonth(Number(match[1]) * 12 + month - 1);
}
