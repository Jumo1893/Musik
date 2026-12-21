// Top 5 der Wochen (Migration 015) und die von Hand angepassten Top 5 für Monat, Quartal und Jahr
// (Migration 016). In beiden Tabellen stehen Platz 1 bis 5 auf Position 1 bis 5, die Honorable
// Mentions ab Position 6. Nach dem Löschen eines Songs dürfen Lücken entstehen; gelesen wird
// immer in der Reihenfolge der Positionen, geschrieben wieder lückenlos.

import type { Queryable } from '../db.ts';
import { TOP5_SIZE, type Top5Input } from '../schemas.ts';
import type { Top5Period, Top5Week } from '../types.ts';

/** Beliebige, aber feste Zahl: Änderungen derselben Woche bzw. desselben Zeitraums laufen nacheinander. */
const TOP5_LOCK_ID = 487_215_015;

/** Beide Listen eines Eintrags, aus seinen Zeilen zusammengefasst */
const LISTS = `
  COALESCE(array_agg(song_id ORDER BY position) FILTER (WHERE position <= ${TOP5_SIZE}), '{}') AS top,
  COALESCE(array_agg(song_id ORDER BY position) FILTER (WHERE position > ${TOP5_SIZE}), '{}') AS mentions`;

/** Zeilen für beide Listen, die als Parameter $1 (Top 5) und $2 (Honorable Mentions) übergeben werden */
const NUMBERED_SONGS = `
  SELECT song_id, position
    FROM unnest($1::integer[]) WITH ORDINALITY AS top(song_id, position)
   UNION ALL
  SELECT song_id, position + ${TOP5_SIZE}
    FROM unnest($2::integer[]) WITH ORDINALITY AS mentions(song_id, position)`;

function lock(db: Queryable, entry: string): Promise<unknown> {
  return db.query('SELECT pg_advisory_xact_lock($1, hashtext($2))', [TOP5_LOCK_ID, entry]);
}

// --- Wochen ------------------------------------------------------------------

interface WeekRow {
  week_start: string;
  top: number[];
  mentions: number[];
}

const SELECT_WEEKS = `SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, ${LISTS} FROM top5_songs`;

function toWeek(row: WeekRow): Top5Week {
  return { weekStart: row.week_start, top: row.top, mentions: row.mentions };
}

/** Alle Wochen mit einer Wahl, die jüngste zuerst */
export async function listTop5Weeks(db: Queryable): Promise<Top5Week[]> {
  const { rows } = await db.query<WeekRow>(`${SELECT_WEEKS} GROUP BY week_start ORDER BY week_start DESC`);
  return rows.map(toWeek);
}

/**
 * Muss in einer Transaktion laufen. Ersetzt die Top 5 und Honorable Mentions der Woche; ohne
 * Songs gilt die Woche wieder als nicht gewählt.
 */
export async function saveTop5Week(db: Queryable, weekStart: string, input: Top5Input): Promise<Top5Week> {
  await lock(db, `week ${weekStart}`);
  await db.query('DELETE FROM top5_songs WHERE week_start = $1', [weekStart]);
  await db.query(
    `INSERT INTO top5_songs (week_start, song_id, position)
     SELECT $3::date, song_id, position FROM (${NUMBERED_SONGS}) AS songs`,
    [input.top, input.mentions, weekStart],
  );
  return { weekStart, ...input };
}

// --- Monat, Quartal, Jahr ------------------------------------------------------

interface PeriodRow {
  kind: Top5Period['kind'];
  period_start: string;
  top: number[];
  mentions: number[];
}

/** Alle von Hand angepassten Zeiträume, der jüngste zuerst */
export async function listTop5Periods(db: Queryable): Promise<Top5Period[]> {
  const { rows } = await db.query<PeriodRow>(
    `SELECT kind, to_char(period_start, 'YYYY-MM-DD') AS period_start, ${LISTS}
       FROM top5_period_songs p
      GROUP BY kind, p.period_start
      ORDER BY p.period_start DESC, kind`,
  );
  return rows.map((row) => ({ kind: row.kind, start: row.period_start, top: row.top, mentions: row.mentions }));
}

/**
 * Muss in einer Transaktion laufen. Ersetzt die angepasste Liste des Zeitraums; ohne Songs gilt
 * wieder die Auswertung der Wochen.
 */
export async function saveTop5Period(
  db: Queryable,
  period: Pick<Top5Period, 'kind' | 'start'>,
  input: Top5Input,
): Promise<Top5Period> {
  await lock(db, `${period.kind} ${period.start}`);
  await db.query('DELETE FROM top5_period_songs WHERE kind = $1 AND period_start = $2', [period.kind, period.start]);
  await db.query(
    `INSERT INTO top5_period_songs (kind, period_start, song_id, position)
     SELECT $3::text, $4::date, song_id, position FROM (${NUMBERED_SONGS}) AS songs`,
    [input.top, input.mentions, period.kind, period.start],
  );
  return { kind: period.kind, start: period.start, ...input };
}
