import type { Queryable } from '../db.ts';
import type { ComparisonInput } from '../schemas.ts';
import type { Comparison, ComparisonResult, SongRanking } from '../types.ts';
import { rankSongs, type RankingSong } from './ranking.ts';

interface ComparisonRow {
  id: number;
  left_song_id: number;
  right_song_id: number;
  result: ComparisonResult;
  created_at: Date;
}

const COLUMNS = 'id, left_song_id, right_song_id, result, created_at';

function toComparison(row: ComparisonRow): Comparison {
  return {
    id: row.id,
    leftSongId: row.left_song_id,
    rightSongId: row.right_song_id,
    result: row.result,
    createdAt: row.created_at,
  };
}

/** Sterne aller Songs und alle Vergleiche, der älteste zuerst. */
export async function loadRankingInput(db: Queryable): Promise<{ songs: RankingSong[]; comparisons: Comparison[] }> {
  const [songs, comparisons] = await Promise.all([
    db.query<RankingSong>('SELECT id, rating FROM songs ORDER BY id'),
    db.query<ComparisonRow>(`SELECT ${COLUMNS} FROM comparisons ORDER BY created_at, id`),
  ]);
  return { songs: songs.rows, comparisons: comparisons.rows.map(toComparison) };
}

/** Platz jedes Songs in seiner Sternstufe, frisch aus allen Vergleichen berechnet. */
export async function loadRankings(db: Queryable, now: Date = new Date()): Promise<Map<number, SongRanking>> {
  const { songs, comparisons } = await loadRankingInput(db);
  return rankSongs(songs, comparisons, now);
}

export async function insertComparison(db: Queryable, input: ComparisonInput): Promise<Comparison> {
  const { rows } = await db.query<ComparisonRow>(
    `INSERT INTO comparisons (left_song_id, right_song_id, result) VALUES ($1, $2, $3) RETURNING ${COLUMNS}`,
    [input.leftSongId, input.rightSongId, input.result],
  );
  return toComparison(rows[0]!);
}

/** Alle Vergleiche eines Songs, der jüngste zuerst. Eine geänderte Antwort behält ihre Stelle. */
export async function loadComparisonsOf(db: Queryable, songId: number): Promise<Comparison[]> {
  const { rows } = await db.query<ComparisonRow>(
    `SELECT ${COLUMNS} FROM comparisons WHERE left_song_id = $1 OR right_song_id = $1 ORDER BY id DESC`,
    [songId],
  );
  return rows.map(toComparison);
}

/**
 * Ändert eine Antwort. Sie zählt danach wie eine von heute, denn sie sagt, welchen Song man jetzt
 * lieber hört. null, wenn es den Vergleich nicht gibt.
 */
export async function updateComparison(db: Queryable, id: number, result: ComparisonResult): Promise<Comparison | null> {
  const { rows } = await db.query<ComparisonRow>(
    `UPDATE comparisons SET result = $2, created_at = now() WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, result],
  );
  return rows[0] ? toComparison(rows[0]) : null;
}

export async function deleteComparison(db: Queryable, id: number): Promise<boolean> {
  const result = await db.query('DELETE FROM comparisons WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}
