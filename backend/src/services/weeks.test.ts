import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isCalendarDate, isMonday, isPeriodStart, latestWeekStart, periodOfWeek, weekStartOf } from './weeks.ts';

describe('Wochen der Top 5', () => {
  test('erkennt echte Kalenderdaten und Montage', () => {
    assert.equal(isCalendarDate('2026-11-23'), true);
    assert.equal(isCalendarDate('2026-02-30'), false);
    assert.equal(isCalendarDate('2026-13-01'), false);
    assert.equal(isCalendarDate('23.11.2026'), false);
    assert.equal(isCalendarDate('0099-01-05'), false);
    assert.equal(isMonday('2026-11-23'), true);
    assert.equal(isMonday('2026-11-24'), false);
    assert.equal(isMonday('2026-02-30'), false);
  });

  test('der Montag einer Woche, auch über den Jahreswechsel', () => {
    assert.equal(weekStartOf(new Date('2026-11-23T00:00:00Z')), '2026-11-23');
    assert.equal(weekStartOf(new Date('2026-11-29T23:59:59Z')), '2026-11-23');
    assert.equal(weekStartOf(new Date('2027-01-01T12:00:00Z')), '2026-12-28');
  });

  test('eine neue Woche gilt als begonnen, sobald irgendwo schon Montag ist', () => {
    // Sonntag 23:30 UTC ist in Berlin schon Montag 0:30.
    assert.equal(latestWeekStart(new Date('2026-11-29T23:30:00Z')), '2026-11-30');
    // Sonntagmittag ist noch nirgends Montag.
    assert.equal(latestWeekStart(new Date('2026-11-29T09:00:00Z')), '2026-11-23');
    assert.equal(latestWeekStart(new Date('2026-11-25T12:00:00Z')), '2026-11-23');
  });

  test('eine Woche gehört zu dem Monat, Quartal und Jahr, in dem ihr Donnerstag liegt', () => {
    // KW 49: Montag noch im November, Donnerstag schon im Dezember
    assert.equal(periodOfWeek('month', '2026-11-30'), '2026-12-01');
    // KW 40: Donnerstag ist der 1. Oktober, der erste Tag des 4. Quartals
    assert.equal(periodOfWeek('quarter', '2026-09-28'), '2026-10-01');
    assert.equal(periodOfWeek('quarter', '2026-09-21'), '2026-07-01');
    // KW 53/2026 reicht bis zum 3. Januar, zählt aber ganz zu 2026.
    assert.equal(periodOfWeek('month', '2026-12-28'), '2026-12-01');
    assert.equal(periodOfWeek('year', '2026-12-28'), '2026-01-01');
    assert.equal(periodOfWeek('year', '2027-01-04'), '2027-01-01');
    // KW 1/2026 beginnt schon im Dezember 2025.
    assert.equal(periodOfWeek('year', '2025-12-29'), '2026-01-01');
  });

  test('erkennt den ersten Tag eines Zeitraums', () => {
    assert.equal(isPeriodStart('month', '2026-11-01'), true);
    assert.equal(isPeriodStart('month', '2026-11-02'), false);
    assert.equal(isPeriodStart('quarter', '2026-10-01'), true);
    assert.equal(isPeriodStart('quarter', '2026-11-01'), false);
    assert.equal(isPeriodStart('year', '2026-01-01'), true);
    assert.equal(isPeriodStart('year', '2026-04-01'), false);
    assert.equal(isPeriodStart('month', '2026-13-01'), false);
  });
});
