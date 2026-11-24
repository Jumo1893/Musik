import { Router } from 'express';
import type { Pool } from '../db.ts';
import { notFound, parseId } from '../errors.ts';
import { comparisonInputSchema, nextPairQuerySchema } from '../schemas.ts';
import { deleteComparison, insertComparison, loadRankingInput } from '../services/comparisonStore.ts';
import { createRng } from '../services/generator.ts';
import { choosePair, rankSongs, type SongPair } from '../services/ranking.ts';
import type { RankingOverview } from '../types.ts';

const COMPARISON = 'Der Vergleich';

/** So viele zuletzt gespeicherte Vergleiche kommen auch in einer neuen Runde nicht gleich wieder. */
const RECENT_STORED = 10;

/** Vergleichen (E3): Welchen von zwei Songs hörst du lieber? */
export function comparisonsRouter(pool: Pool): Router {
  const router = Router();

  // Reihenfolge aller Songs: Platz in der Stufe, Wert für den Generator, Vorschläge für andere Sterne.
  router.get('/ranking', async (_req, res) => {
    const { songs, comparisons } = await loadRankingInput(pool);
    const rankings = rankSongs(songs, comparisons, new Date());
    const overview: RankingOverview = { comparisonCount: comparisons.length, songs: [...rankings.values()] };
    res.json(overview);
  });

  // GET /api/comparisons/next?recent=12-34,56-78&skipped=… – das Paar, das jetzt am meisten bringt;
  // { pair: null }, wenn es nichts zu vergleichen gibt.
  router.get('/next', async (req, res) => {
    const { recent, skipped } = nextPairQuerySchema.parse(req.query);
    const { songs, comparisons } = await loadRankingInput(pool);
    const rankings = rankSongs(songs, comparisons, new Date());
    // Auch über Runden hinweg kommt ein eben verglichenes Paar nicht gleich wieder.
    const stored: SongPair[] = comparisons.slice(-RECENT_STORED).map((comparison) => [comparison.leftSongId, comparison.rightSongId]);
    const pair = choosePair(songs, rankings, {
      recent: [...stored, ...recent],
      skipped,
      rng: createRng(Math.floor(Math.random() * 4_294_967_296)),
    });
    res.json({ pair });
  });

  router.post('/', async (req, res) => {
    const comparison = await insertComparison(pool, comparisonInputSchema.parse(req.body));
    res.status(201).json(comparison);
  });

  // Rückgängig: Der Vergleich zählt nicht mehr.
  router.delete('/:id', async (req, res) => {
    const deleted = await deleteComparison(pool, parseId(req.params.id, COMPARISON));
    if (!deleted) throw notFound(COMPARISON);
    res.status(204).end();
  });

  return router;
}
