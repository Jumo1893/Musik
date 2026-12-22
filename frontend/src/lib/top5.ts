// Top 5 einer Woche oder eines Zeitraums: Bearbeitet wird eine Rangliste – die ersten fünf sind die
// Top 5, dahinter stehen die Honorable Mentions. Dazu die Bewegungen gegenüber den Top 5 davor und
// die Reihenfolge, in der die Auswahl Songs anbietet. Was die Wochen eines Zeitraums ergeben,
// rechnet top5Periods.ts.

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

/** Passt noch eine Honorable Mention hinein? */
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

/** Auf einen Platz der Top 5 geht immer noch ein Song, zu den Honorable Mentions nur, solange dort Platz ist. */
export function canInsert(lists: Top5Lists, target: Top5Target): boolean {
  return shownTarget(lists, target) !== 'mention' || hasRoom(lists);
}

/**
 * Wohin der nächste Song kommt, wenn `lists` gerade einen auf `target` bekommt: auf den nächsten
 * Platz, so füllt man die Liste der Reihe nach. Sind die Top 5 damit voll, geht es bei den Honorable
 * Mentions weiter – der nächste Klick soll niemanden unbemerkt verdrängen.
 */
export function nextTarget(lists: Top5Lists, target: Top5Target): Top5Target {
  const full = rankingOf(lists).length + 1 >= TOP5_SIZE;
  return target === 'mention' || full ? 'mention' : target + 1;
}

/**
 * Setzt einen Song an eine Stelle der Rangliste (0 = Platz 1, ab 5 die Honorable Mentions). Alle
 * dahinter rücken eine Stelle nach unten – Platz 5 also zu den Honorable Mentions. Sind es dort
 * schon zehn, fällt die letzte heraus.
 */
export function insertSong(lists: Top5Lists, songId: number, index: number): Top5Lists {
  const ids = rankingOf(lists).filter((id) => id !== songId);
  ids.splice(Math.max(0, Math.min(index, ids.length)), 0, songId);
  return splitRanking(ids);
}

/** Steht beim Vorausberechnen für den neuen Song; echte Songs haben IDs ab 1. */
const NEW_SONG = 0;

