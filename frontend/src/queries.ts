// Datenabruf und Änderungen über TanStack Query. Nach jeder Änderung werden alle
// Abfragen neu geladen: Die Datenmengen sind klein, und so stimmen abgeleitete Werte
// (Songs je Kategorie, Dauer einer Playlist, Auswertung) garantiert überall.

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { api } from './api.ts';
import { GenreIndex } from './lib/genres.ts';
import type { Top5Lists } from './lib/top5.ts';
import type {
  Category,
  CategoryGenreConversion,
  CategoryInput,
  CategoryKind,
  Comparison,
  ComparisonResult,
  NotedSong,
  Playlist,
  PlaylistInput,
  Settings,
  Song,
  SongInput,
  SongRanking,
  Top5Period,
  Top5Week,
} from './types.ts';

export const queryKeys = {
  songs: ['songs'],
  genres: ['genres'],
  categories: ['categories'],
  playlists: ['playlists'],
  stats: ['stats'],
  config: ['config'],
  merkliste: ['merkliste'],
  ranking: ['ranking'],
  comparisons: ['comparisons'],
  settings: ['settings'],
  top5: ['top5'],
  top5Periods: ['top5-periods'],
} as const;

/**
 * Lädt nach einer Änderung alles neu – außer den Einstellungen, die sich zur Laufzeit
 * nicht ändern, und den Daten von YouTube (jeder Abruf kostet dort Kontingent).
 */
export function refreshData(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: ({ queryKey: [first, second] }) =>
      first !== queryKeys.config[0] && (first !== 'youtube' || second === 'status'),
  });
}

export function useYoutubeStatus() {
  return useQuery({ queryKey: ['youtube', 'status'], queryFn: api.youtube.status, staleTime: 10_000 });
}

/** Eigene Playlists bei YouTube; nur abrufen, wenn die App verbunden ist. */
export function useYoutubePlaylists(enabled: boolean) {
  return useQuery({
    queryKey: ['youtube', 'playlists'],
    queryFn: api.youtube.playlists,
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useYoutubePreview(id: string) {
  return useQuery({
    queryKey: ['youtube', 'preview', id],
    queryFn: () => api.youtube.preview(id),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useConfig() {
  return useQuery({ queryKey: queryKeys.config, queryFn: api.config, staleTime: Infinity });
}

/** Genre-Liste mit Haupt- und Untergenres; ändert sich nur, wenn eigene Genres dazukommen. */
export function useGenres() {
  return useQuery({ queryKey: queryKeys.genres, queryFn: api.genres, staleTime: 5 * 60_000 });
}

/** Die Genre-Liste zum Nachschlagen; solange sie lädt, ist sie leer. */
export function useGenreIndex(): GenreIndex {
  const genres = useGenres();
  return useMemo(() => new GenreIndex(genres.data ?? []), [genres.data]);
}

export function useSongs() {
  return useQuery({ queryKey: queryKeys.songs, queryFn: api.songs.list });
}

/** Merkliste, neueste zuerst */
export function useMerkliste() {
  return useQuery({ queryKey: queryKeys.merkliste, queryFn: api.merkliste.list });
}

export function useAddToMerkliste() {
  return useChange<string, NotedSong>(api.merkliste.add);
}

export function useRemoveFromMerkliste() {
  return useChange<number, void>(api.merkliste.remove);
}

/** Reihenfolge aus dem Vergleichen: Platz jedes Songs in seiner Sternstufe */
export function useRanking() {
  return useQuery({ queryKey: queryKeys.ranking, queryFn: api.comparisons.ranking });
}

/** Stand jedes Songs aus dem Vergleichen nach Song-ID; leer, solange die Reihenfolge lädt. */
export function useRankingBySong(): Map<number, SongRanking> {
  const ranking = useRanking();
  return useMemo(() => new Map((ranking.data?.songs ?? []).map((entry) => [entry.songId, entry])), [ranking.data]);
}

/** Historie eines Songs: alle Vergleiche, in denen er vorkam, der jüngste zuerst */
export function useComparisonsOf(songId: number) {
  return useQuery({ queryKey: [...queryKeys.comparisons, songId], queryFn: () => api.comparisons.of(songId) });
}

/**
 * Nach einer Antwort ändern sich nur die Reihenfolge und die Historie der beiden Songs; Songs,
 * Kategorien und Playlists bleiben, wie sie sind, und werden nicht neu geladen.
 */
async function refreshComparisons(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.ranking }),
    queryClient.invalidateQueries({ queryKey: queryKeys.comparisons }),
  ]);
}

/** Speichert eine Antwort beim Vergleichen. */
export function useAddComparison() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { leftSongId: number; rightSongId: number; result: ComparisonResult }) => api.comparisons.add(input),
    onSuccess: () => refreshComparisons(queryClient),
  });
}

// Schlägt das Ändern oder Löschen fehl, gibt es den Vergleich vielleicht nicht mehr. Neu geladen wird
// dann im Hintergrund, damit die Fehlermeldung nicht darauf wartet.

/** Ändert eine Antwort nachträglich. Entscheidet man sich schnell noch einmal um, gilt die letzte Wahl. */
export function useUpdateComparison() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, result }: { id: number; result: ComparisonResult }) => api.comparisons.update(id, result),
    // Eine Änderung nach der anderen, sonst könnte die frühere später ankommen.
    scope: { id: 'comparisons' },
    onSuccess: () => refreshComparisons(queryClient),
    onError: () => void refreshComparisons(queryClient),
  });
}

/** Löscht eine Antwort, auch um sie zurückzunehmen. */
export function useRemoveComparison() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (comparison: Comparison) => api.comparisons.remove(comparison.id),
    onSuccess: () => refreshComparisons(queryClient),
    onError: () => void refreshComparisons(queryClient),
  });
}

