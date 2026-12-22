// Validierung aller Eingaben der API. Leere Texte und fehlende Felder werden
// einheitlich zu NULL, damit in der Datenbank nie leere Zeichenketten landen.

import * as z from 'zod';
import { isCalendarDate, isMonday, isPeriodStart, PERIOD_KINDS } from './services/weeks.ts';
import { VIDEO_ID_PATTERN } from './services/youtubeIds.ts';

z.config(z.locales.de());

const idSchema = z.number().int().positive().max(2_147_483_647);

function unique(ids: number[]): number[] {
  return [...new Set(ids)];
}

const idList = (maxLength: number) => z.array(idSchema).max(maxLength).default([]).transform(unique);

/** Höchstens so viele Genres hat ein Song. */
export const MAX_GENRES_PER_SONG = 20;

/** Leere Einträge entfallen; jedes Genre zählt nur einmal, gleich in welcher Schreibweise (die erste bleibt). */
function uniqueGenres(genres: string[]): string[] {
  const seen = new Set<string>();
  return genres.filter((genre) => {
    const key = genre.toLowerCase();
    if (genre === '' || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const genreList = z
  .array(z.string().trim().max(100))
  .max(MAX_GENRES_PER_SONG, `Bitte höchstens ${MAX_GENRES_PER_SONG} Genres angeben.`)
  .default([])
  .transform(uniqueGenres);

const requiredText = (maxLength: number, messageWhenEmpty: string) =>
  z.string({ error: messageWhenEmpty }).trim().min(1, messageWhenEmpty).max(maxLength);

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .nullish()
    .transform((value) => (value ? value : null));

/** Sprachen mit fester Schreibweise; alles andere bleibt, wie es eingegeben wurde. */
export const KNOWN_LANGUAGES = ['Deutsch', 'Englisch', 'Instrumental'] as const;

/** Sprache eines Songs: „deutsch“ wird zu „Deutsch“, leer zu NULL. */
const optionalLanguage = z
  .string()
  .trim()
  .max(50)
  .nullish()
  .transform((value) => {
    if (!value) return null;
    return KNOWN_LANGUAGES.find((known) => known.toLowerCase() === value.toLowerCase()) ?? value;
  });

const optionalInt = (min: number, max: number) =>
  z
    .number()
    .int()
    .min(min)
    .max(max)
    .nullish()
    .transform((value) => value ?? null);

function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

function hostMatches(hostname: string, allowedDomains: readonly string[]): boolean {
  const host = hostname.toLowerCase();
  return allowedDomains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/**
 * Optionaler Link. Nur http(s) ist erlaubt – so kann nie ein „javascript:“-Link
 * gespeichert und später im Frontend als anklickbarer Link ausgegeben werden.
 */
const optionalUrl = (label: string, allowedDomains?: readonly string[]) =>
  z
    .string()
    .trim()
    .max(2000)
    .nullish()
    .transform((value) => (value ? value : null))
    .refine(
      (value) => value === null || parseHttpUrl(value) !== null,
      `${label}: Bitte einen vollständigen Link angeben, der mit https:// beginnt.`,
    )
    .refine(
      (value) => {
        if (value === null || !allowedDomains) return true;
        const url = parseHttpUrl(value);
        return url === null || hostMatches(url.hostname, allowedDomains);
      },
      `${label}: Der Link gehört nicht zu ${(allowedDomains ?? []).join(' oder ')}.`,
    );

export const APPLE_MUSIC_DOMAINS = ['music.apple.com', 'itunes.apple.com', 'apple.co'] as const;
export const YOUTUBE_DOMAINS = ['youtube.com', 'youtu.be'] as const;
export const YOUTUBE_MUSIC_DOMAINS = ['music.youtube.com'] as const;

export const songInputSchema = z.object({
  title: requiredText(300, 'Bitte einen Titel angeben.'),
  artist: requiredText(300, 'Bitte einen Interpreten angeben.'),
  album: optionalText(300),
  durationSeconds: optionalInt(1, 86_399),
  releaseYear: optionalInt(1000, 2200),
  genres: genreList,
  bpm: optionalInt(20, 400),
  musicalKey: optionalText(20),
  explicit: z
    .boolean()
    .nullish()
    .transform((value) => value ?? null),
  language: optionalLanguage,
  energy: optionalInt(1, 5),
  mood: optionalInt(1, 5),
  singAlong: optionalInt(1, 5),
  rating: optionalInt(1, 5),
  notes: optionalText(5000),
  appleMusicUrl: optionalUrl('Apple Music', APPLE_MUSIC_DOMAINS),
  youtubeUrl: optionalUrl('YouTube', YOUTUBE_DOMAINS),
  youtubeMusicUrl: optionalUrl('YouTube Music', YOUTUBE_MUSIC_DOMAINS),
  artworkUrl: optionalUrl('Cover'),
  categoryIds: idList(200),
});
export type SongInput = z.infer<typeof songInputSchema>;

/**
 * Einzelne Angaben eines Songs ändern, ohne alle zu schicken. Bisher nur die Bewertung (etwa beim
 * Übernehmen eines Vorschlags aus dem Vergleichen); andere Felder lehnt die API ab.
 */
export const songPatchSchema = z.strictObject({
  rating: z
    .number({ error: 'Bitte eine Bewertung von 1 bis 5 angeben oder null.' })
    .int()
    .min(1)
    .max(5)
    .nullable(),
});

export const COMPARISON_RESULTS = ['left', 'right', 'equal'] as const;

const resultSchema = z.enum(COMPARISON_RESULTS, { error: 'Bitte angeben, welchen der beiden Songs du lieber hörst.' });

/** Antwort auf „Welchen hörst du lieber?“ */
export const comparisonInputSchema = z
  .object({
    leftSongId: idSchema,
    rightSongId: idSchema,
    result: resultSchema,
  })
  .refine((input) => input.leftSongId !== input.rightSongId, {
    message: 'Ein Song lässt sich nicht mit sich selbst vergleichen.',
    path: ['rightSongId'],
  });
export type ComparisonInput = z.infer<typeof comparisonInputSchema>;

/** Eine gespeicherte Antwort ändern; die beiden Songs bleiben, wie sie sind. */
export const comparisonPatchSchema = z.strictObject({ result: resultSchema });

/** Wessen Vergleiche gemeint sind (Abfrageparameter) */
export const comparisonsQuerySchema = z.object({
  songId: z
    .string({ error: 'Bitte angeben, um welchen Song es geht.' })
    .regex(/^[1-9]\d{0,8}$/, 'Bitte angeben, um welchen Song es geht.')
    .transform(Number),
});

/** Höchstens so viele zuletzt gezeigte bzw. übersprungene Paare werden berücksichtigt. */
const MAX_PAIRS = 200;

/** Paare von Song-IDs als „12-34,56-78“ (Abfrageparameter) */
const songPairList = z
  .string()
  .trim()
  .max(10 * MAX_PAIRS * 2, 'Zu viele Paare.')
  .regex(/^(\d{1,9}-\d{1,9}(,\d{1,9}-\d{1,9})*)?$/, 'Paare bitte als „12-34,56-78“ angeben.')
  .optional()
  .transform((value) =>
    (value ? value.split(',') : []).slice(-MAX_PAIRS).map((pair) => {
      const [a, b] = pair.split('-').map(Number);
      return [a!, b!] as const;
    }),
  );

/** Sternstufen als „5,4,unrated“ (Abfrageparameter); unrated steht für die Songs ohne Sterne und wird zu null. */
const levelList = z
  .string()
  .trim()
  .regex(/^(([1-5]|unrated)(,([1-5]|unrated))*)?$/, 'Stufen bitte als „5,4,unrated“ angeben.')
  .optional()
  .transform((value) => (value ? value.split(',') : []).map((level) => (level === 'unrated' ? null : Number(level))));

/** Welches Paar als Nächstes? recent: zuletzt gezeigte Paare dieser Runde, das jüngste zuletzt. */
export const nextPairQuerySchema = z.object({
  recent: songPairList,
  /** In dieser Runde übersprungene Paare („kenne ich zu wenig“) */
  skipped: songPairList,
  /** Nur Songs aus diesen Stufen; ohne Angabe alle */
  levels: levelList,
});

/** Eintrag der Merkliste: freier Text („Interpret – Titel“) oder ein Link. */
export const notedSongInputSchema = z.object({
  text: requiredText(2000, 'Bitte etwas eintragen: Interpret und Titel oder einen Link.'),
});

export const CATEGORY_KINDS = ['feature', 'occasion', 'mood'] as const;

const categoryKind = z.enum(CATEGORY_KINDS, { error: 'Bitte als Art Merkmal, Anlass oder Stimmung angeben.' });

/** Höchstens so viele Beispielsongs hat eine Kategorie. */
export const MAX_EXAMPLE_SONGS = 3;

export const categoryInputSchema = z.object({
  name: requiredText(60, 'Bitte einen Namen angeben.'),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Die Farbe muss ein Hex-Wert wie #2a78d6 sein.')
    .transform((value) => value.toLowerCase())
    .default('#2a78d6'),
  description: optionalText(500),
  /** Fehlt die Art, gilt die Kategorie als Merkmal. */
  kind: categoryKind.default('feature'),
  /** Beispielsongs in der gewünschten Reihenfolge; sie müssen die Kategorie tragen. */
  exampleSongIds: z
    .array(idSchema)
    .max(MAX_EXAMPLE_SONGS, `Bitte höchstens ${MAX_EXAMPLE_SONGS} Beispielsongs wählen.`)
    .default([])
    .transform(unique),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

/** Arten mehrerer Kategorien auf einmal festlegen (Bestätigen der vorgeschlagenen Arten). */
export const categoryKindsSchema = z.object({
  kinds: z
    .array(z.object({ categoryId: idSchema, kind: categoryKind }))
    .max(1000)
    .default([]),
});

/** „In Genre umwandeln“: dieses Genre bekommen alle Songs der Kategorie. */
export const categoryGenreSchema = z.object({
  genre: requiredText(100, 'Bitte ein Genre angeben.'),
});

/** Einstellungen ändern; nicht genannte bleiben, wie sie sind. */
export const settingsPatchSchema = z.strictObject({
  maxFeaturesPerSong: z
    .number({ error: 'Bitte eine Zahl von 1 bis 10 angeben.' })
    .int('Bitte eine ganze Zahl von 1 bis 10 angeben.')
    .min(1, 'Bitte eine Zahl von 1 bis 10 angeben.')
    .max(10, 'Bitte eine Zahl von 1 bis 10 angeben.')
    .optional(),
});

export const PLAYLIST_ORDERS = ['shuffle', 'best-first', 'energy-up', 'energy-down', 'energy-arc'] as const;

export const generatorCriteriaSchema = z.object({
  /** Gewünschte Kategorien; leer bedeutet „egal“. */
  includeCategoryIds: idList(200),
  /** any: mindestens eine der gewünschten Kategorien, all: alle. */
  matchMode: z.enum(['any', 'all']).default('any'),
  /** Songs mit einer dieser Kategorien kommen nie in die Playlist. */
  excludeCategoryIds: idList(200),
  /** Einzelne Songs, die nicht vorgeschlagen werden sollen. */
  excludeSongIds: idList(5000),
  /** Erlaubte Genres (Haupt- oder Untergenres); leer bedeutet „egal“. */
  genres: z.array(z.string().trim().min(1).max(100)).max(200).default([]),
  minRating: optionalInt(1, 5),
  energyMin: optionalInt(1, 5),
  energyMax: optionalInt(1, 5),
  /** Stimmung von–bis; gespeicherte Kriterien von vor der Stimmung haben die Angabe nicht (gilt als egal). */
  moodMin: optionalInt(1, 5),
  moodMax: optionalInt(1, 5),
  singAlongMin: optionalInt(1, 5),
  singAlongMax: optionalInt(1, 5),
  yearFrom: optionalInt(1000, 2200),
  yearTo: optionalInt(1000, 2200),
  /** Songs mit explizitem Text weglassen (unbekannte bleiben dabei). */
  excludeExplicit: z.boolean().default(false),
  /** Erlaubte Sprachen (auch „Instrumental“); leer bedeutet „egal“. */
  languages: z.array(z.string().trim().min(1).max(50)).max(50).default([]),
  targetMinutes: optionalInt(1, 1440),
  maxSongs: optionalInt(1, 1000),
  maxPerArtist: optionalInt(1, 100),
  order: z.enum(PLAYLIST_ORDERS).default('shuffle'),
  /** Startwert des Zufallsgenerators; derselbe Wert liefert bei gleichem Bestand dieselbe Playlist. */
  seed: optionalInt(0, 4_294_967_295),
});
export type GeneratorCriteria = z.infer<typeof generatorCriteriaSchema>;

export const playlistInputSchema = z.object({
  name: requiredText(200, 'Bitte einen Namen angeben.'),
  description: optionalText(2000),
  songIds: idList(5000),
  criteria: generatorCriteriaSchema.nullish().transform((value) => value ?? null),
});
export type PlaylistInput = z.infer<typeof playlistInputSchema>;

/** So viele Plätze hat die Top 5 einer Woche … */
export const TOP5_SIZE = 5;
/** … und höchstens so viele Honorable Mentions. */
export const MAX_TOP5_MENTIONS = 10;

const WEEK_FORMAT = 'Bitte die Woche als Datum ihres Montags angeben, etwa 2026-11-23.';

/** Woche der Top 5 als Datum ihres Montags (Pfad: PUT /api/top5/2026-11-23) */
export const top5WeekParamsSchema = z.object({
  week: z
    .string({ error: WEEK_FORMAT })
    .refine(isCalendarDate, { message: WEEK_FORMAT, abort: true })
    .refine(isMonday, 'Eine Woche beginnt am Montag – bitte das Datum ihres Montags angeben.'),
});

const PERIOD_FORMAT = 'Bitte den Zeitraum als Datum seines ersten Tages angeben, etwa 2026-10-01.';

/** Zeitraum der Top 5 mit seinem ersten Tag (Pfad: PUT /api/top5/periods/quarter/2026-10-01) */
export const top5PeriodParamsSchema = z
  .object({
    kind: z.enum(PERIOD_KINDS, { error: 'Bitte als Zeitraum month, quarter oder year angeben.' }),
    start: z.string({ error: PERIOD_FORMAT }).refine(isCalendarDate, PERIOD_FORMAT),
  })
  .refine(({ kind, start }) => isPeriodStart(kind, start), {
    message: 'An diesem Tag beginnt kein solcher Zeitraum – bitte den ersten Tag angeben, etwa 2026-10-01.',
    path: ['start'],
  });

/** Top 5 einer Woche oder eines Zeitraums: Platz 1 bis 5 in dieser Reihenfolge, dazu die Honorable Mentions. */
export const top5InputSchema = z
  .object({
    top: z
      .array(idSchema)
      .max(TOP5_SIZE, `Bitte höchstens ${TOP5_SIZE} Songs in die Top 5 nehmen.`)
      .default([])
      .transform(unique),
    mentions: z
      .array(idSchema)
      .max(MAX_TOP5_MENTIONS, `Bitte höchstens ${MAX_TOP5_MENTIONS} Honorable Mentions wählen.`)
      .default([])
      .transform(unique),
  })
  .refine((input) => !input.mentions.some((id) => input.top.includes(id)), {
    message: 'Ein Song steht entweder in den Top 5 oder bei den Honorable Mentions, nicht an beiden Stellen.',
    path: ['mentions'],
  });
export type Top5Input = z.infer<typeof top5InputSchema>;

export const lookupQuerySchema = z.object({
  term: z
    .string({ error: 'Bitte einen Suchbegriff angeben.' })
    .trim()
    .min(2, 'Der Suchbegriff ist zu kurz.')
    .max(200),
});

/** Eingefügter Link zu einem Song (Apple Music, YouTube, YouTube Music). */
export const linkQuerySchema = z.object({
  url: z.string({ error: 'Bitte einen Link angeben.' }).trim().min(1, 'Bitte einen Link angeben.').max(2000, 'Der Link ist zu lang.'),
});

export const JOB_KINDS = ['youtube-links', 'release-years'] as const;

/** Art eines Auftrags über die Bibliothek */
export const jobKindSchema = z.object({
  kind: z.enum(JOB_KINDS, { error: 'Diese Art von Auftrag gibt es nicht.' }),
});

export const jobStartSchema = jobKindSchema;

/** Erscheinungsjahre übernehmen (Ergebnis von „Erscheinungsjahre prüfen“). */
export const releaseYearChangesSchema = z.object({
  changes: z
    .array(z.object({ songId: idSchema, releaseYear: z.number().int().min(1000).max(2200) }))
    .min(1, 'Bitte mindestens einen Song auswählen.')
    .max(5000),
});

/** Angaben zum Song für die Online-Suche nach Tempo und Genres. */
export const songLookupQuerySchema = z.object({
  title: z.string({ error: 'Bitte einen Titel angeben.' }).trim().min(1, 'Bitte einen Titel angeben.').max(300),
  artist: z.string({ error: 'Bitte einen Interpreten angeben.' }).trim().min(1, 'Bitte einen Interpreten angeben.').max(300),
  /** Dauer in Sekunden; hilft, unter mehreren Fassungen die richtige zu finden. */
  duration: z.coerce.number().int().min(1).max(86_399).optional(),
});

// --- YouTube ---------------------------------------------------------------

const videoIdSchema = z.string().regex(VIDEO_ID_PATTERN, 'Ungültige YouTube-Video-ID.');

export const youtubeSearchQuerySchema = z.object({
  // Lange Songtitel werden gekürzt statt abgelehnt; für die Suche reicht der Anfang.
  q: z
    .string({ error: 'Bitte einen Suchbegriff angeben.' })
    .trim()
    .min(2, 'Der Suchbegriff ist zu kurz.')
    .max(2000, 'Der Suchbegriff ist zu lang.')
    .transform((value) => value.slice(0, 200)),
  /** Angaben zum gesuchten Song – damit werden die Treffer bewertet. */
  title: z.string().trim().max(300).optional(),
  artist: z.string().trim().max(300).optional(),
  duration: z.coerce.number().int().min(1).max(86_399).optional(),
});

export const youtubeLinksSchema = z.object({
  links: z
    .array(z.object({ songId: idSchema, videoId: videoIdSchema }))
    .min(1, 'Bitte mindestens einen Link auswählen.')
    .max(1000),
});

export const YOUTUBE_PRIVACY = ['private', 'unlisted', 'public'] as const;

export const youtubeExportSchema = z.object({
  /** Sichtbarkeit einer neu angelegten YouTube-Playlist */
  privacyStatus: z.enum(YOUTUBE_PRIVACY).default('private'),
});

export const youtubeImportSchema = z.object({
  /** null: nur Songs übernehmen, keine Playlist in der App anlegen */
  playlist: z
    .object({
      name: requiredText(200, 'Bitte einen Namen für die Playlist angeben.'),
      description: optionalText(2000),
    })
    .nullish()
    .transform((value) => value ?? null),
  /** Kategorien für neu angelegte Songs */
  categoryIds: idList(200),
  items: z
    .array(
      z.discriminatedUnion('action', [
        z.object({ action: z.literal('link'), videoId: videoIdSchema, songId: idSchema }),
        z.object({
          action: z.literal('create'),
          videoId: videoIdSchema,
          title: requiredText(300, 'Bitte bei jedem neuen Song einen Titel angeben.'),
          artist: requiredText(300, 'Bitte bei jedem neuen Song einen Interpreten angeben.'),
          durationSeconds: optionalInt(1, 86_399),
          thumbnailUrl: optionalUrl('Cover'),
        }),
      ]),
    )
    .min(1, 'Bitte mindestens ein Video auswählen.')
    .max(1000),
});
export type YoutubeImportInput = z.infer<typeof youtubeImportSchema>;
