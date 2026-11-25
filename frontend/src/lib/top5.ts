// Top 5 der Woche: Bearbeitet wird eine Rangliste – die ersten fünf sind die Top 5, dahinter
// stehen die Honorable Mentions. Dazu die Bewegungen gegenüber der Woche davor und die
// Reihenfolge, in der die Auswahl Songs anbietet.

import type { Song, SongRanking, Top5Week } from '../types.ts';
import { sortSongs } from './songs.ts';

/** Plätze der Top 5 (wie im Backend) */
export const TOP5_SIZE = 5;
/** Höchstens so viele Honorable Mentions (wie im Backend) */
export const MAX_MENTIONS = 10;

export type Top5Lists = Pick<Top5Week, 'top' | 'mentions'>;

/** Wohin ein neuer Song kommt: auf einen Platz (0 = Platz 1) oder hinten an die Honorable Mentions */
export type Top5Target = number | 'mention';

/** Adresse einer Woche; die laufende hat die kurze Adresse /top5. */
export function top5Path(weekStart: string, currentWeek: string): string {
  return weekStart === currentWeek ? '/top5' : `/top5/${weekStart}`;
}

/** Die Woche als eine Rangliste: erst die Top 5, dann die Honorable Mentions */
export function rankingOf(lists: Top5Lists): number[] {
  return [...lists.top, ...lists.mentions];
}

/** Teilt eine Rangliste wieder auf: Die ersten fünf sind die Top 5, die übrigen Honorable Mentions. */
export function splitRanking(ids: readonly number[]): Top5Lists {
  return { top: ids.slice(0, TOP5_SIZE), mentions: ids.slice(TOP5_SIZE, TOP5_SIZE + MAX_MENTIONS) };
}

/** Passt noch ein Song hinein? */
export function hasRoom(lists: Top5Lists): boolean {
  return rankingOf(lists).length < TOP5_SIZE + MAX_MENTIONS;
}

/** Stelle in der Rangliste für ein Ziel; Plätze hinter dem nächsten freien rücken auf diesen vor. */
export function targetIndex(lists: Top5Lists, target: Top5Target): number {
  const count = rankingOf(lists).length;
  return target === 'mention' ? count : Math.min(target, count);
}

/** Das Ziel, wie es die Auswahl anzeigt: ein Platz bis zum nächsten freien, sonst die Honorable Mentions */
export function shownTarget(lists: Top5Lists, target: Top5Target): Top5Target {
  const index = targetIndex(lists, target);
  return index < TOP5_SIZE ? index : 'mention';
}

/** Nach dem Einsortieren geht es auf dem nächsten Platz weiter – so füllt man die Liste der Reihe nach. */
export function nextTarget(target: Top5Target): Top5Target {
  return target !== 'mention' && target + 1 < TOP5_SIZE ? target + 1 : 'mention';
}

/**
 * Setzt einen Song an eine Stelle der Rangliste (0 = Platz 1, ab 5 die Honorable Mentions). Alle
 * dahinter rücken eine Stelle nach unten – Platz 5 also zu den Honorable Mentions.
 */
export function insertSong(lists: Top5Lists, songId: number, index: number): Top5Lists {
  const ids = rankingOf(lists).filter((id) => id !== songId);
  ids.splice(Math.max(0, Math.min(index, ids.length)), 0, songId);
  return splitRanking(ids);
}

/** Tauscht einen Song mit seinem Nachbarn darüber (-1) oder darunter (1), auch über Platz 5 hinweg. */
export function moveSong(lists: Top5Lists, songId: number, delta: -1 | 1): Top5Lists {
  const ids = rankingOf(lists);
  const from = ids.indexOf(songId);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= ids.length) return lists;
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];
  return splitRanking(ids);
}

/** Nimmt einen Song heraus; wird oben ein Platz frei, rückt die erste Honorable Mention nach. */
export function removeSong(lists: Top5Lists, songId: number): Top5Lists {
  return splitRanking(rankingOf(lists).filter((id) => id !== songId));
}

/** Bewegung eines Songs gegenüber der Woche davor */
export type Movement =
  | { kind: 'new' }
  | { kind: 'back' }
  | { kind: 'up'; places: number }
  | { kind: 'down'; places: number }
  | { kind: 'same' }
  /** aus den Honorable Mentions in die Top 5 */
  | { kind: 'promoted' }
  /** aus den Top 5 zu den Honorable Mentions */
  | { kind: 'dropped' };

/**
 * Bewegung gegenüber der jüngsten früheren Woche mit einer Wahl (`earlier[0]`). `earlier` enthält
 * alle früheren Wochen, die jüngste zuerst; daran erkennt man, wer wieder dabei ist. Ohne frühere
 * Woche null – dann wäre jeder Song „neu“.
 */
