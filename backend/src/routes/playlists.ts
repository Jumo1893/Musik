import { Router } from 'express';
import { withTransaction, type Pool } from '../db.ts';
import { notFound, parseId } from '../errors.ts';
import { generatorCriteriaSchema, playlistInputSchema, youtubeExportSchema } from '../schemas.ts';
import { loadRankings } from '../services/comparisonStore.ts';
import { generatePlaylist } from '../services/generator.ts';
import {
  createPlaylist,
  deletePlaylist,
  getPlaylist,
  listPlaylists,
  updatePlaylist,
} from '../services/playlistStore.ts';
import { listSongs } from '../services/songStore.ts';
import type { YoutubeService } from '../services/youtube.ts';

const PLAYLIST = 'Die Playlist';

export function playlistsRouter(pool: Pool, youtube: YoutubeService): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await listPlaylists(pool));
  });

  // Liefert nur einen Vorschlag; gespeichert wird erst über POST /api/playlists.
  router.post('/generate', async (req, res) => {
    const criteria = generatorCriteriaSchema.parse(req.body);
    const [songs, rankings] = await Promise.all([listSongs(pool), loadRankings(pool)]);
    // Innerhalb einer Sternstufe zählt der Platz aus dem Vergleichen.
    const withPlaces = songs.map((song) => ({ ...song, rankedRating: rankings.get(song.id)?.rankedRating ?? null }));
    res.json(generatePlaylist(withPlaces, criteria));
  });

  router.get('/:id', async (req, res) => {
    const playlist = await getPlaylist(pool, parseId(req.params.id, PLAYLIST));
    if (!playlist) throw notFound(PLAYLIST);
    res.json(playlist);
  });

  router.post('/', async (req, res) => {
    const input = playlistInputSchema.parse(req.body);
    const playlist = await withTransaction(pool, (client) => createPlaylist(client, input));
    res.status(201).json(playlist);
  });

  router.put('/:id', async (req, res) => {
    const id = parseId(req.params.id, PLAYLIST);
    const input = playlistInputSchema.parse(req.body);
    const playlist = await withTransaction(pool, (client) => updatePlaylist(client, id, input));
    if (!playlist) throw notFound(PLAYLIST);
    res.json(playlist);
  });

  router.delete('/:id', async (req, res) => {
    const deleted = await deletePlaylist(pool, parseId(req.params.id, PLAYLIST));
    if (!deleted) throw notFound(PLAYLIST);
    res.status(204).end();
  });

  // Überträgt die Playlist in das YouTube-Konto (beim ersten Mal neu angelegt, danach abgeglichen).
  // Läuft im Hintergrund; den Fortschritt liefert GET /api/youtube/jobs/:id.
  router.post('/:id/youtube', async (req, res) => {
    const playlist = await getPlaylist(pool, parseId(req.params.id, PLAYLIST));
    if (!playlist) throw notFound(PLAYLIST);
    const { privacyStatus } = youtubeExportSchema.parse(req.body ?? {});
    res.status(202).json(await youtube.startExport(playlist.id, privacyStatus));
  });

  // Löst nur die Verknüpfung; die Playlist auf YouTube bleibt erhalten.
  router.delete('/:id/youtube', async (req, res) => {
    const result = await pool.query(
      'UPDATE playlists SET youtube_playlist_id = NULL, youtube_synced_at = NULL WHERE id = $1',
      [parseId(req.params.id, PLAYLIST)],
    );
    if (result.rowCount === 0) throw notFound(PLAYLIST);
    res.status(204).end();
  });

  return router;
}
