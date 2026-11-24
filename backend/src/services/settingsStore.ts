// Einstellungen der App in der Tabelle settings (genau eine Zeile, Migration 014). Fehlt die Zeile,
// gelten die Standardwerte; geschrieben wird immer per Upsert.

import type { Queryable } from '../db.ts';
import type { Settings } from '../types.ts';

/** Standard: höchstens drei Merkmale je Song. */
export const DEFAULT_MAX_FEATURES = 3;

interface SettingsRow {
  max_features: number;
  category_kinds_confirmed_at: Date | null;
}

export async function loadSettings(db: Queryable): Promise<Settings> {
  const { rows } = await db.query<SettingsRow>('SELECT max_features, category_kinds_confirmed_at FROM settings LIMIT 1');
  const row = rows[0];
  return {
    maxFeaturesPerSong: row?.max_features ?? DEFAULT_MAX_FEATURES,
    categoryKindsConfirmed: row?.category_kinds_confirmed_at != null,
  };
}

export async function updateSettings(db: Queryable, patch: { maxFeaturesPerSong?: number | undefined }): Promise<Settings> {
  if (patch.maxFeaturesPerSong !== undefined) {
    await db.query(
      `INSERT INTO settings (id, max_features) VALUES (true, $1)
       ON CONFLICT (id) DO UPDATE SET max_features = EXCLUDED.max_features`,
      [patch.maxFeaturesPerSong],
    );
  }
  return loadSettings(db);
}

/** Merkt sich, dass die Arten der Kategorien bestätigt sind. */
export async function confirmCategoryKinds(db: Queryable): Promise<void> {
  await db.query(
    `INSERT INTO settings (id, category_kinds_confirmed_at) VALUES (true, now())
     ON CONFLICT (id) DO UPDATE SET category_kinds_confirmed_at = now()`,
  );
}
