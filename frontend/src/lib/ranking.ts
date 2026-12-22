// Vergleichen (E3): Texte zur Reihenfolge, Ergebnisse aus Sicht eines Songs, Tasten der
// Vergleichsseite und das Gedächtnis einer Runde.

import type { Comparison, ComparisonResult, RatingSuggestion, Song, SongRanking } from '../types.ts';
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
 * Stand eines Songs, auch ohne Sterne: „Platz 7 von 50 mit 4 Sternen (12 Vergleiche)“ oder
 * „Ohne Sterne, bisher eher 4 ★ (2 Vergleiche)“
 */
export function describeStanding(ranking: SongRanking): string {
  const place = describePlace(ranking);
  if (place !== null) return place;
  if (ranking.estimatedRating === null) return 'Ohne Sterne, noch nicht verglichen';
  return `Ohne Sterne, bisher eher ${ranking.estimatedRating} ★ (${formatCount(ranking.comparisons, 'Vergleich', 'Vergleiche')})`;
}

/**
 * Worum es bei einem Paar geht: „Beide mit 4 Sternen“, „Grenzfall zwischen 3 und 4 Sternen“ oder ein
 * Song ohne Sterne. Es zählen die Sterne von jetzt: Man kann sie geändert haben, seit die App das
 * Paar ausgesucht hat.
 */
export function describePair(
  left: Pick<Song, 'id' | 'title' | 'rating'>,
  right: Pick<Song, 'id' | 'title' | 'rating'>,
  rankings: ReadonlyMap<number, SongRanking>,
): string {
  if (left.rating === null || right.rating === null) {
    const fresh = left.rating === null ? left : right;
    const ranking = rankings.get(fresh.id);
    const done = ranking?.comparisons ?? 0;
    return done < SUGGEST_AFTER
      ? `„${fresh.title}“ hat noch keine Sterne – Vergleich ${done + 1} von ${SUGGEST_AFTER}, dann schlägt die App eine Stufe vor.`
      : `„${fresh.title}“ hat noch keine Sterne, bisher eher ${ranking?.estimatedRating} ★`;
  }
  return left.rating === right.rating
    ? `Beide mit ${starsDative(left.rating)}`
    : `Grenzfall zwischen ${Math.min(left.rating, right.rating)} und ${Math.max(left.rating, right.rating)} Sternen`;
}

/** Ausgang eines Vergleichs aus Sicht eines der beiden Songs */
export type Outcome = 'won' | 'drawn' | 'lost';

/** Die Wahl in der Historie, mit denselben Worten wie die Bilanz („2 gewonnen, 1 verloren“) */
export const OUTCOMES: ReadonlyArray<{ outcome: Outcome; label: string }> = [
  { outcome: 'won', label: 'Gewonnen' },
  { outcome: 'drawn', label: 'Gleich gern' },
  { outcome: 'lost', label: 'Verloren' },
];

/** Der andere Song des Vergleichs */
export function opponentOf(comparison: Pick<Comparison, 'leftSongId' | 'rightSongId'>, songId: number): number {
  return comparison.leftSongId === songId ? comparison.rightSongId : comparison.leftSongId;
}

export function outcomeOf(comparison: Pick<Comparison, 'leftSongId' | 'result'>, songId: number): Outcome {
  if (comparison.result === 'equal') return 'drawn';
  return (comparison.result === 'left') === (comparison.leftSongId === songId) ? 'won' : 'lost';
}

/** Umgekehrt: die Antwort, mit der der Vergleich für den Song so ausgeht */
export function resultFor(comparison: Pick<Comparison, 'leftSongId'>, songId: number, outcome: Outcome): ComparisonResult {
  if (outcome === 'drawn') return 'equal';
  return (outcome === 'won') === (comparison.leftSongId === songId) ? 'left' : 'right';
}

/**
 * Begründung eines Vorschlags: „gewinnt 5 von 5 Vergleichen“, „verliert 3 von 5 Vergleichen gegen
 * Songs mit 3 Sternen“, bei Songs ohne Sterne „3 von 5 Vergleichen gewonnen“.
 */
export function describeSuggestion(suggestion: RatingSuggestion, currentRating: number | null): string {
  const total = suggestion.won + suggestion.drawn + suggestion.lost;
  const draws = suggestion.drawn > 0 ? `, ${suggestion.drawn}× gleich gern` : '';
  if (currentRating === null) {
    return `${suggestion.won} von ${formatCount(total, 'Vergleich', 'Vergleichen')} gewonnen${draws}`;
  }
  const outcome = suggestion.rating > currentRating ? `gewinnt ${suggestion.won}` : `verliert ${suggestion.lost}`;
  const against = suggestion.againstRating === null ? '' : ` gegen Songs mit ${starsDative(suggestion.againstRating)}`;
  return `${outcome} von ${total} Vergleichen${against}${draws}`;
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
