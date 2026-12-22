// Formen der API-Antworten; Gegenstück zu backend/src/types.ts.

export interface Song {
  id: number;
  title: string;
  artist: string;
  album: string | null;
  durationSeconds: number | null;
  releaseYear: number | null;
  /** Kann leer sein; jede Schreibweise kommt höchstens einmal vor. */
  genres: string[];
  /** Hauptgenres der Genres (Rock für Alternative Rock), in der Reihenfolge der Genre-Liste */
  mainGenres: string[];
  bpm: number | null;
  /** Tonart, z. B. „A“ oder „C♯/D♭“ */
  musicalKey: string | null;
  /** Text gilt als explizit; null: unbekannt */
  explicit: boolean | null;
  /** „Deutsch“, „Englisch“, „Instrumental“ oder eine andere Sprache; null: keine Angabe */
  language: string | null;
  /** 1 (ruhig) bis 5 (sehr energiegeladen) */
  energy: number | null;
  /** 1 (düster) bis 5 (euphorisch); mit der Energie zusammen das Stimmungsfeld */
  mood: number | null;
  /** 1 (lieber zuhören) bis 5 (lauthals mitsingen) */
  singAlong: number | null;
  /** 1 bis 5 Sterne */
  rating: number | null;
  notes: string | null;
  appleMusicUrl: string | null;
  youtubeUrl: string | null;
  youtubeMusicUrl: string | null;
  artworkUrl: string | null;
  categoryIds: number[];
  createdAt: string;
  updatedAt: string;
}

/** Was beim Anlegen und Ändern eines Songs gesendet wird. */
export type SongInput = Omit<Song, 'id' | 'mainGenres' | 'createdAt' | 'updatedAt'>;

/** Antwort beim Vergleichen: den linken lieber, den rechten lieber oder beide gleich gern */
export type ComparisonResult = 'left' | 'right' | 'equal';

/** Gespeicherter Vergleich zweier Songs */
export interface Comparison {
  id: number;
  leftSongId: number;
  rightSongId: number;
  result: ComparisonResult;
  createdAt: string;
}

/** Paar, das als Nächstes verglichen werden soll */
export interface ComparisonPair {
  leftSongId: number;
  rightSongId: number;
  /**
   * level: zwei Songs mit gleich vielen Sternen; neighbors: einer der stärksten Songs einer Stufe
   * gegen einen der schwächsten der nächsthöheren; unrated: ein Song ohne Sterne sucht seine Stufe
   */
  kind: 'level' | 'neighbors' | 'unrated';
  /** Das Paar war schon dran. So eines kommt nur, wenn es kein neues mehr gibt. */
  repeated: boolean;
}

/** Vorschlag für andere Sterne, abgeleitet aus den Vergleichen */
export interface RatingSuggestion {
  rating: number;
  /** Sterne der Gegner, gegen die der Song so abgeschnitten hat; null: gegen alle zusammen */
  againstRating: number | null;
  won: number;
  drawn: number;
  lost: number;
}

/** Stand eines Songs in der Reihenfolge seiner Sternstufe */
export interface SongRanking {
  songId: number;
  rating: number | null;
  /** So oft war der Song schon in einem Vergleich … */
  comparisons: number;
  /** … und so oft davon lieber, gleich gern und weniger gern gehört als der andere */
  won: number;
  drawn: number;
  lost: number;
  /** Nur zum Ordnen; Songs mit demselben Stand haben genau dieselbe Stärke. */
  strength: number;
  /** Platz in der Stufe, 1 = am liebsten; null ohne Sterne oder solange er nie verglichen wurde */
  place: number | null;
  /** Songs mit demselben Stand teilen sich die Plätze `place` bis `placeTo`; gleich `place`, wenn keiner gleichauf liegt */
  placeTo: number | null;
  /** So viele Songs haben dieselben Sterne; null ohne Sterne */
  levelSize: number | null;
  /** Sterne samt Platz, mit denen der Generator rechnet (bei 4 Sternen 3,55 bis 4,45) */
  rankedRating: number | null;
  /** Bei Songs ohne Sterne die Stufe, zu der die bisherigen Vergleiche passen; null mit Sternen oder ohne Vergleich */
  estimatedRating: number | null;
  suggestion: RatingSuggestion | null;
}

export interface RankingOverview {
  comparisonCount: number;
  songs: SongRanking[];
}

