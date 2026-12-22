// Zugriff auf die REST-API des Backends.

import type {
  AppConfig,
  BpmMatch,
  GenreInfo,
  GenreMatch,
  YoutubeImportInput,
  YoutubeImportPreview,
  YoutubeImportResult,
  YoutubePlaylistSummary,
  YoutubePrivacy,
  YoutubeSearchResult,
  YoutubeStatus,
  YoutubeSyncJob,
  Category,
  CategoryGenreConversion,
  CategoryInput,
  CategoryKind,
  Comparison,
  ComparisonPair,
  ComparisonResult,
  GeneratorCriteria,
  GeneratorResult,
  LibraryJob,
  LinkLookupResult,
  LookupResult,
  NotedSong,
  YoutubeLinkMatch,
  Playlist,
  PlaylistInput,
  RankingOverview,
  Settings,
  Song,
  SongInput,
  Stats,
  Top5Period,
  Top5Week,
} from './types.ts';
import { formatLevels, type Level } from './lib/levels.ts';

/** Paare von Song-IDs für die Adresse: „12-34,56-78“ */
function pairParam(pairs: ReadonlyArray<readonly [number, number]>): string {
  return pairs.map(([a, b]) => `${a}-${b}`).join(',');
}

export class ApiError extends Error {
  readonly status: number;
  /** Meldungen je Eingabefeld, falls der Server die Eingabe abgelehnt hat. */
  readonly fields: Record<string, string>;
  /** Grund für die Oberfläche, z. B. „youtube_reconnect“ */
  readonly code: string | null;
  /** Weitere Angaben der Antwort, z. B. existingSongId bei einer Dublette */
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    message: string,
    fields: Record<string, string> = {},
    code: string | null = null,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
    this.code = code;
    this.details = details;
  }
}

/** ID des vorhandenen Songs, wenn das Speichern an einer Dublette gescheitert ist. */
export function existingSongIdOf(error: unknown): number | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  const id = error.details.existingSongId;
  return typeof id === 'number' && Number.isInteger(id) ? id : null;
}

/** Fehlermeldung für die Anzeige, egal was geworfen wurde. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Da ist etwas schiefgegangen.';
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((entry) => typeof entry === 'string')
  );
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const init: RequestInit = { method, signal: signal ?? null };
  // POST immer als JSON: Die API lehnt andere Formate ab (Schutz vor fremden Formularen).
  const payload = body === undefined && method === 'POST' ? {} : body;
  if (payload !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(payload);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Der Server ist nicht erreichbar. Läuft die App noch?');
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { error, fields, code, ...details } = (typeof data === 'object' && data !== null ? data : {}) as Record<
      string,
      unknown
    >;
    const message =
      typeof error === 'string'
        ? error
        : response.status >= 502 && response.status <= 504
          ? 'Die API ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.'
          : `Unerwartete Antwort des Servers (${response.status}).`;
    throw new ApiError(
      response.status,
      message,
      isStringRecord(fields) ? fields : {},
      typeof code === 'string' ? code : null,
      details,
    );
  }
  return data as T;
}

/** Angaben zum Song für die Online-Suche nach Tempo und Genres */
export interface SongLookupQuery {
  title: string;
  artist: string;
  durationSeconds: number | null;
}

function songLookupParams(song: SongLookupQuery): URLSearchParams {
  const params = new URLSearchParams({ title: song.title, artist: song.artist });
  if (song.durationSeconds) params.set('duration', String(song.durationSeconds));
  return params;
}

