import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isCalendarDate, isMonday, latestWeekStart, weekStartOf } from './weeks.ts';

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
});
