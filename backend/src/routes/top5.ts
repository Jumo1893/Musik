import { Router } from 'express';
import { withTransaction, type Pool } from '../db.ts';
import { HttpError } from '../errors.ts';
import { top5InputSchema, top5PeriodParamsSchema, top5WeekParamsSchema } from '../schemas.ts';
import { listTop5Periods, listTop5Weeks, saveTop5Period, saveTop5Week } from '../services/top5Store.ts';
import { latestWeekStart, periodOfWeek } from '../services/weeks.ts';

/**
 * Top 5: jede Woche fünf Lieblingssongs in einer Reihenfolge, dazu Honorable Mentions. Die Top 5 für
 * Monat, Quartal und Jahr rechnet die Oberfläche aus den Wochen; gespeichert werden nur Anpassungen.
 */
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

  // Von Hand angepasste Monate, Quartale und Jahre, der jüngste Zeitraum zuerst.
  router.get('/periods', async (_req, res) => {
    res.json(await listTop5Periods(pool));
  });

  // PUT /api/top5/periods/month/2026-11-01 – ersetzt die Anpassung; mit leeren Listen gilt wieder
  // die Auswertung der Wochen.
  router.put('/periods/:kind/:start', async (req, res) => {
    const period = top5PeriodParamsSchema.parse(req.params);
    if (period.start > periodOfWeek(period.kind, latestWeekStart(new Date()))) {
      throw new HttpError(400, 'Dieser Zeitraum hat noch nicht begonnen.');
    }
    const input = top5InputSchema.parse(req.body);
    res.json(await withTransaction(pool, (client) => saveTop5Period(client, period, input)));
  });

  return router;
}
