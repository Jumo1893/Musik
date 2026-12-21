import { describe, expect, test } from 'vitest';
import type { Top5Period, Top5Week } from '../types.ts';
import {
  addPeriods,
  inPeriod,
  latestWeekOf,
  parsePeriod,
  PERIOD_KINDS,
  periodLabel,
  periodOfWeek,
  periodPath,
  weeksLabel,
  weeksOf,
} from './periods.ts';
import { evaluatedLists, evaluateWeeks, periodTop5s, scoreDetails, scoreText, weeksInPeriod } from './top5Periods.ts';
import { addWeeks } from './weeks.ts';

const week = (weekStart: string, top: number[], mentions: number[] = []): Top5Week => ({ weekStart, top, mentions });

describe('Monat, Quartal und Jahr', () => {
  test('eine Woche gehört zu dem Zeitraum, in dem ihr Donnerstag liegt', () => {
    // KW 49 beginnt am 30. November, ihr Donnerstag ist der 3. Dezember.
    expect(periodOfWeek('month', '2026-11-30')).toBe('2026-12-01');
    expect(periodOfWeek('month', '2026-11-23')).toBe('2026-11-01');
    expect(periodOfWeek('quarter', '2026-09-28')).toBe('2026-10-01');
    expect(periodOfWeek('quarter', '2026-09-21')).toBe('2026-07-01');
    // KW 53/2026 reicht in den Januar, KW 1/2026 begann im Dezember 2025.
    expect(periodOfWeek('year', '2026-12-28')).toBe('2026-01-01');
    expect(periodOfWeek('year', '2025-12-29')).toBe('2026-01-01');
  });

  test('die Wochen eines Zeitraums schließen lückenlos an den nächsten an', () => {
    expect(weeksOf('month', '2026-12-01')).toEqual({ first: '2026-11-30', last: '2026-12-28' });
    expect(weeksLabel('month', '2026-12-01')).toBe('KW 49–53');
    expect(weeksLabel('quarter', '2026-10-01')).toBe('KW 40–53');
    expect(weeksLabel('year', '2026-01-01')).toBe('KW 1–53');
    expect(weeksLabel('year', '2027-01-01')).toBe('KW 1–52');

    // Über drei Jahre: Jede Woche liegt in genau dem Zeitraum, dessen erste bis letzte Woche sie umfasst.
    for (const kind of PERIOD_KINDS) {
      for (let monday = '2025-01-06'; monday < '2028-01-03'; monday = addWeeks(monday, 1)) {
        const start = periodOfWeek(kind, monday);
        const { first, last } = weeksOf(kind, start);
        expect(first <= monday && monday <= last, `${kind} ${monday}`).toBe(true);
        expect(weeksOf(kind, addPeriods(kind, start, 1)).first).toBe(addWeeks(last, 1));
      }
    }
  });

  test('vor und zurück, auch über den Jahreswechsel', () => {
    expect(addPeriods('month', '2026-12-01', 1)).toBe('2027-01-01');
    expect(addPeriods('month', '2027-01-01', -1)).toBe('2026-12-01');
    expect(addPeriods('quarter', '2026-10-01', 1)).toBe('2027-01-01');
    expect(addPeriods('quarter', '2027-01-01', -1)).toBe('2026-10-01');
    expect(addPeriods('year', '2026-01-01', -1)).toBe('2025-01-01');
  });

  test('Namen, im Satz und in der Adresse', () => {
    expect(periodLabel('month', '2026-12-01')).toBe('Dezember 2026');
    expect(periodLabel('month', '2026-11-01', '2026-12-01')).toBe('November');
    expect(periodLabel('month', '2026-12-01', '2027-01-01')).toBe('Dezember 2026');
    expect(periodLabel('quarter', '2026-10-01')).toBe('4. Quartal 2026');
    expect(periodLabel('year', '2026-01-01', '2026-01-01')).toBe('2026');
    expect(inPeriod('quarter', '2026-07-01')).toBe('im 3. Quartal 2026');
    expect(inPeriod('year', '2026-01-01')).toBe('2026');

    const currentWeek = '2026-12-21';
    expect(periodPath('month', '2026-12-01', currentWeek)).toBe('/top5/monat');
    expect(periodPath('month', '2026-11-01', currentWeek)).toBe('/top5/monat/2026-11');
    expect(periodPath('quarter', '2026-07-01', currentWeek)).toBe('/top5/quartal/2026-3');
    expect(periodPath('year', '2025-01-01', currentWeek)).toBe('/top5/jahr/2025');
    expect(parsePeriod('month', '2026-11')).toBe('2026-11-01');
    expect(parsePeriod('quarter', '2026-3')).toBe('2026-07-01');
    expect(parsePeriod('year', '2025')).toBe('2025-01-01');
    expect([parsePeriod('month', '2026-13'), parsePeriod('quarter', '2026-5'), parsePeriod('year', '26')]).toEqual([null, null, null]);
  });

  test('beim Umschalten hält die jüngste begonnene Woche die Stelle', () => {
    expect(latestWeekOf('month', '2026-11-01', '2026-12-21')).toBe('2026-11-23');
    expect(latestWeekOf('month', '2026-12-01', '2026-12-21')).toBe('2026-12-21');
    expect(latestWeekOf('year', '2025-01-01', '2026-12-21')).toBe('2025-12-22');
  });
});