/** Sagt vor dem Einsortieren, was dabei mit den anderen Songs passiert; `titleOf` nennt ihre Titel. */
export function describeInsert(lists: Top5Lists, target: Top5Target, titleOf: (songId: number) => string): string {
  if (!canInsert(lists, target)) {
    return 'Mehr als zehn Honorable Mentions gehen nicht. Wähle einen Platz in den Top 5 oder nimm erst eine heraus.';
  }
  const shown = shownTarget(lists, target);
  if (shown === 'mention') return 'Kommt ans Ende der Honorable Mentions.';

  const ids = rankingOf(lists);
  const pushed = ids[shown];
  if (pushed === undefined) return `Platz ${shown + 1} ist frei.`;

  const after = insertSong(lists, NEW_SONG, shown);
  const relegated = lists.top.find((id) => after.mentions.includes(id));
  const dropped = ids.find((id) => !rankingOf(after).includes(id));
  const quote = (id: number) => `„${titleOf(id)}“`;

  let text: string;
  if (relegated === pushed) text = `${quote(pushed)} rutscht von Platz 5 zu den Honorable Mentions.`;
  else {
    text = shown === ids.length - 1 ? `${quote(pushed)} rückt eine Stelle nach unten` : `${quote(pushed)} und alle dahinter rücken eine Stelle nach unten`;
    text += relegated === undefined ? '.' : `, ${quote(relegated)} von Platz 5 zu den Honorable Mentions.`;
  }
  return dropped === undefined ? text : `${text} Dafür fällt ${quote(dropped)} ganz heraus, denn mehr als zehn gehen dort nicht.`;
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

/** Bewegung eines Songs gegenüber den Top 5 davor */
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
 * Bewegung gegenüber den jüngsten früheren Top 5 (`earlier[0]`): der Woche, des Monats … davor.
 * `earlier` enthält alle früheren, die jüngsten zuerst; daran erkennt man, wer wieder dabei ist.
 * Ohne frühere null – dann wäre jeder Song „neu“.
 */
export function movementOf(songId: number, lists: Top5Lists, earlier: readonly Top5Lists[]): Movement | null {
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
  const seen = earlier.some((entry) => rankingOf(entry).includes(songId));
  return seen ? { kind: 'back' } : { kind: 'new' };
}

export interface MovementText {
  /** Kurz fürs Abzeichen: „Neu“, „▲ 2“ */
  badge: string;
  /** Ausgeschrieben für Tooltip und Screenreader */
  label: string;
  tone: 'new' | 'up' | 'down' | 'same';
}

/** Texte zur Bewegung; `inPrevious` nennt die Top 5 davor im Satz: „in KW 47“, „im November 2026“. */
export function describeMovement(movement: Movement, inPrevious: string): MovementText {
  switch (movement.kind) {
    case 'new':
      return { badge: 'Neu', label: 'Zum ersten Mal dabei', tone: 'new' };
    case 'back':
      return { badge: 'Wieder da', label: 'Wieder dabei', tone: 'new' };
    case 'up':
      return {
        badge: `▲ ${movement.places}`,
        label: `${movement.places === 1 ? 'Einen Platz' : `${movement.places} Plätze`} höher als ${inPrevious}`,
        tone: 'up',
      };
    case 'down':
      return {
        badge: `▼ ${movement.places}`,
        label: `${movement.places === 1 ? 'Einen Platz' : `${movement.places} Plätze`} tiefer als ${inPrevious}`,
        tone: 'down',
      };
    case 'same':
      return { badge: '=', label: `Wie ${inPrevious}`, tone: 'same' };
    case 'promoted':
      return { badge: '▲', label: `Aufgestiegen – ${inPrevious} bei den Honorable Mentions`, tone: 'up' };
    case 'dropped':
      return { badge: '▼', label: `Abgerutscht – ${inPrevious} noch in den Top 5`, tone: 'down' };
  }
}

/** In so vielen Wochen bis einschließlich `upTo` stand der Song in den Top 5. */
export function weeksInTop(songId: number, weeks: readonly Top5Week[], upTo: string): number {
  return weeks.filter((week) => week.weekStart <= upTo && week.top.includes(songId)).length;
}

/** Ein Song, den die Auswahl zuerst anbietet, und der Grund dafür */
export interface Suggestion {
  songId: number;
  /** „KW 47: Platz 2“, „18 Punkte · 2 Wochen“ */
  hint: string;
}

/** Die Songs früherer Top 5 als Vorschläge: „KW 47: Platz 2“, „KW 47: Honorable Mention“ */
export function suggestFrom(lists: Top5Lists, label: string): Suggestion[] {
  return [
    ...lists.top.map((songId, index) => ({ songId, hint: `${label}: Platz ${index + 1}` })),
    ...lists.mentions.map((songId) => ({ songId, hint: `${label}: Honorable Mention` })),
  ];
}

/** Ein Song in der Auswahl; `hint` nennt den Grund, wenn er vorgeschlagen ist. */
export interface PickerEntry {
  song: Song;
  hint: string | null;
}

interface PickerOptions {
  /** Schon gewählte Songs; sie werden nicht angeboten. */
  chosen: Top5Lists;
  /** Stehen oben, in dieser Reihenfolge */
  suggestions: readonly Suggestion[];
  /** Platz aus dem Vergleichen für die Sortierung nach Bewertung */
  rankings?: ReadonlyMap<number, SongRanking>;
}

/**
 * Songs für die Auswahl, ohne die schon gewählten: erst die vorgeschlagenen, dann alle übrigen
 * nach Bewertung samt Platz aus dem Vergleichen.
 */
export function pickerEntries(songs: Song[], { chosen, suggestions, rankings }: PickerOptions): PickerEntry[] {
  const taken = new Set(rankingOf(chosen));
  const available = new Map(songs.filter((song) => !taken.has(song.id)).map((song) => [song.id, song]));
  const suggested = suggestions.flatMap(({ songId, hint }) => {
    const song = available.get(songId);
    return song ? [{ song, hint }] : [];
  });
  for (const { song } of suggested) available.delete(song.id);
  const rest = sortSongs([...available.values()], { key: 'rating', descending: true }, rankings);
  return [...suggested, ...rest.map((song) => ({ song, hint: null }))];
}
