// Auswertung der Wochen: Aus den Top 5 der Wochen entstehen die Top 5 für Monat, Quartal und Jahr.
// Jede Woche verteilt Punkte nach Platz; gezählt werden immer die Wochen selbst, nicht etwa die
// Monate eines Jahres. Wer einen Zeitraum von Hand anpasst, ersetzt die Auswertung durch seine Liste.

import type { Top5Period, Top5Week } from '../types.ts';
import { formatCount } from './format.ts';
import { periodOfWeek, type PeriodKind } from './periods.ts';
import { TOP5_SIZE, type Top5Lists } from './top5.ts';

/** Punkte für Platz 1 bis 5 einer Woche */
export const PLACE_POINTS = [10, 8, 6, 4, 2] as const;
/** Punkte für eine Honorable Mention, gleich an welcher Stelle */
export const MENTION_POINTS = 1;
/** So viele Honorable Mentions übernimmt die Auswertung; von Hand gehen mehr. */
export const EVALUATED_MENTIONS = 5;

/** Was die Wochen für einen Song ergeben */
export interface SongScore {
  songId: number;
  points: number;
  /** So viele Wochen stand er in den Top 5 … */
  weeksInTop: number;
  /** … und so viele bei den Honorable Mentions. */
  weeksMentioned: number;
  /** Bester Platz 1 bis 5; null, wenn er nie in den Top 5 stand */
  bestPlace: number | null;
}

interface Tally extends SongScore {
  /** Jüngste Woche mit dem Song und seine Stelle darin (ab 6 Honorable Mentions) */
  latestWeek: string;
  latestPosition: number;
}

/**
 * Zählt die Punkte der Wochen zusammen, der beste Song zuerst. Bei gleich vielen Punkten entscheidet
 * der beste Platz, dann die Zahl der Wochen, dann wer zuletzt dabei war und dort weiter vorn stand.
 */
export function evaluateWeeks(weeks: readonly Top5Week[]): SongScore[] {
  const tallies = new Map<number, Tally>();
  const count = (week: string, songId: number, position: number) => {
    const place = position <= TOP5_SIZE ? position : null;
    let tally = tallies.get(songId);
    if (!tally) {
      tally = { songId, points: 0, weeksInTop: 0, weeksMentioned: 0, bestPlace: null, latestWeek: '', latestPosition: position };
      tallies.set(songId, tally);
    }
    if (place === null) {
      tally.points += MENTION_POINTS;
      tally.weeksMentioned++;
    } else {
      tally.points += PLACE_POINTS[place - 1]!;
      tally.weeksInTop++;
      tally.bestPlace = Math.min(tally.bestPlace ?? place, place);
    }
    if (week > tally.latestWeek) {
      tally.latestWeek = week;
      tally.latestPosition = position;
    }
  };
  for (const { weekStart, top, mentions } of weeks) {
    top.forEach((songId, index) => count(weekStart, songId, index + 1));
    mentions.forEach((songId, index) => count(weekStart, songId, TOP5_SIZE + index + 1));
  }

  const place = (tally: Tally) => tally.bestPlace ?? TOP5_SIZE + 1;
  return [...tallies.values()]
    .sort(
      (a, b) =>
        b.points - a.points ||
        place(a) - place(b) ||
        b.weeksInTop - a.weeksInTop ||
        b.weeksMentioned - a.weeksMentioned ||
        b.latestWeek.localeCompare(a.latestWeek) ||
        a.latestPosition - b.latestPosition ||
        a.songId - b.songId,
    )
    .map(({ songId, points, weeksInTop, weeksMentioned, bestPlace }) => ({ songId, points, weeksInTop, weeksMentioned, bestPlace }));
}

/** Top 5 und Honorable Mentions, wie sie die Auswertung ergibt */
export function evaluatedLists(scores: readonly SongScore[]): Top5Lists {
  const ids = scores.map((score) => score.songId);
  return { top: ids.slice(0, TOP5_SIZE), mentions: ids.slice(TOP5_SIZE, TOP5_SIZE + EVALUATED_MENTIONS) };
}

/** Kurz für die Zeile eines Songs: „26 Punkte · 3 Wochen“ */
export function scoreText(score: SongScore): string {
  return `${formatCount(score.points, 'Punkt', 'Punkte')} · ${formatCount(score.weeksInTop + score.weeksMentioned, 'Woche', 'Wochen')}`;
}

/** Ausgeschrieben: „2 Wochen in den Top 5, bester Platz 1 · 1 Woche bei den Honorable Mentions“ */
export function scoreDetails(score: SongScore): string {
  const parts: string[] = [];
  if (score.bestPlace !== null) {
    parts.push(`${formatCount(score.weeksInTop, 'Woche', 'Wochen')} in den Top 5, bester Platz ${score.bestPlace}`);
  }
  if (score.weeksMentioned > 0) {
    parts.push(`${formatCount(score.weeksMentioned, 'Woche', 'Wochen')} bei den Honorable Mentions`);
  }
  return parts.join(' · ');
}

/** Die Wochen eines Zeitraums, in derselben Reihenfolge */
export function weeksInPeriod(kind: PeriodKind, start: string, weeks: readonly Top5Week[]): Top5Week[] {
  return weeks.filter((week) => periodOfWeek(kind, week.weekStart) === start);
}

/** Top 5 eines Zeitraums, wie sie gelten */
export interface PeriodTop5 extends Top5Lists {
  start: string;
  /** Von Hand angepasst; sonst die Auswertung der Wochen */
  adjusted: boolean;
  /** So viele Wochen mit einer Wahl gehören dazu. */
  weekCount: number;
}

/**
 * Alle Monate, Quartale oder Jahre, für die es Top 5 gibt, der jüngste Zeitraum zuerst: die von
 * Hand angepassten, wie sie gespeichert sind, alle anderen aus ihren Wochen ausgewertet.
 */
export function periodTop5s(kind: PeriodKind, weeks: readonly Top5Week[], adjustments: readonly Top5Period[]): PeriodTop5[] {
  const weeksByStart = new Map<string, Top5Week[]>();
  for (const week of weeks) {
    const start = periodOfWeek(kind, week.weekStart);
    weeksByStart.set(start, [...(weeksByStart.get(start) ?? []), week]);
  }
  const adjusted = new Map(adjustments.filter((entry) => entry.kind === kind).map((entry) => [entry.start, entry]));
  const starts = [...new Set([...weeksByStart.keys(), ...adjusted.keys()])].sort().reverse();
  return starts.map((start) => {
    const ownWeeks = weeksByStart.get(start) ?? [];
    const own = adjusted.get(start);
    const { top, mentions } = own ?? evaluatedLists(evaluateWeeks(ownWeeks));
    return { start, top, mentions, adjusted: own !== undefined, weekCount: ownWeeks.length };
  });
}