/** Ändert nur die Sterne eines Songs, etwa um einen Vorschlag aus dem Vergleichen zu übernehmen. */
export function useSetRating() {
  return useChange<{ id: number; rating: number | null }, Song>(({ id, rating }) => api.songs.setRating(id, rating));
}

/** Top 5 aller Wochen mit einer Wahl, die jüngste zuerst */
export function useTop5Weeks() {
  return useQuery({ queryKey: queryKeys.top5, queryFn: api.top5.list });
}

/** Von Hand angepasste Top 5 für Monat, Quartal und Jahr, der jüngste Zeitraum zuerst */
export function useTop5Periods() {
  return useQuery({ queryKey: queryKeys.top5Periods, queryFn: api.top5.periods });
}

/**
 * Speichert eine Liste der Top 5 und zeigt das Ergebnis sofort an, damit Umsortieren flüssig
 * bleibt. Die Anfragen laufen nacheinander (scope), damit beim schnellen Klicken die letzte
 * Änderung gewinnt; neu geladen wird erst nach der letzten, sonst sprängen die Zeilen kurz zurück.
 * Schlägt das Speichern fehl, zeigt das Neuladen wieder den gespeicherten Stand.
 */
function useSaveTop5List<T extends Top5Lists>(
  queryKey: readonly [string],
  save: (entry: T) => Promise<T>,
  isSame: (a: T, b: T) => boolean,
  startOf: (entry: T) => string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: queryKey,
    scope: { id: queryKey[0] },
    mutationFn: save,
    onMutate: async (entry: T) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<T[]>(queryKey, (entries = []) => {
        const others = entries.filter((candidate) => !isSame(candidate, entry));
        // Ohne Songs gibt es den Eintrag nicht mehr, wie auf dem Server.
        const chosen = entry.top.length + entry.mentions.length > 0 ? [entry] : [];
        return [...others, ...chosen].sort((a, b) => startOf(b).localeCompare(startOf(a)));
      });
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: queryKey }) === 1) return queryClient.invalidateQueries({ queryKey });
      return undefined;
    },
  });
}

export function useSaveTop5Week() {
  return useSaveTop5List<Top5Week>(
    queryKeys.top5,
    api.top5.save,
    (a, b) => a.weekStart === b.weekStart,
    (week) => week.weekStart,
  );
}

export function useSaveTop5Period() {
  return useSaveTop5List<Top5Period>(
    queryKeys.top5Periods,
    api.top5.savePeriod,
    (a, b) => a.kind === b.kind && a.start === b.start,
    (period) => period.start,
  );
}

export function useCategories() {
  return useQuery({ queryKey: queryKeys.categories, queryFn: api.categories.list });
}

export function usePlaylists() {
  return useQuery({ queryKey: queryKeys.playlists, queryFn: api.playlists.list });
}

export function useStats() {
  return useQuery({ queryKey: queryKeys.stats, queryFn: api.stats });
}

/** Nachschlagetabelle ID → Eintrag, stabil solange sich die Liste nicht ändert. */
export function useById<T extends { id: number }>(items: T[] | undefined): Map<number, T> {
  return useMemo(() => new Map((items ?? []).map((item) => [item.id, item])), [items]);
}

function useChange<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Das Promise zurückgeben: Die Änderung gilt erst als fertig, wenn die neuen Daten da sind.
    onSuccess: () => refreshData(queryClient),
  });
}

export function useSaveSong() {
  return useChange<{ id: number | null; input: SongInput }, Song>(({ id, input }) =>
    id === null ? api.songs.create(input) : api.songs.update(id, input),
  );
}

export function useDeleteSong() {
  return useChange<number, void>(api.songs.remove);
}

export function useSaveCategory() {
  return useChange<{ id: number | null; input: CategoryInput }, Category>(({ id, input }) =>
    id === null ? api.categories.create(input) : api.categories.update(id, input),
  );
}

export function useDeleteCategory() {
  return useChange<number, void>(api.categories.remove);
}

export function useSetCategoryKinds() {
  return useChange<Array<{ categoryId: number; kind: CategoryKind }>, Category[]>(api.categories.setKinds);
}

export function useConvertCategoryToGenre() {
  return useChange<{ id: number; genre: string }, CategoryGenreConversion>(({ id, genre }) =>
    api.categories.convertToGenre(id, genre),
  );
}

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: api.settings.get });
}

export function useUpdateSettings() {
  return useChange<{ maxFeaturesPerSong?: number }, Settings>(api.settings.update);
}

export function useCreatePlaylist() {
  return useChange<PlaylistInput, Playlist>(api.playlists.create);
}

/**
 * `onDeleted` läuft direkt nach dem Löschen, noch bevor die Listen neu geladen sind.
 * Die Playlist-Seite wechselt darin zur Übersicht – sonst stünde sie kurz darauf vor
 * einer Playlist, die es nicht mehr gibt.
 */
export function useDeletePlaylist(onDeleted?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.playlists.remove,
    onSuccess: () => {
      onDeleted?.();
      return refreshData(queryClient);
    },
  });
}

/**
 * Ändert eine Playlist und zeigt das Ergebnis sofort an (ohne auf den Server zu warten),
 * damit Umsortieren flüssig bleibt. Schlägt das Speichern fehl, wird neu geladen.
 */
export function useUpdatePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: PlaylistInput }) => api.playlists.update(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.playlists });
      queryClient.setQueryData<Playlist[]>(queryKeys.playlists, (playlists) =>
        playlists?.map((playlist) =>
          playlist.id === id
            ? { ...playlist, name: input.name, description: input.description, songIds: input.songIds }
            : playlist,
        ),
      );
    },
    onSettled: () => refreshData(queryClient),
  });
}
