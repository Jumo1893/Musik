import { Router } from 'express';
import { withTransaction, type Pool } from '../db.ts';
import { HttpError } from '../errors.ts';
import { top5InputSchema, top5WeekParamsSchema } from '../schemas.ts';
import { listTop5Weeks, saveTop5Week } from '../services/top5Store.ts';
import { latestWeekStart } from '../services/weeks.ts';

/** Top 5 der Woche: jede Woche fünf Lieblingssongs in einer Reihenfolge, dazu Honorable Mentions. */
export function top5Router(pool: Pool): Router {
  const router = Router();

  // Alle Wochen mit einer Wahl, die jüngste zuerst.
  router.get('/', async (_req, res) => {
    res.json(await listTop5Weeks(pool));
  });

  // PUT /api/top5/2026-11-23 – ersetzt die Woche; leere Listen setzen sie zurück.
  router.put('/:week', async (req, res) => {
    const { week } = top5WeekParamsSchema.parse(req.params);
    if (week > latestWeekStart(new Date())) {
      throw new HttpError(400, 'Diese Woche hat noch nicht begonnen.');
    }
    const input = top5InputSchema.parse(req.body);
    res.json(await withTransaction(pool, (client) => saveTop5Week(client, week, input)));
  });

  return router;
}
