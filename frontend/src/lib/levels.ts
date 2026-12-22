// Sternstufen zur Auswahl: „Alle“, „5 ★“ bis „1 ★“ und „Ohne Sterne“. Der Zwischenstand zeigt eine
// davon, beim Vergleichen lassen sich mehrere zusammenstellen.

/** Songs mit so vielen Sternen oder die ohne */
export type Level = number | 'unrated';

/** Alle Songs oder eine Stufe */
export type LevelFilter = 'all' | Level;

export interface LevelOption {
  filter: LevelFilter;
  label: string;
  /** So viele Songs gehören dazu. */
  count: number;
}

/** Die höchste zuerst */
const LEVELS: readonly Level[] = [5, 4, 3, 2, 1, 'unrated'];

export function levelOf(rating: number | null): Level {
  return rating ?? 'unrated';
}

/** Was zur Wahl steht: „Alle“, „4 ★“, „Ohne Sterne“. Stufen ohne Songs fehlen, außer sie sind schon gewählt. */
export function levelOptions(ratings: ReadonlyArray<number | null>, selected: readonly Level[] = []): LevelOption[] {
  const levels = LEVELS.map((level) => ({
    filter: level,
    label: level === 'unrated' ? 'Ohne Sterne' : `${level} ★`,
    count: ratings.filter((rating) => levelOf(rating) === level).length,
  }));
  return [
    { filter: 'all', label: 'Alle', count: ratings.length },
    ...levels.filter(({ filter, count }) => count > 0 || selected.includes(filter)),
  ];
}

/**
 * Die neue Auswahl nach einem Klick: Eine Stufe kommt dazu oder fällt wieder weg. Leer heißt alle
 * Songs. Das gilt auch, wenn man die letzte Stufe abwählt oder jede einzeln gewählt hat.
 */
export function toggleLevel(selected: readonly Level[], chosen: LevelFilter, options: readonly LevelOption[]): Level[] {
  if (chosen === 'all') return [];
  const next = LEVELS.filter((level) => (level === chosen) !== selected.includes(level));
  const complete = options.every(({ filter, count }) => filter === 'all' || count === 0 || next.includes(filter));
  return complete ? [] : next;
}

/**
 * Kann ein Paar mit diesen Sternen in der Auswahl vorkommen? Songs ohne Sterne treten gegen die
 * gewählten Stufen an; ist keine gewählt, gegen alle.
 */
export function pairFits(selected: readonly Level[], left: number | null, right: number | null): boolean {
  if (selected.length === 0) return true;
  if (selected.every((level) => level === 'unrated')) return left === null || right === null;
  return selected.includes(levelOf(left)) && selected.includes(levelOf(right));
}

/** „5,4,unrated“, für die API und zum Merken */
export function formatLevels(levels: readonly Level[]): string {
  return levels.join(',');
}

/** Das Gegenstück zu formatLevels; was keine Stufe ist, fällt weg. */
export function parseLevels(text: string | null): Level[] {
  const parts = (text ?? '').split(',');
  return LEVELS.filter((level) => parts.includes(String(level)));
}