/** Top 5 einer Woche samt Honorable Mentions */
export interface Top5Week {
  /** Montag der Woche, etwa „2026-11-23“; die Woche läuft bis Sonntag. */
  weekStart: string;
  /** Platz 1 bis 5 in dieser Reihenfolge; weniger, solange noch nicht alle Plätze vergeben sind */
  top: number[];
  /** Knapp nicht in den Top 5, in dieser Reihenfolge */
  mentions: number[];
}

/** Von Hand angepasste Top 5 eines Monats, Quartals oder Jahres; ohne sie gilt die Auswertung der Wochen. */
export interface Top5Period {
  kind: 'month' | 'quarter' | 'year';
  /** Erster Tag des Zeitraums, etwa „2026-10-01“ */
  start: string;
  /** Platz 1 bis 5 in dieser Reihenfolge */
  top: number[];
  /** Knapp nicht in den Top 5, in dieser Reihenfolge */
  mentions: number[];
}

/** Eintrag der Merkliste: ein Song, der später erfasst werden soll. */
export interface NotedSong {
  id: number;
  /** „Interpret – Titel“ oder ein Link, so wie eingegeben */
  text: string;
  createdAt: string;
}

/**
 * Art einer Kategorie: Merkmal (feature, was einen Song ausmacht), Anlass (occasion, wofür man ihn
 * hört) oder Stimmung (mood) – Letztere nur, bis die Skala „Stimmung“ sie abgelöst hat.
 */
export type CategoryKind = 'feature' | 'occasion' | 'mood';

export interface Category {
  id: number;
  name: string;
  color: string;
  description: string | null;
  kind: CategoryKind;
  /** Bis zu drei Beispielsongs in der gewählten Reihenfolge; nur Songs, die die Kategorie tragen */
  exampleSongIds: number[];
  songCount: number;
}

export type CategoryInput = Pick<Category, 'name' | 'color' | 'description' | 'kind' | 'exampleSongIds'>;

/** Einstellungen der App */
export interface Settings {
  /** So viele Merkmale soll ein Song höchstens tragen */
  maxFeaturesPerSong: number;
  /** Die vorgeschlagenen Arten der Kategorien wurden einmal bestätigt */
  categoryKindsConfirmed: boolean;
}

/** Ergebnis von „In Genre umwandeln“ */
export interface CategoryGenreConversion {
  genre: string;
  songCount: number;
  songsWithNewGenre: number;
}

export type PlaylistOrder = 'shuffle' | 'best-first' | 'energy-up' | 'energy-down' | 'energy-arc';

export interface GeneratorCriteria {
  includeCategoryIds: number[];
  matchMode: 'any' | 'all';
  excludeCategoryIds: number[];
  /** Einzelne Songs, die nicht vorgeschlagen werden sollen. */
  excludeSongIds: number[];
  genres: string[];
  minRating: number | null;
  energyMin: number | null;
  energyMax: number | null;
  /** Fehlt bei Playlists, die vor der Stimmung gespeichert wurden */
  moodMin: number | null;
  moodMax: number | null;
  singAlongMin: number | null;
  singAlongMax: number | null;
  yearFrom: number | null;
  yearTo: number | null;
  /** Songs mit explizitem Text weglassen (unbekannte bleiben dabei) */
  excludeExplicit: boolean;
  /** Erlaubte Sprachen (auch „Instrumental“); leer heißt „egal“ */
  languages: string[];
  targetMinutes: number | null;
  maxSongs: number | null;
  maxPerArtist: number | null;
  order: PlaylistOrder;
  seed: number | null;
}

export interface GeneratorResult {
  songIds: number[];
  candidateCount: number;
  seed: number;
}

