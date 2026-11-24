// Stimmungsfeld: die Stimmung (1 düster bis 5 euphorisch) nach rechts, die Energie (1 bis 5) nach
// oben – das in der Musikpsychologie übliche Modell aus Valenz und Erregung. Neun benannte Bereiche
// fassen die 25 Kästchen grob zusammen. Namen und Grenzen stehen nur hier, damit Song-Dialog,
// Generator, Auswertung und später das Vorschätzen aus den alten Kategorien (E7) dieselben
// Begriffe nutzen.

import type { GeneratorCriteria } from '../types.ts';

export const MOOD_LABELS = ['düster', 'melancholisch', 'gemischt', 'heiter', 'euphorisch'] as const;

/** Stufen der Stimmung von links (düster) nach rechts (euphorisch) */
export const MOOD_STEPS = [1, 2, 3, 4, 5] as const;
/** Stufen der Energie von oben (sehr energiegeladen) nach unten (sehr ruhig) */
export const ENERGY_STEPS_TOP_DOWN = [5, 4, 3, 2, 1] as const;

/** Benannter Bereich des Feldes, etwa „fröhlich“: Stimmung 4–5 bei Energie 3. */
export interface MoodRegion {
  name: string;
  moodMin: number;
  moodMax: number;
  energyMin: number;
  energyMax: number;
}

/** Stimmung: düster (1–2), gemischt (3), heiter (4–5) */
const MOOD_BANDS = [
  [1, 2],
  [3, 3],
  [4, 5],
] as const;
/** Energie von oben nach unten: hoch (4–5), mittel (3), niedrig (1–2) */
const ENERGY_BANDS = [
  [4, 5],
  [3, 3],
  [1, 2],
] as const;
/** Namen der Bereiche, Zeile für Zeile von oben nach unten, jeweils von düster nach heiter */
const REGION_NAMES = [
  ['wütend', 'aufpushend', 'euphorisch'],
  ['melancholisch', 'bittersüß', 'fröhlich'],
  ['traurig', 'nachdenklich', 'entspannt'],
] as const;

/** Die neun Bereiche in derselben Reihenfolge wie REGION_NAMES. */
export const MOOD_REGIONS: readonly MoodRegion[] = ENERGY_BANDS.flatMap(([energyMin, energyMax], row) =>
  MOOD_BANDS.map(([moodMin, moodMax], column) => ({
    name: REGION_NAMES[row]![column]!,
    moodMin,
    moodMax,
    energyMin,
    energyMax,
  })),
);

function bandIndex(bands: readonly (readonly [number, number])[], value: number): number {
  return bands.findIndex(([min, max]) => value >= min && value <= max);
}

/** Bereich eines Kästchens; Werte außerhalb von 1 bis 5 gibt es nicht. */
export function regionOf(mood: number, energy: number): MoodRegion {
  const row = bandIndex(ENERGY_BANDS, energy);
  const column = bandIndex(MOOD_BANDS, mood);
  return MOOD_REGIONS[row * MOOD_BANDS.length + column]!;
}

/**
 * Zeile und Spalte des Bereichs im 3 × 3-Raster der Bereiche (für die Schattierung im Feld und
 * die Anordnung der Schnellwahl).
 */
export function regionPosition(region: MoodRegion): { row: number; column: number } {
  const index = MOOD_REGIONS.indexOf(region);
  return { row: Math.floor(index / MOOD_BANDS.length), column: index % MOOD_BANDS.length };
}

type MoodRange = Pick<GeneratorCriteria, 'moodMin' | 'moodMax' | 'energyMin' | 'energyMax'>;

/** Kriterien des Generators für einen Bereich (Schnellwahl). */
export function regionCriteria(region: MoodRegion): MoodRange {
  return { moodMin: region.moodMin, moodMax: region.moodMax, energyMin: region.energyMin, energyMax: region.energyMax };
}

/**
 * Der Bereich, dem Stimmung und Energie der Kriterien genau entsprechen; null, sobald eine Grenze
 * abweicht. Gespeicherte Kriterien von vor der Stimmung haben moodMin und moodMax nicht.
 */
export function regionOfCriteria(criteria: Partial<MoodRange>): MoodRegion | null {
  return (
    MOOD_REGIONS.find(
      (region) =>
        (criteria.moodMin ?? null) === region.moodMin &&
        (criteria.moodMax ?? null) === region.moodMax &&
        (criteria.energyMin ?? null) === region.energyMin &&
        (criteria.energyMax ?? null) === region.energyMax,
    ) ?? null
  );
}

/** „Stimmung 4–5, Energie 3“ */
export function describeRegionRange(region: MoodRegion): string {
  const span = (min: number, max: number) => (min === max ? `${min}` : `${min}–${max}`);
  return `Stimmung ${span(region.moodMin, region.moodMax)}, Energie ${span(region.energyMin, region.energyMax)}`;
}

/** Schlüssel eines Kästchens, z. B. „4-3“ für Stimmung 4 und Energie 3. */
export function cellKey(mood: number, energy: number): string {
  return `${mood}-${energy}`;
}

/** Songs je Kästchen; Songs ohne Stimmung oder ohne Energie liegen nicht im Feld. */
export function songsByCell<T extends { mood: number | null; energy: number | null }>(songs: readonly T[]): Map<string, T[]> {
  const cells = new Map<string, T[]>();
  for (const song of songs) {
    if (song.mood === null || song.energy === null) continue;
    const key = cellKey(song.mood, song.energy);
    const cell = cells.get(key);
    if (cell) cell.push(song);
    else cells.set(key, [song]);
  }
  return cells;
}

/** Nächstes Kästchen in Pfeilrichtung; am Rand bleibt es stehen. Nach oben heißt: mehr Energie. */
export function moveInField(
  mood: number,
  energy: number,
  key: string,
): { mood: number; energy: number } | null {
  const clamp = (value: number) => Math.min(5, Math.max(1, value));
  switch (key) {
    case 'ArrowLeft':
      return { mood: clamp(mood - 1), energy };
    case 'ArrowRight':
      return { mood: clamp(mood + 1), energy };
    case 'ArrowUp':
      return { mood, energy: clamp(energy + 1) };
    case 'ArrowDown':
      return { mood, energy: clamp(energy - 1) };
    case 'Home':
      return { mood: 1, energy };
    case 'End':
      return { mood: 5, energy };
    default:
      return null;
  }
}
