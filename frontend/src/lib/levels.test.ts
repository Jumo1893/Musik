import { describe, expect, test } from 'vitest';
import { formatLevels, levelOptions, pairFits, parseLevels, toggleLevel, type Level, type LevelFilter } from './levels.ts';

// Zwei Songs mit 5 Sternen, drei mit 4, einer mit 2 und zwei ohne; 3 Sterne und 1 Stern hat keiner.
const ratings = [4, null, 5, 4, 2, 5, null, 4];

describe('Stufen zur Wahl', () => {
  test('alle zusammen und jede Stufe, die es gibt, mit der Zahl der Songs', () => {
    expect(levelOptions(ratings)).toEqual([
      { filter: 'all', label: 'Alle', count: 8 },
      { filter: 5, label: '5 ★', count: 2 },
      { filter: 4, label: '4 ★', count: 3 },
      { filter: 2, label: '2 ★', count: 1 },
      { filter: 'unrated', label: 'Ohne Sterne', count: 2 },
    ]);
  });

  test('eine gewählte Stufe bleibt stehen, auch wenn es keinen Song mehr darin gibt', () => {
    const options = levelOptions([5, 5], ['unrated']);
    expect(options.map(({ label, count }) => `${label}: ${count}`)).toEqual(['Alle: 2', '5 ★: 2', 'Ohne Sterne: 0']);
  });
});

describe('Auswahl beim Vergleichen', () => {
  const options = levelOptions(ratings);
  /** Klickt nacheinander auf die Knöpfe, angefangen bei „Alle“. */
  const click = (...filters: LevelFilter[]) => filters.reduce<Level[]>((levels, filter) => toggleLevel(levels, filter, options), []);

  test('jeder Klick nimmt eine Stufe dazu, der zweite auf dieselbe nimmt sie wieder heraus', () => {
    expect(click(5)).toEqual([5]);
    expect(click(5, 'unrated')).toEqual([5, 'unrated']);
    expect(click(5, 'unrated', 4)).toEqual([5, 4, 'unrated']);
    expect(click(5, 'unrated', 4, 5)).toEqual([4, 'unrated']);
  });

  test('„Alle“, die letzte abgewählte und die letzte fehlende Stufe führen zurück zu allen Songs', () => {
    expect(click(5, 'unrated', 'all')).toEqual([]);
    expect(click(5, 5)).toEqual([]);
    // 3 Sterne und 1 Stern hat kein Song, sie fehlen also nicht.
    expect(click(5, 4, 2)).toEqual([5, 4, 2]);
    expect(click(5, 4, 2, 'unrated')).toEqual([]);
  });

  test('ein Paar passt, wenn beide Songs aus gewählten Stufen kommen', () => {
    expect(pairFits([], 3, null)).toBe(true);
    expect(pairFits([5], 5, 5)).toBe(true);
    expect(pairFits([5], 5, 4)).toBe(false);
    expect(pairFits([5], 5, null)).toBe(false);
    expect(pairFits([5, 'unrated'], null, 5)).toBe(true);
    expect(pairFits([5, 'unrated'], null, 4)).toBe(false);
  });

  test('sind nur die ohne Sterne gewählt, ist jeder Gegner recht', () => {
    expect(pairFits(['unrated'], null, 4)).toBe(true);
    expect(pairFits(['unrated'], 2, null)).toBe(true);
    expect(pairFits(['unrated'], 4, 4)).toBe(false);
  });

  test('gemerkt wird sie als Text; was keine Stufe ist, fällt weg', () => {
    expect(formatLevels([5, 4, 'unrated'])).toBe('5,4,unrated');
    expect(parseLevels('5,4,unrated')).toEqual([5, 4, 'unrated']);
    expect(formatLevels([])).toBe('');
    for (const text of ['', null, 'alle', '6,0,-1']) expect(parseLevels(text)).toEqual([]);
  });
});