export interface Playlist {
  id: number;
  name: string;
  description: string | null;
  criteria: GeneratorCriteria | null;
  /** Gegenstück im YouTube-Konto, falls die Playlist dorthin übertragen wurde */
  youtubePlaylistId: string | null;
  youtubeSyncedAt: string | null;
  /** Song-IDs in Abspielreihenfolge */
  songIds: number[];
  totalDurationSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlaylistInput {
  name: string;
  description: string | null;
  songIds: number[];
  criteria?: GeneratorCriteria | null;
}

/** Einstellungen des Servers, die die Oberfläche braucht. */
export interface AppConfig {
  /** Zweistelliger Ländercode des Apple-Music-Katalogs, z. B. „de“ */
  appleMusicStorefront: string;
}

export interface LookupResult {
  title: string;
  artist: string;
  album: string | null;
  durationSeconds: number | null;
  releaseYear: number | null;
  genre: string | null;
  appleMusicUrl: string | null;
  artworkUrl: string | null;
  /** Hörprobe von Apple (30 Sekunden), nur zum Abspielen im Browser */
  previewUrl: string | null;
  /** Text gilt laut Apple als explizit; null: unbekannt */
  explicit: boolean | null;
}

/** Ergebnis für einen eingefügten Link zu einem Song. */
export type LinkLookupResult =
  | { kind: 'apple'; result: LookupResult }
  | {
      kind: 'youtube';
      videoId: string;
      /** Bereinigter Link ohne Playlist- und Zeitangabe */
      youtubeUrl: string;
      /** null: YouTube kennt das Video nicht (gelöscht, privat) oder war nicht erreichbar */
      video: { title: string; channel: string | null; thumbnailUrl: string | null } | null;
      /** Aus dem Videotitel gelesen */
      parsed: { title: string; artist: string } | null;
      /** Katalog-Treffer, der zum Video passt */
      best: LookupResult | null;
      /** Weitere Treffer der Katalogsuche */
      results: LookupResult[];
    };

/** YouTube-Video zu einem Song, gefunden ohne Konto und ohne Kontingent. */
export interface YoutubeLinkMatch {
  videoId: string;
  url: string;
  source: 'wikidata' | 'musicbrainz';
  /** Eintrag bei der Quelle (Wikidata-Seite oder MusicBrainz-Aufnahme) */
  sourceUrl: string;
  videoTitle: string;
  channel: string | null;
  thumbnailUrl: string | null;
}

export interface YoutubeLinkFinding extends YoutubeLinkMatch {
  songId: number;
}

/** Fund von „Erscheinungsjahre prüfen“: MusicBrainz kennt ein früheres Jahr (oder das Jahr fehlt). */
export interface ReleaseYearFinding {
  songId: number;
  currentYear: number | null;
  firstReleaseYear: number;
  /** Aufnahme bei MusicBrainz */
  sourceUrl: string;
}

/** Auftrag, der die Bibliothek im Hintergrund durchgeht. */
export interface LibraryJob<T = unknown> {
  id: string;
  kind: 'youtube-links' | 'release-years';
  status: 'running' | 'done' | 'failed' | 'cancelled';
  done: number;
  total: number;
  results: T[];
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
}

/** Eintrag der Genre-Liste: Hauptgenre wie Rock oder Untergenre wie Alternative Rock. */
export interface GenreInfo {
  name: string;
  isMain: boolean;
  /** Hauptgenres eines Untergenres (bei Hauptgenres leer) */
  mainGenres: string[];
  /** Hauptgenres, in deren kurzer Liste das Untergenre steht (ohne „Mehr anzeigen“ sichtbar) */
  featuredIn: string[];
  /** Selbst eingetragen, nicht aus der Genre-Liste */
  custom: boolean;
  /** Andere Schreibweisen, z. B. „rap“ für Hip-Hop */
  aliases: string[];
}

/** Genres eines Songs laut MusicBrainz. */
export interface GenreMatch {
  /** Zum Übernehmen, das wichtigste zuerst (höchstens drei) */
  genres: string[];
  /** Weitere Genres, die MusicBrainz für den Song nennt */
  suggestions: string[];
  /** Jahr der frühesten Single, EP oder des frühesten Albums (ohne Sampler, Live- und Remix-Alben) */
  firstReleaseYear: number | null;
  /** Gefundene Aufnahme */
  title: string;
  artist: string;
  /** Seite der Aufnahme auf musicbrainz.org */
  url: string;
}

/** Tempo eines Songs laut songbpm.com, samt dem Eintrag, von dem es stammt. */
export interface BpmMatch {
  bpm: number;
  /** Tonart, z. B. „A“ oder „C♯/D♭“ */
  key: string | null;
  title: string;
  artist: string;
  durationSeconds: number | null;
  /** Seite des Songs auf songbpm.com */
  url: string;
}

export interface Stats {
  totals: {
    songCount: number;
    artistCount: number;
    categoryCount: number;
    playlistCount: number;
    totalDurationSeconds: number;
    averageDurationSeconds: number | null;
    averageRating: number | null;
    withoutCategory: number;
    withoutDuration: number;
    withoutRating: number;
    withoutEnergy: number;
    withoutMood: number;
    withoutSingAlong: number;
    withoutLanguage: number;
    withoutLinks: number;
  };
  byCategory: Array<{
    id: number;
    name: string;
    color: string;
    songCount: number;
    totalDurationSeconds: number;
    averageRating: number | null;
    averageEnergy: number | null;
    averageMood: number | null;
    averageSingAlong: number | null;
    averageBpm: number | null;
  }>;
  topArtists: Array<{ artist: string; songCount: number; totalDurationSeconds: number }>;
  /** Songs je Hauptgenre; genre null: Songs ohne Hauptgenre */
  byMainGenre: Array<{ genre: string | null; songCount: number }>;
  /** Songs je Untergenre (und eigenem Genre); genre null: Songs ohne Untergenre */
  bySubgenre: Array<{ genre: string | null; songCount: number }>;
  byDecade: Array<{ decade: number; songCount: number }>;
  byRating: Array<{ rating: number | null; songCount: number }>;
  byEnergy: Array<{ energy: number | null; songCount: number }>;
  /** Stimmungsfeld: Songs je Kästchen; nur Songs mit Stimmung und Energie, leere Kästchen fehlen */
  byMoodAndEnergy: Array<{ mood: number; energy: number; songCount: number }>;
  bySingAlong: Array<{ singAlong: number | null; songCount: number }>;
  /** Songs je Sprache; language null: ohne Angabe */
  byLanguage: Array<{ language: string | null; songCount: number }>;
  /** Dauer in ganzen Minuten abgerundet; 7 steht für „7 Minuten und länger“. */
  byDurationMinute: Array<{ minute: number; songCount: number }>;
  categoryPairs: Array<{ firstId: number; secondId: number; songCount: number }>;
}

// --- YouTube (Gegenstück zu backend/src/types.ts) ---------------------------

export interface YoutubeChannel {
  id: string;
  title: string;
  thumbnailUrl: string | null;
}

export interface YoutubeStatus {
  configured: boolean;
  /** Diese Adresse muss beim OAuth-Client in der Google Cloud Console eingetragen sein. */
  redirectUri: string;
  connected: boolean;
  expired: boolean;
  channel: YoutubeChannel | null;
  connectedAt: string | null;
  quota: {
    unitsUsed: number;
    unitsLimit: number;
    searchesUsed: number;
    searchesLimit: number;
    resetsAt: string;
  };
}

export interface YoutubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  score: number;
  /** Bester Treffer, der gut genug passt, um ihn ohne Nachsehen zu übernehmen */
  recommended: boolean;
}

