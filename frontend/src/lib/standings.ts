// Zwischenstand auf der Seite „Vergleichen“: die Rangliste aus den bisherigen Vergleichen, auch
// wenn sie für eine eindeutige Reihenfolge noch nicht reichen. Die Stärken rechnet das Backend aus.

import type { Song, SongRanking } from '../types.ts';
import { formatCount, formatDecimal, formatSongCount } from './format.ts';
import { progressOf, starsDative, USABLE_AFTER } from './ranking.ts';
import { sortSongs } from './songs.ts';

/** Ein Song mit seinem Stand */
export interface StandingEntry {
  song: Song;
  ranking: SongRanking;
}

/** Songs mit demselben Stand; sie teilen sich die Plätze `from` bis `to`. */
export interface StandingGroup {
  strength: number;
  from: number;
  to: number;
  /** Schon verglichen */
  compared: StandingEntry[];
  /** Noch nie verglichen: Sie stehen da, wo ihre Sterne sie hinsetzen. */
  waiting: StandingEntry[];
}

export interface Standings {
  /** Die stärksten zuerst */
  groups: StandingGroup[];
  /** Weder Sterne noch Vergleiche: Für einen Platz gibt es noch keinen Anhaltspunkt. */
  unplaced: StandingEntry[];
}

/** Welche Songs zu sehen sind: alle, die mit so vielen Sternen oder die ohne */
export type StandingsFilter = 'all' | 'unrated' | number;

export interface FilterOption {
  filter: StandingsFilter;
  label: string;
  count: number;
}

/** Songs mit ihrem Stand, nach Interpret und Titel – so stehen auch die mit gleichem Stand untereinander. */
export function standingEntries(songs: Song[], rankings: readonly SongRanking[]): StandingEntry[] {
  const bySong = new Map(rankings.map((ranking) => [ranking.songId, ranking]));
  return sortSongs(songs, { key: 'artist', descending: false }).flatMap((song) => {
    const ranking = bySong.get(song.id);
    return ranking ? [{ song, ranking }] : [];
  });
}

export function filterEntries(entries: readonly StandingEntry[], filter: StandingsFilter): StandingEntry[] {
  if (filter === 'all') return [...entries];
  const rating = filter === 'unrated' ? null : filter;
  return entries.filter((entry) => entry.ranking.rating === rating);
}

const FILTERS: readonly StandingsFilter[] = ['all', 5, 4, 3, 2, 1, 'unrated'];

/** Was zur Wahl steht: „Alle“, „4 ★“, „Ohne Sterne“; Stufen ohne Songs fehlen. */
export function filterOptions(entries: readonly StandingEntry[]): FilterOption[] {
  return FILTERS.map((filter) => ({
    filter,
    label: filter === 'all' ? 'Alle' : filter === 'unrated' ? 'Ohne Sterne' : `${filter} ★`,
    count: filterEntries(entries, filter).length,
  })).filter((option) => option.count > 0);
}

/** „Alle Songs“, „4 Sterne“, „Ohne Sterne“ */
export function filterTitle(filter: StandingsFilter): string {
  if (filter === 'all') return 'Alle Songs';
  if (filter === 'unrated') return 'Ohne Sterne';
  return formatCount(filter, 'Stern', 'Sterne');
}

/** Ordnet die Songs nach ihrer Stärke; die Plätze zählen nur unter den übergebenen Songs. */
export function standingsOf(entries: readonly StandingEntry[]): Standings {
  const isPlaced = ({ ranking }: StandingEntry) => ranking.rating !== null || ranking.comparisons > 0;
  const placed = entries.filter(isPlaced).sort((a, b) => b.ranking.strength - a.ranking.strength);

  const groups: StandingGroup[] = [];
  placed.forEach((entry, index) => {
    const { strength, comparisons } = entry.ranking;
    let group = groups.at(-1);
    if (group?.strength !== strength) {
      group = { strength, from: index + 1, to: index + 1, compared: [], waiting: [] };
      groups.push(group);
    }
    group.to = index + 1;
    (comparisons > 0 ? group.compared : group.waiting).push(entry);
  });
  return { groups, unplaced: entries.filter((entry) => !isPlaced(entry)) };
}

/** „2 gewonnen, 1 gleich gern, 1 verloren“; was nicht vorkam, fehlt. */
export function describeRecord({ won, drawn, lost }: Pick<SongRanking, 'won' | 'drawn' | 'lost'>): string {
  const parts = [
    [won, 'gewonnen'],
    [drawn, 'gleich gern'],
    [lost, 'verloren'],
  ] as const;
  const text = parts.filter(([count]) => count > 0).map(([count, label]) => `${count} ${label}`);
  return text.length > 0 ? text.join(', ') : 'noch nicht verglichen';
}

/** „41 Songs mit 4 Sternen, noch nicht verglichen“; in einer Gruppe haben alle gleich viele Sterne. */
export function describeWaiting(entries: readonly StandingEntry[]): string {
  const rating = entries[0]?.ranking.rating ?? null;
  return `${formatSongCount(entries.length)} ${rating === null ? 'ohne Sterne' : `mit ${starsDative(rating)}`}, noch nicht verglichen`;
}

/** Wie weit die Vergleiche schon tragen: „81 von 130 Songs verglichen, im Schnitt 1,2 Vergleiche je Song. Noch vorläufig …“ */
export function describeProgress(entries: readonly StandingEntry[]): string {
  const { songs, compared, averageComparisons } = progressOf(entries.map((entry) => entry.ranking));
  if (compared === 0) return `Noch nicht verglichen: ${formatSongCount(songs)}.`;
  const state = `${compared} von ${formatSongCount(songs)} verglichen, im Schnitt ${formatDecimal(averageComparisons)} Vergleiche je Song.`;
  return averageComparisons >= USABLE_AFTER
    ? state
    : `${state} Noch vorläufig: Brauchbar wird die Reihenfolge ab etwa ${USABLE_AFTER} Vergleichen je Song.`;
}
