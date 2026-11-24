import { Router } from 'express';
import type { Pool } from '../db.ts';
import { settingsPatchSchema } from '../schemas.ts';
import { loadSettings, updateSettings } from '../services/settingsStore.ts';

export function settingsRouter(pool: Pool): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await loadSettings(pool));
  });

  router.patch('/', async (req, res) => {
    res.json(await updateSettings(pool, settingsPatchSchema.parse(req.body)));
  });

  return router;
}