export interface YoutubePlaylistSummary {
  /** ID bei YouTube oder „mag-ich“ */
  id: string;
  title: string;
  description: string | null;
  itemCount: number | null;
  thumbnailUrl: string | null;
  privacyStatus: string | null;
  url: string;
  musicUrl: string | null;
}

export interface YoutubeImportCandidate {
  position: number;
  videoId: string;
  available: boolean;
  videoTitle: string;
  channelTitle: string | null;
  title: string;
  artist: string;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  isMusic: boolean | null;
  duplicateOf: number | null;
  match: { songId: number; title: string; artist: string; reason: 'video' | 'title' } | null;
}

export interface YoutubeImportPreview {
  playlist: YoutubePlaylistSummary;
  items: YoutubeImportCandidate[];
}

export type YoutubeImportItem =
  | { action: 'link'; videoId: string; songId: number }
  | {
      action: 'create';
      videoId: string;
      title: string;
      artist: string;
      durationSeconds: number | null;
      thumbnailUrl: string | null;
    };

export interface YoutubeImportInput {
  playlist: { name: string; description: string | null } | null;
  categoryIds: number[];
  items: YoutubeImportItem[];
}

export interface YoutubeImportResult {
  createdSongs: number;
  linkedSongs: number;
  existingSongs: number;
  playlistId: number | null;
}

export type YoutubePrivacy = 'private' | 'unlisted' | 'public';

export interface YoutubeSyncResult {
  youtubePlaylistId: string;
  url: string;
  musicUrl: string;
  created: boolean;
  recreated: boolean;
  added: number;
  removed: number;
  moved: number;
  orderSkipped: boolean;
  unavailable: Array<{ songId: number; title: string; artist: string }>;
  withoutVideo: Array<{ songId: number; title: string; artist: string }>;
}

export interface YoutubeSyncJob {
  id: string;
  playlistId: number;
  status: 'running' | 'done' | 'failed';
  done: number;
  total: number;
  result: YoutubeSyncResult | null;
  error: { message: string; code: string | null } | null;
  startedAt: string;
}
