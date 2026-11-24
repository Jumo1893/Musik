import { Router } from 'express';
import { withTransaction, type Pool, type Queryable } from '../db.ts';
import { HttpError, notFound, parseId } from '../errors.ts';
import {
  categoryGenreSchema,
  categoryInputSchema,
  categoryKindsSchema,
  MAX_GENRES_PER_SONG,
  type CategoryInput,
} from '../schemas.ts';
import { prepareSongGenres } from '../services/genreCatalog.ts';
import { confirmCategoryKinds } from '../services/settingsStore.ts';
import type { Category, CategoryGenreConversion, CategoryKind } from '../types.ts';

const CATEGORY = 'Die Kategorie';

interface CategoryRow {
  id: number;
  name: string;
  color: string;
  description: string | null;
  kind: CategoryKind;
  example_song_ids: number[];
  song_count: number;
}

// Beispielsongs zählen nur, solange der Song die Kategorie noch trägt.
const SELECT_CATEGORIES = `
  SELECT c.id, c.name, c.color, c.description, c.kind,
         COALESCE(
           (SELECT array_agg(ce.song_id ORDER BY ce.position)
              FROM category_examples ce
              JOIN song_categories sc ON sc.song_id = ce.song_id AND sc.category_id = ce.category_id
             WHERE ce.category_id = c.id),
           '{}'::integer[]
         ) AS example_song_ids,
         (SELECT count(*) FROM song_categories sc WHERE sc.category_id = c.id)::integer AS song_count
    FROM categories c`;

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    description: row.description,
    kind: row.kind,
    exampleSongIds: row.example_song_ids,
    songCount: row.song_count,
  };
}

async function listCategories(db: Queryable): Promise<Category[]> {
  const { rows } = await db.query<CategoryRow>(`${SELECT_CATEGORIES} ORDER BY lower(c.name), c.id`);
  return rows.map(toCategory);
}

async function getCategory(db: Queryable, id: number): Promise<Category | null> {
  const { rows } = await db.query<CategoryRow>(`${SELECT_CATEGORIES} WHERE c.id = $1`, [id]);
  const row = rows[0];
  return row ? toCategory(row) : null;
}

/** Ersetzt die Beispielsongs; jeder muss die Kategorie tragen. Muss in einer Transaktion laufen. */
async function replaceExamples(db: Queryable, categoryId: number, songIds: readonly number[]): Promise<void> {
  if (songIds.length > 0) {
    const { rows } = await db.query<{ song_id: number }>(
      'SELECT song_id FROM song_categories WHERE category_id = $1 AND song_id = ANY ($2::integer[])',
      [categoryId, songIds],
    );
    if (rows.length !== songIds.length) {
      const message = 'Als Beispiel taugen nur Songs, die die Kategorie tragen.';
      throw new HttpError(400, message, undefined, { fields: { exampleSongIds: message } });
    }
  }
  await db.query('DELETE FROM category_examples WHERE category_id = $1', [categoryId]);
  await db.query(
    `INSERT INTO category_examples (category_id, song_id, position)
     SELECT $1, t.song_id, t.position FROM unnest($2::integer[]) WITH ORDINALITY AS t(song_id, position)`,
    [categoryId, songIds],
  );
}

function columns(input: CategoryInput): unknown[] {
  return [input.name, input.color, input.description, input.kind];
}

export function categoriesRouter(pool: Pool): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await listCategories(pool));
  });

  router.post('/', async (req, res) => {
    const input = categoryInputSchema.parse(req.body);
    const category = await withTransaction(pool, async (client) => {
      const { rows } = await client.query<{ id: number }>(
        'INSERT INTO categories (name, color, description, kind) VALUES ($1, $2, $3, $4) RETURNING id',
        columns(input),
      );
      const id = rows[0]!.id;
      await replaceExamples(client, id, input.exampleSongIds);
      return getCategory(client, id);
    });
    res.status(201).json(category);
  });

  // Vor /:id, sonst hielte Express „kinds“ für eine ID.
  router.put('/kinds', async (req, res) => {
    const { kinds } = categoryKindsSchema.parse(req.body);
    await withTransaction(pool, async (client) => {
      for (const { categoryId, kind } of kinds) {
        const result = await client.query('UPDATE categories SET kind = $1 WHERE id = $2', [kind, categoryId]);
        if (result.rowCount === 0) throw new HttpError(400, 'Mindestens eine der Kategorien gibt es nicht mehr.');
      }
      await confirmCategoryKinds(client);
    });
    res.json(await listCategories(pool));
  });

  router.put('/:id', async (req, res) => {
    const id = parseId(req.params.id, CATEGORY);
    const input = categoryInputSchema.parse(req.body);
    const category = await withTransaction(pool, async (client) => {
      const result = await client.query(
        'UPDATE categories SET name = $1, color = $2, description = $3, kind = $4 WHERE id = $5',
        [...columns(input), id],
      );
      if (result.rowCount === 0) throw notFound(CATEGORY);
      await replaceExamples(client, id, input.exampleSongIds);
      return getCategory(client, id);
    });
    res.json(category);
  });

  // Löscht nur die Kategorie und ihre Zuordnungen; die Songs selbst bleiben erhalten.
  router.delete('/:id', async (req, res) => {
    const result = await pool.query('DELETE FROM categories WHERE id = $1', [parseId(req.params.id, CATEGORY)]);
    if (result.rowCount === 0) throw notFound(CATEGORY);
    res.status(204).end();
  });

  // „In Genre umwandeln“: Alle Songs der Kategorie bekommen das Genre, danach verschwindet die
  // Kategorie. Songs, die das Genre schon haben oder schon die Höchstzahl an Genres tragen, bleiben.
  router.post('/:id/genre', async (req, res) => {
    const id = parseId(req.params.id, CATEGORY);
    const { genre: requested } = categoryGenreSchema.parse(req.body);
    const conversion = await withTransaction(pool, async (client): Promise<CategoryGenreConversion> => {
      const category = await getCategory(client, id);
      if (!category) throw notFound(CATEGORY);
      const [genre] = await prepareSongGenres(client, [requested]);
      if (genre === undefined) throw new HttpError(400, 'Bitte ein Genre angeben.');
      const updated = await client.query(
        `UPDATE songs s
            SET genres = s.genres || $2::text, updated_at = now()
          WHERE EXISTS (SELECT 1 FROM song_categories sc WHERE sc.song_id = s.id AND sc.category_id = $1)
            AND NOT EXISTS (SELECT 1 FROM unnest(s.genres) AS g(name) WHERE lower(g.name) = lower($2))
            AND cardinality(s.genres) < $3`,
        [id, genre, MAX_GENRES_PER_SONG],
      );
      await client.query('DELETE FROM categories WHERE id = $1', [id]);
      return { genre, songCount: category.songCount, songsWithNewGenre: updated.rowCount ?? 0 };
    });
    res.json(conversion);
  });

  return router;
}