export const api = {
  songs: {
    list: () => request<Song[]>('GET', '/songs'),
    create: (input: SongInput) => request<Song>('POST', '/songs', input),
    update: (id: number, input: SongInput) => request<Song>('PUT', `/songs/${id}`, input),
    /** Ändert nur die Bewertung (etwa einen Vorschlag aus dem Vergleichen übernehmen). */
    setRating: (id: number, rating: number | null) => request<Song>('PATCH', `/songs/${id}`, { rating }),
    remove: (id: number) => request<void>('DELETE', `/songs/${id}`),
    /** Übernimmt geprüfte Erscheinungsjahre; sonst ändert sich nichts. */
    applyReleaseYears: (changes: Array<{ songId: number; releaseYear: number }>) =>
      request<{ updated: number }>('POST', '/songs/release-years', { changes }),
  },
  /** Merkliste: unterwegs vorgemerkte Songs */
  merkliste: {
    list: () => request<NotedSong[]>('GET', '/merkliste'),
    add: (text: string) => request<NotedSong>('POST', '/merkliste', { text }),
    remove: (id: number) => request<void>('DELETE', `/merkliste/${id}`),
  },
  /** Vergleichen: Welchen von zwei Songs hörst du lieber? */
  comparisons: {
    /** Platz jedes Songs in seiner Sternstufe samt Vorschlägen für andere Sterne */
    ranking: () => request<RankingOverview>('GET', '/comparisons/ranking'),
    /** Das Paar aus den gewählten Stufen, das jetzt am meisten bringt; null, wenn es nichts zu vergleichen gibt. */
    next: (levels: readonly Level[], recent: ReadonlyArray<readonly [number, number]>, skipped: ReadonlyArray<readonly [number, number]>) => {
      const query = new URLSearchParams({ levels: formatLevels(levels), recent: pairParam(recent), skipped: pairParam(skipped) });
      return request<{ pair: ComparisonPair | null }>('GET', `/comparisons/next?${query}`);
    },
    /** Alle Vergleiche eines Songs, der jüngste zuerst */
    of: (songId: number) => request<Comparison[]>('GET', `/comparisons?songId=${songId}`),
    add: (input: { leftSongId: number; rightSongId: number; result: ComparisonResult }) =>
      request<Comparison>('POST', '/comparisons', input),
    /** Ändert eine Antwort; sie zählt danach wie eine von heute. */
    update: (id: number, result: ComparisonResult) => request<Comparison>('PATCH', `/comparisons/${id}`, { result }),
    /** Rückgängig: Der Vergleich zählt nicht mehr. */
    remove: (id: number) => request<void>('DELETE', `/comparisons/${id}`),
  },
  /** Top 5 der Wochen samt Honorable Mentions, dazu die von Hand angepassten Monate, Quartale und Jahre */
  top5: {
    /** Alle Wochen mit einer Wahl, die jüngste zuerst */
    list: () => request<Top5Week[]>('GET', '/top5'),
    /** Ersetzt die Top 5 einer Woche; leere Listen setzen sie zurück. */
    save: (week: Top5Week) =>
      request<Top5Week>('PUT', `/top5/${week.weekStart}`, { top: week.top, mentions: week.mentions }),
    /** Alle von Hand angepassten Zeiträume, der jüngste zuerst */
    periods: () => request<Top5Period[]>('GET', '/top5/periods'),
    /** Ersetzt die Anpassung eines Zeitraums; mit leeren Listen gilt wieder die Auswertung der Wochen. */
    savePeriod: (period: Top5Period) =>
      request<Top5Period>('PUT', `/top5/periods/${period.kind}/${period.start}`, { top: period.top, mentions: period.mentions }),
  },
  categories: {
    list: () => request<Category[]>('GET', '/categories'),
    create: (input: CategoryInput) => request<Category>('POST', '/categories', input),
    update: (id: number, input: CategoryInput) => request<Category>('PUT', `/categories/${id}`, input),
    remove: (id: number) => request<void>('DELETE', `/categories/${id}`),
    /** Arten mehrerer Kategorien setzen und die vorgeschlagenen Arten damit bestätigen */
    setKinds: (kinds: Array<{ categoryId: number; kind: CategoryKind }>) =>
      request<Category[]>('PUT', '/categories/kinds', { kinds }),
    /** Allen Songs der Kategorie das Genre geben und die Kategorie löschen */
    convertToGenre: (id: number, genre: string) =>
      request<CategoryGenreConversion>('POST', `/categories/${id}/genre`, { genre }),
  },
  settings: {
    get: () => request<Settings>('GET', '/settings'),
    update: (patch: { maxFeaturesPerSong?: number }) => request<Settings>('PATCH', '/settings', patch),
  },
  playlists: {
    list: () => request<Playlist[]>('GET', '/playlists'),
    create: (input: PlaylistInput) => request<Playlist>('POST', '/playlists', input),
    update: (id: number, input: PlaylistInput) => request<Playlist>('PUT', `/playlists/${id}`, input),
    remove: (id: number) => request<void>('DELETE', `/playlists/${id}`),
    generate: (criteria: GeneratorCriteria, signal?: AbortSignal) =>
      request<GeneratorResult>('POST', '/playlists/generate', criteria, signal),
  },
  stats: () => request<Stats>('GET', '/stats'),
  genres: () => request<GenreInfo[]>('GET', '/genres'),
  config: () => request<AppConfig>('GET', '/config'),
  youtube: {
    status: () => request<YoutubeStatus>('GET', '/youtube/status'),
    disconnect: () => request<void>('POST', '/youtube/disconnect'),
    search: (
      hints: { q: string; title?: string | undefined; artist?: string | undefined; duration?: number | null | undefined },
      signal?: AbortSignal,
    ) => {
      const params = new URLSearchParams({ q: hints.q });
      if (hints.title) params.set('title', hints.title);
      if (hints.artist) params.set('artist', hints.artist);
      if (hints.duration) params.set('duration', String(hints.duration));
      return request<YoutubeSearchResult[]>('GET', `/youtube/search?${params}`, undefined, signal);
    },
    playlists: () => request<YoutubePlaylistSummary[]>('GET', '/youtube/playlists'),
    preview: (id: string) => request<YoutubeImportPreview>('GET', `/youtube/playlists/${encodeURIComponent(id)}`),
    import: (input: YoutubeImportInput) => request<YoutubeImportResult>('POST', '/youtube/import', input),
    saveLinks: (links: Array<{ songId: number; videoId: string }>) =>
      request<{ updated: number }>('POST', '/youtube/links', { links }),
    startExport: (playlistId: number, privacyStatus: YoutubePrivacy) =>
      request<YoutubeSyncJob>('POST', `/playlists/${playlistId}/youtube`, { privacyStatus }),
    job: (id: string) => request<YoutubeSyncJob>('GET', `/youtube/jobs/${encodeURIComponent(id)}`),
    unlink: (playlistId: number) => request<void>('DELETE', `/playlists/${playlistId}/youtube`),
  },
  lookup: (term: string, signal?: AbortSignal) =>
    request<LookupResult[]>('GET', `/lookup/itunes?term=${encodeURIComponent(term)}`, undefined, signal),
  /** Song an seinem Link erkennen (Apple Music, YouTube, YouTube Music). */
  lookupLink: (url: string, signal?: AbortSignal) =>
    request<LinkLookupResult>('GET', `/lookup/link?url=${encodeURIComponent(url)}`, undefined, signal),
  /** Tempo auf songbpm.com; match ist null, wenn der Song dort unbekannt ist. */
  lookupBpm: (song: SongLookupQuery, signal?: AbortSignal) =>
    request<{ match: BpmMatch | null }>('GET', `/lookup/bpm?${songLookupParams(song)}`, undefined, signal),
  /** YouTube-Link über Wikidata und MusicBrainz; match ist null, wenn keine Quelle ein passendes Video kennt. */
  lookupYoutube: (song: SongLookupQuery, signal?: AbortSignal) =>
    request<{ match: YoutubeLinkMatch | null }>('GET', `/lookup/youtube?${songLookupParams(song)}`, undefined, signal),
  /** Aufträge über die ganze Bibliothek im Hintergrund */
  jobs: {
    start: <T>(kind: LibraryJob['kind']) => request<LibraryJob<T>>('POST', '/jobs', { kind }),
    get: <T>(id: string) => request<LibraryJob<T>>('GET', `/jobs/${encodeURIComponent(id)}`),
    latest: <T>(kind: LibraryJob['kind']) => request<{ job: LibraryJob<T> | null }>('GET', `/jobs/latest?kind=${kind}`),
    /** Hält einen laufenden Auftrag an bzw. vergisst einen beendeten. */
    remove: (id: string) => request<void>('DELETE', `/jobs/${encodeURIComponent(id)}`),
  },
  /** Genres auf MusicBrainz; match ist null, wenn MusicBrainz den Song nicht kennt. */
  lookupGenres: (song: SongLookupQuery, signal?: AbortSignal) =>
    request<{ match: GenreMatch | null }>('GET', `/lookup/genres?${songLookupParams(song)}`, undefined, signal),
};
