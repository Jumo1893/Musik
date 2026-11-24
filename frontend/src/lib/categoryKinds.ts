// Arten der Kategorien: Merkmal (was einen Song ausmacht), Anlass (wofür man ihn hört) und – bis die
// Skala „Stimmung“ sie ablöst – Stimmung. Hier stehen das Gruppieren für Dialog, Filter und
// Generator, die Höchstzahl der Merkmale je Song und die Grenze, ab der eine Kategorie kaum noch
// unterscheidet.

import type { Category, CategoryKind } from '../types.ts';
import { formatSongCount } from './format.ts';

/** Reihenfolge der Arten überall in der Oberfläche */
export const KIND_ORDER: readonly CategoryKind[] = ['feature', 'occasion', 'mood'];

export const KIND_LABELS: Record<CategoryKind, { one: string; many: string; hint: string }> = {
  feature: { one: 'Merkmal', many: 'Merkmale', hint: 'Was den Song ausmacht, etwa groovy, episch oder verträumt.' },
  occasion: { one: 'Anlass', many: 'Anlässe', hint: 'Wofür du den Song hörst, etwa Sport, Roadtrip oder Einschlafen.' },
  mood: {
    one: 'Stimmung',
    many: 'Stimmungen',
    hint: 'Bisherige Stimmungs-Kategorien; die Skala im Stimmungsfeld löst sie ab.',
  },
};

/** Standard, solange die Einstellungen noch laden: höchstens drei Merkmale je Song. */
export const DEFAULT_MAX_FEATURES = 3;

/** Ab diesem Anteil der Songs unterscheidet eine Kategorie kaum noch. */
export const COMMON_SHARE = 0.4;

export interface KindGroup {
  kind: CategoryKind;
  categories: Category[];
}

/** Kategorien nach Art in fester Reihenfolge; leere Arten fehlen, innerhalb einer Art bleibt die Reihenfolge. */
export function groupByKind(categories: readonly Category[]): KindGroup[] {
  return KIND_ORDER.map((kind) => ({ kind, categories: categories.filter((category) => category.kind === kind) })).filter(
    (group) => group.categories.length > 0,
  );
}

/** So viele der gewählten Kategorien sind Merkmale; unbekannte IDs zählen nicht. */
export function countFeatures(categoryIds: readonly number[], categories: ReadonlyMap<number, Category>): number {
  return categoryIds.filter((id) => categories.get(id)?.kind === 'feature').length;
}

/** Gewählte Kategorien eines Songs im Dialog */
export interface CategorySelection {
  categoryIds: number[];
  /** Merkmal über der Höchstzahl: Es kommt erst dazu, wenn ein anderes Merkmal abgewählt ist. */
  pending: number | null;
}

/**
 * Wählt eine Kategorie an oder ab. Ein Merkmal, das die Höchstzahl überschreiten würde, kommt nicht
 * sofort dazu, sondern wartet; ein zweiter Klick darauf verwirft es. Wird ein anderes Merkmal
 * abgewählt und ist danach Platz, rückt das wartende nach. Songs mit mehr Merkmalen als erlaubt
 * behalten sie; Neues kommt erst dazu, wenn genug abgewählt sind.
 */
export function toggleCategory(
  selection: CategorySelection,
  id: number,
  categories: ReadonlyMap<number, Category>,
  maxFeatures: number,
): CategorySelection {
  if (selection.categoryIds.includes(id)) {
    const categoryIds = selection.categoryIds.filter((existing) => existing !== id);
    const { pending } = selection;
    if (pending !== null && countFeatures(categoryIds, categories) < maxFeatures) {
      return { categoryIds: [...categoryIds, pending], pending: null };
    }
    return { categoryIds, pending };
  }
  if (selection.pending === id) return { ...selection, pending: null };
  if (categories.get(id)?.kind === 'feature' && countFeatures(selection.categoryIds, categories) >= maxFeatures) {
    return { ...selection, pending: id };
  }
  return { ...selection, categoryIds: [...selection.categoryIds, id] };
}

const NUMBER_WORDS = ['ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];

/** „Welche drei treffen am meisten zu?“ – passend zur eingestellten Höchstzahl */
export function whichFeaturesQuestion(maxFeatures: number): string {
  if (maxFeatures === 1) return 'Welches trifft am meisten zu?';
  const word = NUMBER_WORDS[maxFeatures - 1] ?? String(maxFeatures);
  return `Welche ${word} treffen am meisten zu?`;
}

/** Anteil einer Kategorie an der Bibliothek, etwa „58 von 92 Songs, 63 %“ */
export function describeShare(songCount: number, total: number): string {
  const percent = total === 0 ? 0 : Math.round((songCount / total) * 100);
  return `${songCount.toLocaleString('de-DE')} von ${formatSongCount(total)}, ${percent} %`;
}

/** Trägt so ein großer Teil der Bibliothek die Kategorie, dass sie Songs kaum noch unterscheidet? */
export function isCommon(songCount: number, total: number): boolean {
  return total > 0 && songCount / total >= COMMON_SHARE;
}