describe('Auswertung der Wochen', () => {
  test('zählt Punkte nach Platz zusammen: 10, 8, 6, 4, 2 und 1 für Honorable Mentions', () => {
    const scores = evaluateWeeks([week('2026-12-21', [2, 1, 3, 4, 5], [6]), week('2026-12-14', [1, 2, 7], [3])]);
    expect(scores.map((score) => [score.songId, score.points])).toEqual([
      // Song 2 und 1 haben je 18 Punkte und einmal Platz 1; zuletzt stand 2 vorn.
      [2, 18],
      [1, 18],
      [3, 7],
      [7, 6],
      [4, 4],
      [5, 2],
      [6, 1],
    ]);
    expect(scores[2]).toEqual({ songId: 3, points: 7, weeksInTop: 1, weeksMentioned: 1, bestPlace: 3 });
    expect(evaluateWeeks([])).toEqual([]);
  });

  test('bei gleich vielen Punkten zählt erst der beste Platz, dann die Zahl der Wochen, dann wer zuletzt dabei war', () => {
    // 1: einmal Platz 1; 2: fünfmal Platz 5 – beide 10 Punkte
    const five = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
    const weeks = five.map((start, index) => week(start, index === 0 ? [1, 11, 12, 13, 2] : [20 + index, 30 + index, 40 + index, 50 + index, 2]));
    const ids = evaluateWeeks(weeks).map((score) => score.songId);
    expect(ids.indexOf(1)).toBeLessThan(ids.indexOf(2));
    // 11 und 31 bis 34 haben je einmal Platz 2; die jüngste Woche steht vorn.
    expect(ids.filter((id) => [11, 31, 32, 33, 34].includes(id))).toEqual([34, 33, 32, 31, 11]);
    // Honorable Mentions einer einzigen Woche behalten ihre Reihenfolge.
    expect(evaluateWeeks([week('2026-11-02', [], [9, 8, 7])]).map((score) => score.songId)).toEqual([9, 8, 7]);
  });

  test('die ersten fünf sind die Top 5, die nächsten fünf Honorable Mentions', () => {
    const scores = evaluateWeeks([week('2026-12-07', [1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12])]);
    expect(evaluatedLists(scores)).toEqual({ top: [1, 2, 3, 4, 5], mentions: [6, 7, 8, 9, 10] });
  });

  test('Texte je Song', () => {
    const [first, second, third] = evaluateWeeks([week('2026-12-14', [1, 2], [3]), week('2026-12-07', [1], [2])]);
    expect([scoreText(first!), scoreDetails(first!)]).toEqual(['20 Punkte · 2 Wochen', '2 Wochen in den Top 5, bester Platz 1']);
    expect([scoreText(second!), scoreDetails(second!)]).toEqual([
      '9 Punkte · 2 Wochen',
      '1 Woche in den Top 5, bester Platz 2 · 1 Woche bei den Honorable Mentions',
    ]);
    expect([scoreText(third!), scoreDetails(third!)]).toEqual(['1 Punkt · 1 Woche', '1 Woche bei den Honorable Mentions']);
  });

  test('ein Zeitraum kennt nur seine Wochen; Anpassungen ersetzen die Auswertung', () => {
    const weeks = [week('2026-12-21', [1, 2]), week('2026-11-30', [3]), week('2026-11-23', [4, 5]), week('2026-08-03', [6])];
    expect(weeksInPeriod('month', '2026-12-01', weeks).map((entry) => entry.weekStart)).toEqual(['2026-12-21', '2026-11-30']);

    const adjustments: Top5Period[] = [
      { kind: 'month', start: '2026-11-01', top: [5, 4], mentions: [] },
      // Ein Monat ganz ohne Wochen, von Hand gewählt
      { kind: 'month', start: '2025-06-01', top: [7], mentions: [] },
      // Gilt fürs Quartal, nicht für den Oktober
      { kind: 'quarter', start: '2026-10-01', top: [8], mentions: [9] },
    ];
    expect(periodTop5s('month', weeks, adjustments)).toEqual([
      { start: '2026-12-01', top: [1, 3, 2], mentions: [], adjusted: false, weekCount: 2 },
      { start: '2026-11-01', top: [5, 4], mentions: [], adjusted: true, weekCount: 1 },
      { start: '2026-08-01', top: [6], mentions: [], adjusted: false, weekCount: 1 },
      { start: '2025-06-01', top: [7], mentions: [], adjusted: true, weekCount: 0 },
    ]);
    expect(periodTop5s('quarter', weeks, adjustments).map((entry) => [entry.start, entry.top])).toEqual([
      ['2026-10-01', [8]],
      ['2026-07-01', [6]],
    ]);
    // Das Jahr zählt die Wochen, nicht die angepassten Monate.
    expect(periodTop5s('year', weeks, adjustments)).toEqual([
      { start: '2026-01-01', top: [1, 3, 4, 6, 2], mentions: [5], adjusted: false, weekCount: 4 },
    ]);
  });
});
