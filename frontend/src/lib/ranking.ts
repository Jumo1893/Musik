// Vergleichen (E3): Texte zur Reihenfolge, Tasten der Vergleichsseite und das Gedächtnis einer Runde.

import type { ComparisonResult, RatingSuggestion, Song, SongRanking } from '../types.ts';
import { formatCount } from './format.ts';

/** Ab so vielen Vergleichen schlägt die App andere bzw. erste Sterne vor (wie im Backend). */
export const SUGGEST_AFTER = 5;
/** Ab etwa so vielen Vergleichen je Song ist eine Reihenfolge brauchbar. */
export const USABLE_AFTER = 6;

/** „1 Stern“, „4 Sternen“ (nach „mit“) */
export function starsDative(rating: number): string {
  return `${rating} ${rating === 1 ? 'Stern' : 'Sternen'}`;
}

/** „7“ oder, wenn sich mehrere Songs die Plätze teilen, „3–7“ */
export function formatPlaces(from: number, to: number): string {
  return from === to ? String(from) : `${from}–${to}`;
}

/** „Platz 7 von 50 mit 4 Sternen (12 Vergleiche)“, geteilt „Platz 3–7 von 50 …“, „Noch nicht verglichen“; null ohne Sterne. */
export function describePlace(ranking: SongRanking | undefined): string | null {
  if (!ranking || ranking.rating === null || ranking.levelSize === null) return null;
  if (ranking.place === null || ranking.placeTo === null) return 'Noch nicht verglichen';
  const comparisons = formatCount(ranking.comparisons, 'Vergleich', 'Vergleiche');
  return `Platz ${formatPlaces(ranking.place, ranking.placeTo)} von ${ranking.levelSize} mit ${starsDative(ranking.rating)} (${comparisons})`;
}

/**
 * Begründung eines Vorschlags: „gewinnt 4 von 5 Vergleichen gegen Songs mit 5 Sternen“,
 * „verliert 3 von 5 Vergleichen gegen Songs mit 3 Sternen“, bei Songs ohne Sterne die Bilanz insgesamt.
 */
export function describeSuggestion(suggestion: RatingSuggestion, currentRating: number | null): string {
  const total = suggestion.won + suggestion.drawn + suggestion.lost;
  const draws = suggestion.drawn > 0 ? `, ${suggestion.drawn}× gleich gern` : '';
  if (suggestion.againstRating === null || currentRating === null) {
    return `${suggestion.won} von ${formatCount(total, 'Vergleich', 'Vergleichen')} gewonnen${draws}`;
  }
  const against = `gegen Songs mit ${starsDative(suggestion.againstRating)}`;
  return suggestion.rating > currentRating
    ? `gewinnt ${suggestion.won} von ${total} Vergleichen ${against}${draws}`
    : `verliert ${suggestion.lost} von ${total} Vergleichen ${against}${draws}`;
}

/**
 * Bewertung für die Sortierung: die Sterne samt Platz aus dem Vergleichen, solange die
 * Reihenfolge zu den gespeicherten Sternen passt; sonst die Sterne allein.
 */
export function rankedRatingOf(song: Pick<Song, 'id' | 'rating'>, rankings: ReadonlyMap<number, SongRanking> | undefined): number | null {
  const ranking = rankings?.get(song.id);
  return ranking && ranking.rating === song.rating && ranking.rankedRating !== null ? ranking.rankedRating : song.rating;
}

export type CompareAction =
  | { type: 'answer'; result: ComparisonResult }
  | { type: 'skip' }
  | { type: 'undo' }
  | { type: 'end' };

/** ← links lieber, → rechts lieber, ↓ gleich, Leertaste überspringen, Rücktaste zurücknehmen, Esc beenden */
export function compareActionForKey(key: string): CompareAction | null {
  switch (key) {
    case 'ArrowLeft':
      return { type: 'answer', result: 'left' };
    case 'ArrowRight':
      return { type: 'answer', result: 'right' };
    case 'ArrowDown':
      return { type: 'answer', result: 'equal' };
    case ' ':
    case 'Spacebar':
      return { type: 'skip' };
    case 'Backspace':
      return { type: 'undo' };
    case 'Escape':
    case 'Esc':
      return { type: 'end' };
    default:
      return null;
  }
}

export type Pair = readonly [number, number];

/** So viele gezeigte Paare merkt sich eine Runde. */
export const ROUND_MEMORY = 100;

/** Hängt ein Paar an die Liste der zuletzt gezeigten an; die ältesten fallen heraus. */
export function rememberPair(pairs: readonly Pair[], pair: Pair, limit = ROUND_MEMORY): Pair[] {
  return [...pairs, pair].slice(-limit);
}

/** Nimmt das zuletzt gemerkte Vorkommen eines Paares wieder heraus (Rückgängig). */
export function forgetPair(pairs: readonly Pair[], pair: Pair): Pair[] {
  const same = ([a, b]: Pair) => (a === pair[0] && b === pair[1]) || (a === pair[1] && b === pair[0]);
  const index = pairs.findLastIndex(same);
  return index === -1 ? [...pairs] : [...pairs.slice(0, index), ...pairs.slice(index + 1)];
}

/** Wie viele Songs schon verglichen sind und wie oft */
export interface Progress {
  songs: number;
  /** Songs mit mindestens einem Vergleich */
  compared: number;
  /** Vergleiche je Song im Schnitt */
  averageComparisons: number;
}

export interface LevelProgress extends Progress {
  rating: number;
}

export function progressOf(rankings: readonly SongRanking[]): Progress {
  const total = rankings.reduce((sum, ranking) => sum + ranking.comparisons, 0);
  return {
    songs: rankings.length,
    compared: rankings.filter((ranking) => ranking.comparisons > 0).length,
    averageComparisons: rankings.length > 0 ? total / rankings.length : 0,
  };
}

/** Stand der Reihenfolge je Sternstufe, die höchste zuerst; leere Stufen fallen weg. */
export function levelProgress(rankings: readonly SongRanking[]): LevelProgress[] {
  const levels: LevelProgress[] = [];
  for (let rating = 5; rating >= 1; rating--) {
    const level = rankings.filter((ranking) => ranking.rating === rating);
    if (level.length > 0) levels.push({ rating, ...progressOf(level) });
  }
  return levels;
}