export function movementOf(songId: number, lists: Top5Lists, earlier: readonly Top5Week[]): Movement | null {
  const previous = earlier[0];
  if (!previous) return null;
  const place = lists.top.indexOf(songId);
  const placeBefore = previous.top.indexOf(songId);
  const mentionedBefore = previous.mentions.includes(songId);
  if (place >= 0 && placeBefore >= 0) {
    if (place === placeBefore) return { kind: 'same' };
    return place < placeBefore ? { kind: 'up', places: placeBefore - place } : { kind: 'down', places: place - placeBefore };
  }
  if (place >= 0 && mentionedBefore) return { kind: 'promoted' };
  if (place < 0 && placeBefore >= 0) return { kind: 'dropped' };
  if (place < 0 && mentionedBefore) return { kind: 'same' };
  const seen = earlier.some((week) => week.top.includes(songId) || week.mentions.includes(songId));
  return seen ? { kind: 'back' } : { kind: 'new' };
}

export interface MovementText {
  /** Kurz fürs Abzeichen: „Neu“, „▲ 2“ */
  badge: string;
  /** Ausgeschrieben für Tooltip und Screenreader */
  label: string;
  tone: 'new' | 'up' | 'down' | 'same';
}

/** Texte zur Bewegung; `previousLabel` nennt die Woche davor, etwa „KW 47“. */
export function describeMovement(movement: Movement, previousLabel: string): MovementText {
  switch (movement.kind) {
    case 'new':
      return { badge: 'Neu', label: 'Zum ersten Mal dabei', tone: 'new' };
    case 'back':
      return { badge: 'Wieder da', label: 'Wieder dabei', tone: 'new' };
    case 'up':
      return {
        badge: `▲ ${movement.places}`,
        label: `${movement.places === 1 ? 'Einen Platz' : `${movement.places} Plätze`} höher als in ${previousLabel}`,
        tone: 'up',
      };
    case 'down':
      return {
        badge: `▼ ${movement.places}`,
        label: `${movement.places === 1 ? 'Einen Platz' : `${movement.places} Plätze`} tiefer als in ${previousLabel}`,
        tone: 'down',
      };
    case 'same':
      return { badge: '=', label: `Wie in ${previousLabel}`, tone: 'same' };
    case 'promoted':
      return { badge: '▲', label: `Aufgestiegen – in ${previousLabel} bei den Honorable Mentions`, tone: 'up' };
    case 'dropped':
      return { badge: '▼', label: `Abgerutscht – in ${previousLabel} noch in den Top 5`, tone: 'down' };
  }
}

/** In so vielen Wochen bis einschließlich `upTo` stand der Song in den Top 5. */
export function weeksInTop(songId: number, weeks: readonly Top5Week[], upTo: string): number {
  return weeks.filter((week) => week.weekStart <= upTo && week.top.includes(songId)).length;
}

/** Ein Song in der Auswahl samt seinem Platz in der Woche davor */
export interface PickerEntry {
  song: Song;
  /** In der Woche davor: Platz (1 bis 5), 'mention' oder null, wenn er nicht dabei war */
  before: number | 'mention' | null;
}

interface PickerOptions {
  /** Schon gewählte Songs; sie werden nicht angeboten. */
  chosen: Top5Lists;
  /** Die jüngste frühere Woche mit einer Wahl */
  previous: Top5Week | null;
  /** Platz aus dem Vergleichen für die Sortierung nach Bewertung */
  rankings?: ReadonlyMap<number, SongRanking>;
}

/**
 * Songs für die Auswahl, ohne die schon gewählten: erst die der Woche davor in ihrer Reihenfolge,
 * dann alle übrigen nach Bewertung samt Platz aus dem Vergleichen.
 */
export function pickerEntries(songs: Song[], { chosen, previous, rankings }: PickerOptions): PickerEntry[] {
  const taken = new Set(rankingOf(chosen));
  const available = songs.filter((song) => !taken.has(song.id));
  const byId = new Map(available.map((song) => [song.id, song]));
  const fromPrevious = (previous ? rankingOf(previous) : []).map((id) => byId.get(id)).filter((song) => song !== undefined);
  const listed = new Set(fromPrevious.map((song) => song.id));
  const rest = sortSongs(
    available.filter((song) => !listed.has(song.id)),
    { key: 'rating', descending: true },
    rankings,
  );

  const before = (songId: number): PickerEntry['before'] => {
    if (!previous) return null;
    const place = previous.top.indexOf(songId);
    if (place >= 0) return place + 1;
    return previous.mentions.includes(songId) ? 'mention' : null;
  };
  return [...fromPrevious, ...rest].map((song) => ({ song, before: before(song.id) }));
}
