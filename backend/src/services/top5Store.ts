// Top 5 der Woche (Migration 015): Platz 1 bis 5 stehen auf Position 1 bis 5, die Honorable
// Mentions ab Position 6. Nach dem Löschen eines Songs dürfen Lücken entstehen; gelesen wird
// immer in der Reihenfolge der Positionen, geschrieben wieder lückenlos.

import type { Queryable } from '../db.ts';
import { TOP5_SIZE, type Top5Input } from '../schemas.ts';
import type { Top5Week } from '../types.ts';

/** Beliebige, aber feste Zahl: Änderungen derselben Woche laufen nacheinander. */
const TOP5_LOCK_ID = 487_215_015;

interface Top5Row {
  week_start: string;
  top: number[];
  mentions: number[];
}

const SELECT_WEEKS = `
  SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start,
         COALESCE(array_agg(song_id ORDER BY position) FILTER (WHERE position <= ${TOP5_SIZE}), '{}') AS top,
         COALESCE(array_agg(song_id ORDER BY position) FILTER (WHERE position > ${TOP5_SIZE}), '{}') AS mentions
    FROM top5_songs`;

function toWeek(row: Top5Row): Top5Week {
  return { weekStart: row.week_start, top: row.top, mentions: row.mentions };
}

/** Alle Wochen mit einer Wahl, die jüngste zuerst */
export async function listTop5Weeks(db: Queryable): Promise<Top5Week[]> {
  const { rows } = await db.query<Top5Row>(`${SELECT_WEEKS} GROUP BY week_start ORDER BY week_start DESC`);
  return rows.map(toWeek);
}

/** Die Woche, leer, wenn für sie noch nichts gewählt ist */
export async function getTop5Week(db: Queryable, weekStart: string): Promise<Top5Week> {
  const { rows } = await db.query<Top5Row>(`${SELECT_WEEKS} WHERE week_start = $1 GROUP BY week_start`, [weekStart]);
  const row = rows[0];
  return row ? toWeek(row) : { weekStart, top: [], mentions: [] };
}

/**
 * Muss in einer Transaktion laufen. Ersetzt die Top 5 und Honorable Mentions der Woche; ohne
 * Songs gilt die Woche wieder als nicht gewählt.
 */
export async function saveTop5Week(db: Queryable, weekStart: string, input: Top5Input): Promise<Top5Week> {
  await db.query(`SELECT pg_advisory_xact_lock($1, $2::date - date '2000-01-03')`, [TOP5_LOCK_ID, weekStart]);
  await db.query('DELETE FROM top5_songs WHERE week_start = $1', [weekStart]);
  await db.query(
    `INSERT INTO top5_songs (week_start, song_id, position)
     SELECT $1::date, t.song_id, t.position
       FROM unnest($2::integer[]) WITH ORDINALITY AS t(song_id, position)
     UNION ALL
     SELECT $1::date, m.song_id, m.position + ${TOP5_SIZE}
       FROM unnest($3::integer[]) WITH ORDINALITY AS m(song_id, position)`,
    [weekStart, input.top, input.mentions],
  );
  return getTop5Week(db, weekStart);
}
