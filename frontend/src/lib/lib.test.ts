import { describe, expect, test } from 'vitest';
import type { Category, CategoryKind, ComparisonResult, GeneratorCriteria, GenreInfo, Song, SongRanking, Top5Week } from '../types.ts';
import {
  countFeatures,
  describeShare,
  groupByKind,
  isCommon,
  toggleCategory,
  whichFeaturesQuestion,
  type CategorySelection,
} from './categoryKinds.ts';
import { describeCriteria, EMPTY_CRITERIA, suggestPlaylistName } from './criteria.ts';
import { toCsv, toFilename } from './csv.ts';
import { formatCount, formatDuration, formatRelativeTime, formatTotalDuration, parseDuration } from './format.ts';
import {
  GenreIndex,
  genreTree,
  libraryGenreGroups,
  sameGenres,
  type GenreTreeMainRow,
  type GenreTreeOptions,
} from './genres.ts';
import {
  extractAppleTrackId,
  extractYoutubeId,
  looksLikeLink,
  previewSourceOf,
  searchUrl,
  streamingLinks,
  youtubeQueueUrl,
  YOUTUBE_QUEUE_LIMIT,
} from './links.ts';
import { duplicateFinder } from './songMatching.ts';
import {
  MOOD_REGIONS,
  moveInField,
  regionCriteria,
  regionOf,
  regionOfCriteria,
  regionPosition,
  songsByCell,
} from './moodField.ts';
import {
  compareActionForKey,
  describePlace,
  describePair,
  describeStanding,
  describeSuggestion,
  forgetPair,
  levelProgress,
  opponentOf,
  outcomeOf,
  OUTCOMES,
  rankedRatingOf,
  rememberPair,
  resultFor,
} from './ranking.ts';
import { librarySuggestions, type SuggestionTarget } from './suggestions.ts';
import {
  canInsert,
  describeInsert,
  describeMovement,
  hasRoom,
  insertSong,
  movementOf,
  moveSong,
  nextTarget,
  pickerEntries,
  removeSong,
  shownTarget,
  splitRanking,
  suggestFrom,
  targetIndex,
  top5Path,
  weeksInTop,
} from './top5.ts';
import {
  addWeeks,
  formatWeekRange,
  formatWeekRangeShort,
  isoWeekOf,
  isWeekStart,
  weekLabel,
  weekStartOf,
} from './weeks.ts';
import { libraryLanguages, suggestLanguage } from './languages.ts';
import {
  addGenre,
  distinctGenres,
  filterSongs,
  mergeGenres,
  normalizeText,
  removeGenre,
  SONG_CSV_HEADER,
  songCsvRow,
  sortSongs,
  totalDuration,
} from './songs.ts';

let nextId = 1;

function song(overrides: Partial<Song> = {}): Song {
  const id = nextId++;
  return {
    id,
    title: `Titel ${id}`,
    artist: `Interpret ${id}`,
    album: null,
    durationSeconds: null,
    releaseYear: null,
    genres: [],
    mainGenres: [],
    bpm: null,
    musicalKey: null,
    explicit: null,
    language: null,
    energy: null,
    mood: null,
    singAlong: null,
    rating: null,
    notes: null,
    appleMusicUrl: null,
    youtubeUrl: null,
    youtubeMusicUrl: null,
    artworkUrl: null,
    categoryIds: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/** Stand eines Songs aus dem Vergleichen */
function ranking(overrides: Partial<SongRanking> & { songId: number }): SongRanking {
  return {
    rating: 4,
    comparisons: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    strength: 1,
    place: null,
    placeTo: null,
    levelSize: 50,
    rankedRating: 4,
    estimatedRating: null,
    suggestion: null,
    ...overrides,
  };
}

describe('Dauer', () => {
  test('formatDuration zeigt Minuten:Sekunden, ab einer Stunde mit Stunden', () => {
    expect(formatDuration(217)).toBe('3:37');
    expect(formatDuration(5)).toBe('0:05');
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3725)).toBe('1:02:05');
    expect(formatDuration(null)).toBe('–');
  });

  test('formatTotalDuration fasst in Stunden und Minuten zusammen', () => {
    expect(formatTotalDuration(0)).toBe('0 Min.');
    expect(formatTotalDuration(2700)).toBe('45 Min.');
    expect(formatTotalDuration(7200)).toBe('2 Std.');
    expect(formatTotalDuration(9060)).toBe('2 Std. 31 Min.');
    expect(formatTotalDuration(3599)).toBe('1 Std.');
  });

  test('parseDuration versteht m:ss, h:mm:ss und reine Minuten', () => {
    expect(parseDuration('3:37')).toEqual({ ok: true, seconds: 217 });
    expect(parseDuration(' 03:07 ')).toEqual({ ok: true, seconds: 187 });
    expect(parseDuration('1:02:05')).toEqual({ ok: true, seconds: 3725 });
    expect(parseDuration('4')).toEqual({ ok: true, seconds: 240 });
    expect(parseDuration('75:30')).toEqual({ ok: true, seconds: 4530 });
    expect(parseDuration('')).toEqual({ ok: true, seconds: null });
    expect(parseDuration('   ')).toEqual({ ok: true, seconds: null });
  });

  test('parseDuration lehnt Unsinn ab', () => {
    for (const input of ['abc', '3:77', '3:5:99', '1:2:3:4', '-3:00', '3,5', '0:00', '0', '3:', ':30', '24:00:00']) {
      expect(parseDuration(input), input).toEqual({ ok: false });
    }
  });

  test('formatDuration und parseDuration passen zusammen', () => {
    for (const seconds of [1, 59, 60, 217, 3599, 3600, 86_399]) {
      expect(parseDuration(formatDuration(seconds))).toEqual({ ok: true, seconds });
    }
  });

  test('formatCount wählt Einzahl oder Mehrzahl', () => {
    expect(formatCount(1, 'Song', 'Songs')).toBe('1 Song');
    expect(formatCount(0, 'Song', 'Songs')).toBe('0 Songs');
    expect(formatCount(1234, 'Song', 'Songs')).toBe('1.234 Songs');
  });
});

describe('Streaming-Links', () => {
  test('extractYoutubeId erkennt die üblichen Link-Formen', () => {
    const id = '8AHCfZTRGiI';
    for (const link of [
      `https://www.youtube.com/watch?v=${id}`,
      `https://youtube.com/watch?v=${id}&list=PL123&t=42s`,
      `https://m.youtube.com/watch?feature=share&v=${id}`,
      `https://youtu.be/${id}`,
      `https://youtu.be/${id}?si=abc`,
      `https://music.youtube.com/watch?v=${id}&si=abc`,
      `https://www.youtube.com/shorts/${id}`,
      `https://www.youtube.com/embed/${id}?start=3`,
      `https://www.youtube.com/live/${id}`,
      `  https://youtu.be/${id}  `,
    ]) {
      expect(extractYoutubeId(link), link).toBe(id);
    }
  });

  test('extractYoutubeId liefert null, wenn keine Video-ID zu finden ist', () => {
    for (const link of [
      null,
      undefined,
      '',
      'kein link',
      'https://www.youtube.com/',
      'https://www.youtube.com/playlist?list=PL123',
      'https://www.youtube.com/watch?v=zukurz',
      'https://www.youtube.com/results?search_query=hurt',
      'https://example.org/watch?v=8AHCfZTRGiI',
      'https://notyoutu.be/8AHCfZTRGiI',
    ]) {
      expect(extractYoutubeId(link), String(link)).toBeNull();
    }
  });

  test('ohne gespeicherte Links führen alle drei Plattformen zur Suche', () => {
    const links = streamingLinks(song({ artist: 'Die Ärzte', title: 'Schrei nach Liebe & mehr' }));
    expect(links.map((link) => [link.platform, link.direct])).toEqual([
      ['appleMusic', false],
      ['youtube', false],
      ['youtubeMusic', false],
    ]);
    const term = 'Die%20%C3%84rzte%20Schrei%20nach%20Liebe%20%26%20mehr';
    expect(links.map((link) => link.url)).toEqual([
      `https://music.apple.com/search?term=${term}`,
      `https://www.youtube.com/results?search_query=${term}`,
      `https://music.youtube.com/search?q=${term}`,
    ]);
  });

  test('gespeicherte Links werden unverändert verwendet', () => {
    const stored = {
      appleMusicUrl: 'https://music.apple.com/de/album/hurt/1440811207?i=1440811252',
      youtubeUrl: 'https://youtu.be/8AHCfZTRGiI',
      youtubeMusicUrl: 'https://music.youtube.com/watch?v=AAAAAAAAAAA',
    };
    const links = streamingLinks(song(stored));
    expect(links.every((link) => link.direct)).toBe(true);
    expect(links.map((link) => link.url)).toEqual(Object.values(stored));
  });

  test('ein YouTube-Link genügt für YouTube und YouTube Music', () => {
    const fromYoutube = streamingLinks(song({ youtubeUrl: 'https://youtu.be/8AHCfZTRGiI' }));
    expect(fromYoutube[2]).toMatchObject({ direct: true, url: 'https://music.youtube.com/watch?v=8AHCfZTRGiI' });

    const fromMusic = streamingLinks(song({ youtubeMusicUrl: 'https://music.youtube.com/watch?v=8AHCfZTRGiI' }));
    expect(fromMusic[1]).toMatchObject({ direct: true, url: 'https://www.youtube.com/watch?v=8AHCfZTRGiI' });
    expect(fromMusic[0]!.direct).toBe(false);
  });

  test('die Apple-Music-Suche führt in den Katalog des eingestellten Landes', () => {
    expect(searchUrl('appleMusic', 'Hurt', 'de')).toBe('https://music.apple.com/de/search?term=Hurt');
    expect(searchUrl('appleMusic', 'Hurt')).toBe('https://music.apple.com/search?term=Hurt');
    // Nur zweistellige Ländercodes gelangen in die Adresse.
    expect(searchUrl('appleMusic', 'Hurt', '../x')).toBe('https://music.apple.com/search?term=Hurt');
    expect(searchUrl('youtube', 'Hurt', 'de')).toBe('https://www.youtube.com/results?search_query=Hurt');
    expect(streamingLinks(song({ artist: 'A', title: 'B' }), 'de')[0]!.url).toBe(
      'https://music.apple.com/de/search?term=A%20B',
    );
  });

  test('searchUrl kürzt Leerraum und kodiert Sonderzeichen', () => {
    expect(searchUrl('youtube', '  AC/DC T.N.T. ')).toBe('https://www.youtube.com/results?search_query=AC%2FDC%20T.N.T.');
  });

  test('youtubeQueueUrl baut eine Wiedergabeliste ohne Dopplungen und mit Obergrenze', () => {
    expect(youtubeQueueUrl([])).toBeNull();
    expect(youtubeQueueUrl(['aaaaaaaaaaa', 'bbbbbbbbbbb', 'aaaaaaaaaaa'])).toBe(
      'https://www.youtube.com/watch_videos?video_ids=aaaaaaaaaaa,bbbbbbbbbbb',
    );
    const many = Array.from({ length: 80 }, (_, index) => `video${String(index).padStart(6, '0')}`);
    const url = new URL(youtubeQueueUrl(many)!);
    expect(url.searchParams.get('video_ids')!.split(',')).toHaveLength(YOUTUBE_QUEUE_LIMIT);
  });

  test('zum Reinhören gilt die Hörprobe von Apple vor dem YouTube-Video', () => {
    const links = { appleMusicUrl: null, youtubeUrl: null, youtubeMusicUrl: null };
    const appleMusicUrl = 'https://music.apple.com/de/album/hurt/1440811595?i=1440811605';
    const youtubeUrl = 'https://youtu.be/8AHCfZTRGiI';
    expect(previewSourceOf({ ...links, appleMusicUrl, youtubeUrl })).toEqual({ appleMusicUrl });
    // Ein Album-Link führt zu keinem einzelnen Song, dann zählt das Video.
    const album = 'https://music.apple.com/de/album/american-iv/1440811595';
    expect(previewSourceOf({ ...links, appleMusicUrl: album, youtubeUrl })).toEqual({ videoId: '8AHCfZTRGiI' });
    expect(previewSourceOf({ ...links, youtubeMusicUrl: 'https://music.youtube.com/watch?v=8AHCfZTRGiI' })).toEqual({
      videoId: '8AHCfZTRGiI',
    });
    expect(previewSourceOf(links)).toBeNull();
  });
});

describe('CSV', () => {
  test('trennt mit Semikolon und setzt Anführungszeichen nur wo nötig', () => {
    expect(toCsv(['Titel', 'Dauer'], [['Hurt', 217]])).toBe('Titel;Dauer\r\nHurt;217\r\n');
    expect(toCsv(['a'], [['mit; Semikolon'], ['mit "Zitat"'], ['mit\nUmbruch'], [null], [undefined]])).toBe(
      'a\r\n"mit; Semikolon"\r\n"mit ""Zitat"""\r\n"mit\nUmbruch"\r\n\r\n\r\n',
    );
  });

  test('entschärft Zellen, die ein Tabellenprogramm als Formel lesen würde', () => {
    expect(toCsv(['a'], [['=SUMME(A1)'], ['+44'], ['-'], ['@home']])).toBe("a\r\n'=SUMME(A1)\r\n'+44\r\n'-\r\n'@home\r\n");
    // Zahlen bleiben Zahlen, auch negative.
    expect(toCsv(['a'], [[-5]])).toBe('a\r\n-5\r\n');
  });

  test('toFilename entfernt Zeichen, die in Dateinamen nicht erlaubt sind', () => {
    expect(toFilename('Abend/Runde: "ruhig"?')).toBe('Abend Runde ruhig');
    expect(toFilename('  Sommer   2026 ')).toBe('Sommer 2026');
    expect(toFilename('???', 'playlist')).toBe('playlist');
  });
});

describe('Songliste', () => {
  const hurt = song({
    title: 'Hurt',
    artist: 'Johnny Cash',
    album: 'American IV',
    genres: ['Country'],
    mainGenres: ['Country'],
    categoryIds: [1, 2],
  });
  const maedchen = song({
    title: 'Mädchen',
    artist: 'Lucilectric',
    genres: ['Pop', 'Neue Deutsche Welle'],
    mainGenres: ['Pop', 'Electronic'],
    categoryIds: [2],
  });
  const africa = song({ title: 'Africa', artist: 'Toto', categoryIds: [] });
  const all = [hurt, maedchen, africa];
  const noFilter = { text: '', categoryIds: [], onlyUncategorized: false };

  test('normalizeText ignoriert Groß-/Kleinschreibung und Akzente', () => {
    expect(normalizeText('Mädchen Café BEYONCÉ')).toBe('madchen cafe beyonce');
  });

  test('die Suche findet alle Wörter in Titel, Interpret, Album oder Genre', () => {
    const search = (text: string) => filterSongs(all, { ...noFilter, text }).map((s) => s.title);
    expect(search('')).toEqual(['Hurt', 'Mädchen', 'Africa']);
    expect(search('cash')).toEqual(['Hurt']);
    expect(search('hurt johnny')).toEqual(['Hurt']);
    expect(search('american')).toEqual(['Hurt']);
    expect(search('madchen')).toEqual(['Mädchen']);
    expect(search('MÄDCHEN')).toEqual(['Mädchen']);
    expect(search('pop')).toEqual(['Mädchen']);
    expect(search('deutsche welle')).toEqual(['Mädchen']);
    // Auch das Hauptgenre zählt, obwohl es nicht am Song steht.
    expect(search('electronic')).toEqual(['Mädchen']);
    expect(search('hurt toto')).toEqual([]);
  });

  test('Kategorie-Filter verlangen alle gewählten Kategorien', () => {
    const byCategories = (categoryIds: number[]) => filterSongs(all, { ...noFilter, categoryIds }).map((s) => s.title);
    expect(byCategories([2])).toEqual(['Hurt', 'Mädchen']);
    expect(byCategories([1, 2])).toEqual(['Hurt']);
    expect(byCategories([3])).toEqual([]);
    expect(filterSongs(all, { ...noFilter, onlyUncategorized: true })).toEqual([africa]);
  });

  test('sortiert nach Text ohne Rücksicht auf Groß-/Kleinschreibung und Umlaute', () => {
    const songs = [song({ artist: 'Zaz' }), song({ artist: 'ärzte' }), song({ artist: 'ABBA' }), song({ artist: 'abba', title: 'A' })];
    const sorted = sortSongs(songs, { key: 'artist', descending: false }).map((s) => s.artist);
    expect(sorted).toEqual(['abba', 'ABBA', 'ärzte', 'Zaz']);
    expect(sortSongs(songs, { key: 'artist', descending: true })[0]!.artist).toBe('Zaz');
  });

  test('Songs ohne Angabe stehen beim Sortieren nach Zahlen immer am Ende', () => {
    const short = song({ durationSeconds: 100 });
    const long = song({ durationSeconds: 300 });
    const unknown = song({ durationSeconds: null });
    const songs = [unknown, long, short];
    expect(sortSongs(songs, { key: 'duration', descending: false })).toEqual([short, long, unknown]);
    expect(sortSongs(songs, { key: 'duration', descending: true })).toEqual([long, short, unknown]);
  });

  test('sortiert nach Hinzufügedatum und lässt die Eingabe unverändert', () => {
    const older = song({ createdAt: '2026-01-01T10:00:00.000Z' });
    const newer = song({ createdAt: '2026-03-01T10:00:00.000Z' });
    const songs = [older, newer];
    expect(sortSongs(songs, { key: 'added', descending: true })).toEqual([newer, older]);
    expect(songs).toEqual([older, newer]);
  });

  test('totalDuration zählt Songs ohne Dauer nicht mit', () => {
    expect(totalDuration([song({ durationSeconds: 100 }), song(), song({ durationSeconds: 20 })])).toBe(120);
  });

  test('distinctGenres sammelt die Genres aller Songs, fasst Schreibweisen zusammen und sortiert', () => {
    const songs = [
      song({ genres: ['Rock'] }),
      song({ genres: ['pop', 'Dance'] }),
      song({ genres: ['Pop', 'rock'] }),
      song({ genres: [' '] }),
      song(),
    ];
    expect(distinctGenres(songs)).toEqual(['Dance', 'pop', 'Rock']);
  });

  test('mergeGenres nimmt die erste Schreibweise und ergänzt fehlende Genres', () => {
    expect(mergeGenres(['Pop', 'Rock'], ['rock', ' Jazz '])).toEqual(['Jazz', 'Pop', 'Rock']);
    expect(mergeGenres([], [])).toEqual([]);
  });

  test('addGenre und removeGenre achten nicht auf Groß-/Kleinschreibung und Satzzeichen', () => {
    expect(addGenre(['Pop'], ' Dance ')).toEqual(['Pop', 'Dance']);
    expect(addGenre(['Pop'], 'POP')).toEqual(['Pop']);
    expect(addGenre(['Hip-Hop'], 'hip hop')).toEqual(['Hip-Hop']);
    expect(addGenre(['Pop'], '   ')).toEqual(['Pop']);
    expect(removeGenre(['Pop', 'Dance'], 'dance')).toEqual(['Pop']);
  });

  test('songCsvRow schreibt Genres, Hauptgenres und Kategorien als Namen', () => {
    const categories = new Map<number, Category>([
      [1, { id: 1, name: 'ruhig', color: '#2a78d6', description: null, kind: 'feature', exampleSongIds: [], songCount: 1 }],
      [2, { id: 2, name: 'Abend', color: '#eb6834', description: null, kind: 'feature', exampleSongIds: [], songCount: 2 }],
    ]);
    const row = songCsvRow(
      {
        ...hurt,
        durationSeconds: 217,
        energy: 2,
        mood: 1,
        singAlong: 4,
        rating: 5,
        genres: ['Country Rock', 'Folk'],
        mainGenres: ['Rock', 'Country', 'Folk'],
        categoryIds: [1, 2, 99],
      },
      categories,
    );
    expect(row.slice(0, 5)).toEqual(['Hurt', 'Johnny Cash', 'American IV', '3:37', 217]);
    expect(row[6]).toBe('Country Rock, Folk');
    expect(row[7]).toBe('Rock, Country, Folk');
    expect(SONG_CSV_HEADER.slice(9, 13)).toEqual(['Energie', 'Mitsingen', 'Bewertung', 'Kategorien']);
    expect(row.slice(9, 13)).toEqual([2, 4, 5, 'Abend, ruhig']);
    // Neue Spalten kommen ans Ende, damit vorhandene Auswertungen der Datei weiter passen.
    expect(SONG_CSV_HEADER.at(-1)).toBe('Stimmung');
    expect(row.at(-1)).toBe(1);
    expect(row).toHaveLength(SONG_CSV_HEADER.length);
  });
});

describe('Generator-Kriterien', () => {
  const categories = new Map<number, Category>();

  test('describeCriteria nennt Energie- und Mitsingen-Bereich', () => {
    expect(
      describeCriteria({ ...EMPTY_CRITERIA, targetMinutes: null, energyMin: 2, energyMax: 4, singAlongMin: 4 }, categories),
    ).toEqual(['Energie 2–4', 'Mitsingen ab 4']);
    expect(describeCriteria({ ...EMPTY_CRITERIA, targetMinutes: null, singAlongMin: 3, singAlongMax: 3 }, categories)).toEqual([
      'Mitsingen 3',
    ]);
  });

  test('describeCriteria kommt mit Kriterien von vor dem Mitsingen-Filter zurecht', () => {
    const { singAlongMin: _min, singAlongMax: _max, ...old } = { ...EMPTY_CRITERIA, targetMinutes: null, energyMax: 2 };
    expect(describeCriteria(old as GeneratorCriteria, categories)).toEqual(['Energie bis 2']);
  });
});

describe('Arten der Kategorien', () => {
  const category = (id: number, kind: CategoryKind, name: string): Category => ({
    id,
    name,
    color: '#2a78d6',
    description: null,
    kind,
    exampleSongIds: [],
    songCount: 0,
  });
  const groovy = category(1, 'feature', 'groovy');
  const epic = category(2, 'feature', 'episch');
  const dreamy = category(3, 'feature', 'verträumt');
  const nostalgic = category(4, 'feature', 'nostalgisch');
  const sport = category(5, 'occasion', 'Sport');
  const happy = category(6, 'mood', 'fröhlich');
  const byId = new Map([groovy, epic, dreamy, nostalgic, sport, happy].map((item) => [item.id, item]));
  const select = (categoryIds: number[], pending: number | null = null): CategorySelection => ({ categoryIds, pending });

  test('groupByKind: Merkmale, Anlässe, Stimmungen in fester Reihenfolge, leere Arten fehlen', () => {
    const groups = groupByKind([happy, groovy, sport, epic]);
    expect(groups.map((group) => group.kind)).toEqual(['feature', 'occasion', 'mood']);
    expect(groups[0]!.categories.map((item) => item.name)).toEqual(['groovy', 'episch']);
    expect(groupByKind([sport]).map((group) => group.kind)).toEqual(['occasion']);
  });

  test('nur Merkmale zählen zur Höchstzahl, Anlässe und Stimmungen nicht', () => {
    expect(countFeatures([groovy.id, sport.id, happy.id, 99], byId)).toBe(1);
    const full = select([groovy.id, epic.id, dreamy.id]);
    expect(toggleCategory(full, sport.id, byId, 3)).toEqual(select([groovy.id, epic.id, dreamy.id, sport.id]));
    expect(toggleCategory(full, happy.id, byId, 3).pending).toBeNull();
  });

  test('ein viertes Merkmal wartet, bis ein anderes abgewählt ist, und rückt dann nach', () => {
    const full = select([groovy.id, epic.id, dreamy.id]);
    const waiting = toggleCategory(full, nostalgic.id, byId, 3);
    expect(waiting).toEqual(select([groovy.id, epic.id, dreamy.id], nostalgic.id));
    // Ein Anlass abwählen schafft keinen Platz für Merkmale.
    const withSport = toggleCategory(waiting, sport.id, byId, 3);
    expect(toggleCategory(withSport, sport.id, byId, 3).pending).toBe(nostalgic.id);
    expect(toggleCategory(waiting, epic.id, byId, 3)).toEqual(select([groovy.id, dreamy.id, nostalgic.id]));
  });

  test('ein zweiter Klick auf das wartende Merkmal verwirft es', () => {
    const waiting = select([groovy.id, epic.id, dreamy.id], nostalgic.id);
    expect(toggleCategory(waiting, nostalgic.id, byId, 3)).toEqual(select([groovy.id, epic.id, dreamy.id]));
  });

  test('mehr Merkmale als erlaubt bleiben; Neues kommt erst dazu, wenn Platz ist', () => {
    const tooMany = select([groovy.id, epic.id, dreamy.id, nostalgic.id]);
    const extra = category(7, 'feature', 'tanzbar');
    const known = new Map(byId).set(extra.id, extra);
    const waiting = toggleCategory(tooMany, extra.id, known, 3);
    expect(waiting.pending).toBe(extra.id);
    const oneLess = toggleCategory(waiting, groovy.id, known, 3);
    expect(oneLess).toEqual(select([epic.id, dreamy.id, nostalgic.id], extra.id));
    expect(toggleCategory(oneLess, epic.id, known, 3)).toEqual(select([dreamy.id, nostalgic.id, extra.id]));
    // Mit höherer Grenze kommt es sofort dazu.
    expect(toggleCategory(tooMany, extra.id, known, 5).categoryIds).toContain(extra.id);
  });

  test('Rückfrage, Anteil an der Bibliothek und die Grenze „unterscheidet kaum“', () => {
    expect(whichFeaturesQuestion(3)).toBe('Welche drei treffen am meisten zu?');
    expect(whichFeaturesQuestion(5)).toBe('Welche fünf treffen am meisten zu?');
    expect(whichFeaturesQuestion(1)).toBe('Welches trifft am meisten zu?');
    expect(describeShare(58, 92)).toBe('58 von 92 Songs, 63 %');
    expect(describeShare(0, 0)).toBe('0 von 0 Songs, 0 %');
    expect(isCommon(37, 92)).toBe(true);
    expect(isCommon(36, 92)).toBe(false);
    expect(isCommon(0, 0)).toBe(false);
  });
});

describe('Stimmungsfeld', () => {
  const categories = new Map<number, Category>([
    [1, { id: 1, name: 'Party', color: '#eb6834', description: null, kind: 'feature', exampleSongIds: [], songCount: 0 }],
  ]);
  const criteria = (overrides: Partial<GeneratorCriteria>): GeneratorCriteria => ({
    ...EMPTY_CRITERIA,
    targetMinutes: null,
    ...overrides,
  });

  test('die neun Bereiche decken jedes Kästchen genau einmal ab', () => {
    expect(MOOD_REGIONS.map((region) => region.name)).toEqual([
      'wütend',
      'aufpushend',
      'euphorisch',
      'melancholisch',
      'bittersüß',
      'fröhlich',
      'traurig',
      'nachdenklich',
      'entspannt',
    ]);
    for (let mood = 1; mood <= 5; mood++) {
      for (let energy = 1; energy <= 5; energy++) {
        const matching = MOOD_REGIONS.filter(
          (region) =>
            mood >= region.moodMin && mood <= region.moodMax && energy >= region.energyMin && energy <= region.energyMax,
        );
        expect(matching).toHaveLength(1);
        expect(regionOf(mood, energy)).toBe(matching[0]);
      }
    }
  });

  test('Bereiche laut Story: nach rechts heiterer, nach oben mehr Energie', () => {
    expect(regionOf(4, 3).name).toBe('fröhlich');
    expect(regionOf(5, 3).name).toBe('fröhlich');
    expect(regionOf(1, 5).name).toBe('wütend');
    expect(regionOf(3, 4).name).toBe('aufpushend');
    expect(regionOf(2, 3).name).toBe('melancholisch');
    expect(regionOf(3, 3).name).toBe('bittersüß');
    expect(regionOf(1, 1).name).toBe('traurig');
    expect(regionOf(3, 2).name).toBe('nachdenklich');
    expect(regionOf(5, 1).name).toBe('entspannt');
    expect(regionPosition(regionOf(5, 5))).toEqual({ row: 0, column: 2 });
    expect(regionPosition(regionOf(1, 1))).toEqual({ row: 2, column: 0 });
  });

  test('die Schnellwahl „fröhlich“ setzt Stimmung 4–5 und Energie 3 und wird wiedererkannt', () => {
    const cheerful = MOOD_REGIONS.find((region) => region.name === 'fröhlich')!;
    expect(regionCriteria(cheerful)).toEqual({ moodMin: 4, moodMax: 5, energyMin: 3, energyMax: 3 });
    expect(regionOfCriteria(regionCriteria(cheerful))).toBe(cheerful);
    // Geweitet ist es kein Bereich mehr.
    expect(regionOfCriteria({ ...regionCriteria(cheerful), energyMax: 4 })).toBeNull();
    // Gespeicherte Kriterien von vor der Stimmung
    expect(regionOfCriteria({ energyMin: 3, energyMax: 3 })).toBeNull();
  });

  test('describeCriteria nennt einen Bereich beim Namen, sonst Stimmung und Energie einzeln', () => {
    expect(describeCriteria(criteria({ moodMin: 4, moodMax: 5, energyMin: 3, energyMax: 3 }), categories)).toEqual([
      'fröhlich (Stimmung 4–5, Energie 3)',
    ]);
    expect(describeCriteria(criteria({ moodMin: 4, energyMin: 2, energyMax: 4 }), categories)).toEqual([
      'Stimmung ab 4',
      'Energie 2–4',
    ]);
    const { moodMin: _min, moodMax: _max, ...old } = criteria({ energyMax: 2 });
    expect(describeCriteria(old as GeneratorCriteria, categories)).toEqual(['Energie bis 2']);
  });

  test('der Namensvorschlag nimmt den Bereich, wenn keine Kategorie gewählt ist', () => {
    const relaxed = criteria({ moodMin: 4, moodMax: 5, energyMin: 1, energyMax: 2 });
    expect(suggestPlaylistName(relaxed, categories)).toBe('entspannt');
    expect(suggestPlaylistName({ ...relaxed, includeCategoryIds: [1] }, categories)).toBe('Party');
    expect(suggestPlaylistName(criteria({ moodMin: 4 }), categories, new Date('2026-11-24T12:00:00Z'))).toBe(
      'Playlist vom 24.11.2026',
    );
  });

  test('Pfeiltasten wandern durchs Feld und bleiben am Rand stehen', () => {
    expect(moveInField(3, 3, 'ArrowRight')).toEqual({ mood: 4, energy: 3 });
    expect(moveInField(3, 3, 'ArrowUp')).toEqual({ mood: 3, energy: 4 });
    expect(moveInField(3, 3, 'ArrowDown')).toEqual({ mood: 3, energy: 2 });
    expect(moveInField(1, 5, 'ArrowLeft')).toEqual({ mood: 1, energy: 5 });
    expect(moveInField(1, 5, 'ArrowUp')).toEqual({ mood: 1, energy: 5 });
    expect(moveInField(2, 2, 'End')).toEqual({ mood: 5, energy: 2 });
    expect(moveInField(2, 2, 'Home')).toEqual({ mood: 1, energy: 2 });
    expect(moveInField(2, 2, 'Enter')).toBeNull();
  });

  test('im Feld liegen nur Songs mit Stimmung und Energie', () => {
    const a = song({ mood: 4, energy: 3 });
    const b = song({ mood: 4, energy: 3 });
    const c = song({ mood: 1, energy: 5 });
    const withoutEnergy = song({ mood: 2, energy: null });
    const withoutMood = song({ mood: null, energy: 2 });
    const cells = songsByCell([a, b, c, withoutEnergy, withoutMood]);
    expect([...cells.keys()].sort()).toEqual(['1-5', '4-3']);
    expect(cells.get('4-3')).toEqual([a, b]);
  });
});

describe('Genre-Liste', () => {
  const info = (name: string, overrides: Partial<GenreInfo> = {}): GenreInfo => ({
    name,
    isMain: false,
    mainGenres: [],
    featuredIn: [],
    custom: false,
    aliases: [],
    ...overrides,
  });
  const index = new GenreIndex([
    info('Pop', { isMain: true }),
    info('Rock', { isMain: true }),
    info('Hip-Hop', { isMain: true, aliases: ['rap', 'hip-hop/rap'] }),
    info('Electronic', { isMain: true }),
    info('Alternative Rock', { mainGenres: ['Rock'], aliases: ['alternative'] }),
    info('Pop Rock', { mainGenres: ['Pop', 'Rock'] }),
    info('Punk Rock', { mainGenres: ['Rock'], aliases: ['punk'] }),
    info('Pop-Punk', { mainGenres: ['Pop', 'Rock'] }),
    info('Rock and Roll', { mainGenres: ['Rock'] }),
    info('EDM', { mainGenres: ['Electronic'], aliases: ['electronic dance music', 'dance'] }),
    info('Électro', { mainGenres: ['Electronic', 'Hip-Hop'] }),
    info('New wave pop', { custom: true, mainGenres: ['Pop'] }),
  ]);

  test('ordnet Schreibweisen den Genres der Liste zu', () => {
    expect(index.canonical('hip hop')).toBe('Hip-Hop');
    expect(index.canonical('Hip-Hop/Rap')).toBe('Hip-Hop');
    expect(index.canonical('ALTERNATIVE')).toBe('Alternative Rock');
    expect(index.canonical(' Polka ')).toBe('Polka');
    expect(index.mainGenresOf('pop rock')).toEqual(['Pop', 'Rock']);
    expect(index.mainGenresOf('Rock')).toEqual(['Rock']);
    expect(index.mainGenresOf('Polka')).toEqual([]);
    expect(index.mainGenresOfAll(['Électro', 'Pop Rock', 'Polka'])).toEqual(['Pop', 'Rock', 'Hip-Hop', 'Electronic']);
  });

  test('die Suche bevorzugt Treffer am Anfang, Hauptgenres und kurze Namen', () => {
    const names = (query: string) => index.search(query).map((genre) => genre.name);
    expect(names('rock')).toEqual(['Rock', 'Rock and Roll', 'Pop Rock', 'Punk Rock', 'Alternative Rock']);
    // Eine genau passende Schreibweise steht vorn, auch vor Namen, die mit dem Wort beginnen.
    expect(names('punk')).toEqual(['Punk Rock', 'Pop-Punk']);
    expect(names('rap')).toEqual(['Hip-Hop']);
    expect(names('dance')).toEqual(['EDM']);
    expect(names('electro')).toEqual(['Électro', 'Electronic', 'EDM']);
    expect(names('ternat')).toEqual(['Alternative Rock']);
    expect(names('  ')).toEqual([]);
  });

  test('sameGenres vergleicht ohne Reihenfolge und Schreibweise', () => {
    expect(sameGenres(['Pop', 'Hip-Hop'], ['hip hop', 'pop'])).toBe(true);
    expect(sameGenres(['Pop'], ['Pop', 'Rock'])).toBe(false);
    expect(sameGenres([], [])).toBe(true);
  });

  test('die Genres der Bibliothek stehen beim jeweiligen Hauptgenre', () => {
    const songs = [
      song({ genres: ['Pop Rock'], mainGenres: ['Pop', 'Rock'] }),
      song({ genres: ['Punk Rock', 'Hip-Hop'], mainGenres: ['Rock', 'Hip-Hop'] }),
      song({ genres: ['Mein Genre'], mainGenres: [] }),
      song({ genres: ['New wave pop'], mainGenres: ['Pop'] }),
    ];
    expect(libraryGenreGroups(songs, index)).toEqual([
      { main: 'Pop', subgenres: ['New wave pop', 'Pop Rock'] },
      { main: 'Rock', subgenres: ['Pop Rock', 'Punk Rock'] },
      { main: 'Hip-Hop', subgenres: [] },
      { main: null, subgenres: ['Mein Genre'] },
    ]);
  });

  test('neue Genres bekommen die Hauptgenres, die als Wort im Namen stehen', () => {
    expect(index.guessMainGenres('New wave pop')).toEqual(['Pop']);
    expect(index.guessMainGenres('Deutscher Rock & Pop')).toEqual(['Pop', 'Rock']);
    expect(index.guessMainGenres('Ostblock Rap')).toEqual(['Hip-Hop']);
    // Nur ganze Wörter: „Popcorn“ ist kein Pop.
    expect(index.guessMainGenres('Popcorn')).toEqual([]);
    // So stehen sie schon vor dem Speichern beim richtigen Hauptgenre.
    expect(index.mainGenresOf('Deutscher Rock')).toEqual(['Rock']);
    expect(index.mainGenresOfAll(['Ostblock Rap', 'Pop Rock'])).toEqual(['Pop', 'Rock', 'Hip-Hop']);
  });
});

describe('Genre-Auswahl als Baum', () => {
  const info = (name: string, overrides: Partial<GenreInfo> = {}): GenreInfo => ({
    name,
    isMain: false,
    mainGenres: [],
    featuredIn: [],
    custom: false,
    aliases: [],
    ...overrides,
  });
  const index = new GenreIndex([
    info('Pop', { isMain: true }),
    info('Rock', { isMain: true }),
    info('Hip-Hop', { isMain: true, aliases: ['rap'] }),
    info('Alternative Rock', { mainGenres: ['Rock'], featuredIn: ['Rock'] }),
    info('Boom Bap', { mainGenres: ['Hip-Hop'], featuredIn: ['Hip-Hop'] }),
    info('Deutschrap', { mainGenres: ['Hip-Hop'] }),
    info('Krautrock', { mainGenres: ['Rock'] }),
    info('Math Rock', { mainGenres: ['Rock'] }),
    info('New wave pop', { mainGenres: ['Pop'], custom: true }),
    info('Pop Rock', { mainGenres: ['Pop', 'Rock'], featuredIn: ['Pop'] }),
    info('Pop-Punk', { mainGenres: ['Pop', 'Rock'] }),
    info('Punk Rock', { mainGenres: ['Rock'], featuredIn: ['Rock'] }),
    info('Schrammelmusik', { custom: true }),
    info('Shoegaze', { mainGenres: ['Rock'] }),
    info('Zeuhl', { mainGenres: ['Rock'] }),
  ]);
  const options = (overrides: Partial<GenreTreeOptions> = {}): GenreTreeOptions => ({
    value: [],
    libraryGenres: [],
    expanded: new Set(),
    showAll: new Set(),
    ...overrides,
  });
  const main = (name: string | null, overrides: Partial<GenreTreeMainRow> = {}): GenreTreeMainRow => ({
    kind: 'main',
    main: name,
    expanded: false,
    selected: false,
    selectedCount: 0,
    ...overrides,
  });
  const sub = (genre: string, mainGenre: string | null, selected = false) => ({ kind: 'sub', genre, main: mainGenre, selected });

  test('zugeklappt stehen die Hauptgenres da, mit der Zahl gewählter Untergenres', () => {
    expect(genreTree(index, options({ value: ['punk rock', 'Pop', 'Alternative Rock'] }))).toEqual([
      main('Pop', { selected: true }),
      main('Rock', { selectedCount: 2 }),
      main('Hip-Hop'),
      // Eigene Genres ohne Hauptgenre haben eine eigene Gruppe.
      main(null),
    ]);
  });

  test('aufgeklappt zeigt ein Hauptgenre seine kurze Liste und „Mehr anzeigen“', () => {
    const rows = genreTree(index, options({ value: ['Zeuhl'], libraryGenres: ['Shoegaze'], expanded: new Set(['Rock']) }));
    expect(rows.slice(1, 7)).toEqual([
      main('Rock', { expanded: true, selectedCount: 1 }),
      // Bekannte Untergenres, gewählte und die der Bibliothek, alphabetisch
      sub('Alternative Rock', 'Rock'),
      sub('Punk Rock', 'Rock'),
      sub('Shoegaze', 'Rock'),
      sub('Zeuhl', 'Rock', true),
      { kind: 'more', main: 'Rock', hidden: 4 },
    ]);
    expect(rows[7]).toEqual(main('Hip-Hop'));
  });

  test('„Mehr anzeigen“ zeigt alle Untergenres', () => {
    const rows = genreTree(index, options({ expanded: new Set(['Rock']), showAll: new Set(['Rock']) }));
    expect(rows.filter((row) => row.kind === 'sub').map((row) => row.genre)).toEqual([
      'Alternative Rock',
      'Krautrock',
      'Math Rock',
      'Pop Rock',
      'Pop-Punk',
      'Punk Rock',
      'Shoegaze',
      'Zeuhl',
    ]);
    expect(rows.some((row) => row.kind === 'more')).toBe(false);
  });

  test('versteckt „Mehr anzeigen“ nur wenige Untergenres, stehen gleich alle da', () => {
    const rows = genreTree(index, options({ expanded: new Set(['Pop', 'Hip-Hop']) }));
    expect(rows).toEqual([
      main('Pop', { expanded: true }),
      sub('New wave pop', 'Pop'),
      sub('Pop Rock', 'Pop'),
      sub('Pop-Punk', 'Pop'),
      main('Rock'),
      main('Hip-Hop', { expanded: true }),
      sub('Boom Bap', 'Hip-Hop'),
      sub('Deutschrap', 'Hip-Hop'),
      main(null),
    ]);
  });

  test('abgewählte Genres bleiben sichtbar, statt aus der kurzen Liste zu verschwinden', () => {
    const rows = genreTree(index, options({ keepVisible: ['Krautrock'], expanded: new Set(['Rock']) }));
    expect(rows).toContainEqual(sub('Krautrock', 'Rock'));
    expect(rows).toContainEqual({ kind: 'more', main: 'Rock', hidden: 5 });
  });

  test('eingetippte Genres stehen beim Hauptgenre, das sie beim Speichern bekommen', () => {
    const rows = genreTree(
      index,
      options({ value: ['Deutscher Rock', 'Polka'], expanded: new Set(['Rock', null]), showAll: new Set(['Rock']) }),
    );
    expect(rows).toContainEqual(main('Rock', { expanded: true, selectedCount: 1 }));
    expect(rows).toContainEqual(sub('Deutscher Rock', 'Rock', true));
    // Ohne passendes Hauptgenre landen sie bei den eigenen Genres ohne Hauptgenre.
    expect(rows.slice(-3)).toEqual([
      main(null, { expanded: true, selectedCount: 1 }),
      sub('Polka', null, true),
      sub('Schrammelmusik', null),
    ]);
  });
});

describe('Dubletten', () => {
  const hurt = song({
    title: 'Hurt',
    artist: 'Johnny Cash',
    album: 'American IV',
    appleMusicUrl: 'https://music.apple.com/de/album/hurt/1440811595?i=1440811605',
    youtubeUrl: 'https://www.youtube.com/watch?v=8AHCfZTRGiI',
  });
  const live = song({ title: 'Hurt (Live)', artist: 'Johnny Cash', album: 'Live' });
  const find = duplicateFinder([hurt, live]);

  test('Apple-Music-Links nennen ihre Track-ID, Alben und Playlists nicht', () => {
    expect(extractAppleTrackId('https://music.apple.com/de/album/hurt/1440811595?i=1440811605')).toBe('1440811605');
    expect(extractAppleTrackId('https://music.apple.com/de/song/hurt/1440811605')).toBe('1440811605');
    expect(extractAppleTrackId('https://music.apple.com/us/song/1440811605')).toBe('1440811605');
    expect(extractAppleTrackId('https://music.apple.com/de/album/american-iv/1440811595')).toBeNull();
    expect(extractAppleTrackId('https://music.apple.com/de/playlist/x/pl.u-abc')).toBeNull();
    expect(extractAppleTrackId('https://example.org/song/x/123')).toBeNull();
  });

  test('derselbe Song von einem anderen Album oder mit Zusätzen ist eine Dublette', () => {
    expect(find({ title: 'Hurt', artist: 'Johnny Cash' })).toEqual({ song: hurt, reason: 'title' });
    expect(find({ title: 'Hurt (Remastered)', artist: 'johnny cash' })?.song).toBe(hurt);
    expect(find({ title: 'Hurt', artist: 'Johnny Cash feat. June Carter' })?.song).toBe(hurt);
  });

  test('eine Live-Fassung zählt nur, wenn die vorhandene auch eine ist', () => {
    expect(find({ title: 'Hurt - Live', artist: 'Johnny Cash' })?.song).toBe(live);
    expect(find({ title: 'Hurt (Remix)', artist: 'Johnny Cash' })).toBeNull();
    expect(find({ title: 'Hurt', artist: 'Nine Inch Nails' })).toBeNull();
  });

  test('ein schon gespeicherter Link ist immer eine Dublette', () => {
    expect(find({ title: 'Irgendwas', artist: 'Jemand', youtubeUrl: 'https://youtu.be/8AHCfZTRGiI?t=30' })).toEqual({
      song: hurt,
      reason: 'link',
    });
    expect(find({ title: '', artist: '', appleMusicUrl: 'https://music.apple.com/de/song/hurt/1440811605' })?.song).toBe(hurt);
  });

  test('der bearbeitete Song ist nicht seine eigene Dublette', () => {
    const whileEditing = duplicateFinder([hurt, live], hurt.id);
    expect(whileEditing({ title: 'Hurt', artist: 'Johnny Cash', youtubeUrl: hurt.youtubeUrl })).toBeNull();
  });
});

describe('Links im Suchfeld', () => {
  test('looksLikeLink unterscheidet Links von Suchbegriffen', () => {
    expect(looksLikeLink('https://music.apple.com/de/song/hurt/1440811605')).toBe(true);
    expect(looksLikeLink(' youtu.be/8AHCfZTRGiI ')).toBe(true);
    expect(looksLikeLink('music.youtube.com/watch?v=8AHCfZTRGiI')).toBe(true);
    expect(looksLikeLink('Hurt Johnny Cash')).toBe(false);
    expect(looksLikeLink('https://example.org/x y')).toBe(false);
  });
});

describe('Vorschläge aus ähnlichen Songs', () => {
  const MELANCHOLY = 1;
  const CALM = 2;
  const PARTY = 3;
  const categories = new Map<number, Category>([
    [MELANCHOLY, { id: MELANCHOLY, name: 'melancholisch', color: '#2a78d6', description: null, kind: 'feature', exampleSongIds: [], songCount: 0 }],
    [CALM, { id: CALM, name: 'ruhig', color: '#1baf7a', description: null, kind: 'feature', exampleSongIds: [], songCount: 0 }],
    [PARTY, { id: PARTY, name: 'Party', color: '#eb6834', description: null, kind: 'feature', exampleSongIds: [], songCount: 0 }],
  ]);
  const cash = (overrides: Partial<Song>) => song({ artist: 'Johnny Cash', ...overrides });
  const target = (overrides: Partial<SuggestionTarget> = {}): SuggestionTarget => ({
    id: null,
    artist: 'Johnny Cash',
    genres: [],
    mainGenres: [],
    bpm: null,
    ...overrides,
  });

  test('gleicher Interpret: ab zwei Songs und wenn mindestens die Hälfte die Kategorie hat', () => {
    const library = [
      cash({ categoryIds: [MELANCHOLY, CALM], energy: 2, mood: 2 }),
      cash({ categoryIds: [MELANCHOLY], energy: 2, mood: 1 }),
      cash({ categoryIds: [MELANCHOLY, PARTY], energy: 4, mood: 2 }),
      cash({ categoryIds: [] }),
      song({ artist: 'Nine Inch Nails', categoryIds: [PARTY] }),
    ];
    const result = librarySuggestions(library, target(), categories);
    expect(result.categories.map((item) => item.categoryId)).toEqual([MELANCHOLY]);
    expect(result.categories[0]!.reason).toBe('3 von 3 Songs von Johnny Cash haben „melancholisch“');
    expect(result.energy).toEqual({ value: 2, count: 2, total: 3, basis: 'Songs von Johnny Cash' });
    expect(result.mood).toEqual({ value: 2, count: 2, total: 3, basis: 'Songs von Johnny Cash' });
    expect(result.singAlong).toBeNull();

    // Schon gewählte Kategorien werden nicht noch einmal vorgeschlagen.
    expect(librarySuggestions(library, target(), categories, [MELANCHOLY]).categories).toEqual([]);
    // Ein einzelner Song reicht nicht.
    expect(librarySuggestions(library.slice(0, 1), target(), categories).categories).toEqual([]);
  });

  test('der Interpret zählt stärker als ein gemeinsames Untergenre, das mehr als ein Hauptgenre mit Tempo', () => {
    const library = [
      song({ artist: 'A', genres: ['Alternative Rock'], mainGenres: ['Rock'], categoryIds: [PARTY] }),
      song({ artist: 'B', genres: ['Alternative Rock'], mainGenres: ['Rock'], categoryIds: [PARTY] }),
      cash({ categoryIds: [CALM] }),
      cash({ categoryIds: [CALM] }),
      song({ artist: 'C', genres: ['Rock'], mainGenres: ['Rock'], bpm: 125, categoryIds: [MELANCHOLY] }),
      song({ artist: 'D', genres: ['Punk Rock'], mainGenres: ['Rock'], bpm: 118, categoryIds: [MELANCHOLY] }),
      song({ artist: 'E', genres: ['Rock'], mainGenres: ['Rock'], bpm: 160, categoryIds: [PARTY] }),
    ];
    const result = librarySuggestions(
      library,
      target({ genres: ['Alternative Rock'], mainGenres: ['Rock'], bpm: 120 }),
      categories,
    );
    expect(result.categories.map((item) => item.categoryId)).toEqual([CALM, PARTY, MELANCHOLY]);
    expect(result.categories[1]!.reason).toBe('häufig bei Alternative Rock: 2 von 2 Songs haben „Party“');
    expect(result.categories[2]!.reason).toMatch(/^häufig bei Rock mit ähnlichem Tempo/);
  });

  test('ohne passende Songs gibt es nichts, und der Song selbst zählt nie', () => {
    const self = cash({ categoryIds: [MELANCHOLY], energy: 3 });
    const other = cash({ categoryIds: [MELANCHOLY], energy: 3 });
    expect(librarySuggestions([self, other], target({ id: self.id }), categories)).toEqual({
      categories: [],
      energy: null,
      mood: null,
      singAlong: null,
    });
    expect(librarySuggestions([self, other], target({ artist: 'Niemand' }), categories).categories).toEqual([]);
  });
});

describe('Relative Zeitangaben', () => {
  test('formatRelativeTime nennt kurze Abstände in Worten, ab einer Woche das Datum', () => {
    const now = new Date('2026-11-21T12:00:00Z');
    expect(formatRelativeTime('2026-11-21T11:59:30Z', now)).toBe('gerade eben');
    expect(formatRelativeTime('2026-11-21T11:55:00Z', now)).toBe('vor 5 Minuten');
    expect(formatRelativeTime('2026-11-21T09:00:00Z', now)).toBe('vor 3 Stunden');
    expect(formatRelativeTime('2026-11-20T12:00:00Z', now)).toBe('gestern');
    expect(formatRelativeTime('2026-11-01T12:00:00Z', now)).toBe('01.11.2026');
  });
});

describe('Tonart und explizite Texte', () => {
  test('die Kriterien nennen „ohne explizite Texte“, die CSV Tonart und Explicit', () => {
    expect(describeCriteria({ ...EMPTY_CRITERIA, targetMinutes: null, excludeExplicit: true }, new Map())).toEqual([
      'ohne explizite Texte',
    ]);
    const row = songCsvRow(song({ musicalKey: 'C♯/D♭', explicit: true }), new Map());
    const key = SONG_CSV_HEADER.indexOf('Tonart');
    expect(SONG_CSV_HEADER[key + 1]).toBe('Explicit');
    expect(row.slice(key, key + 2)).toEqual(['C♯/D♭', 'ja']);
    expect(songCsvRow(song({ explicit: null }), new Map())[key + 1]).toBeNull();
  });
});

describe('Sprache', () => {
  test('suggestLanguage schlägt nur Naheliegendes vor', () => {
    expect(suggestLanguage('Atemlos durch die Nacht', ['Schlager'])).toEqual({ language: 'Deutsch', reason: 'wegen Schlager' });
    expect(suggestLanguage('Was du Liebe nennst', ['Hip-Hop', 'Deutschrap'])?.language).toBe('Deutsch');
    expect(suggestLanguage('Major Tom', ['Neue Deutsche Welle'])?.language).toBe('Deutsch');
    expect(suggestLanguage('Hurt (Instrumental)', ['Country'])).toEqual({ language: 'Instrumental', reason: '„Instrumental“ im Titel' });
    expect(suggestLanguage('Hurt', ['Country', 'Rock'])).toBeNull();
  });

  test('libraryLanguages zählt Schreibweisen zusammen, die festen Sprachen zuerst', () => {
    const songs = [
      song({ language: 'Französisch' }),
      song({ language: 'Englisch' }),
      song({ language: 'deutsch' }),
      song({ language: 'Deutsch' }),
      song({ language: null }),
    ];
    expect(libraryLanguages(songs)).toEqual([
      { language: 'deutsch', count: 2 },
      { language: 'Englisch', count: 1 },
      { language: 'Französisch', count: 1 },
    ]);
  });

  test('filterSongs filtert nach Sprache oder nach fehlender Angabe; Kriterien und CSV nennen sie', () => {
    const german = song({ language: 'Deutsch' });
    const none = song({ language: null });
    const base = { text: '', categoryIds: [], onlyUncategorized: false };
    expect(filterSongs([german, none], { ...base, language: 'deutsch' })).toEqual([german]);
    expect(filterSongs([german, none], { ...base, language: null })).toEqual([none]);
    expect(filterSongs([german, none], base)).toEqual([german, none]);
    expect(describeCriteria({ ...EMPTY_CRITERIA, targetMinutes: null, languages: ['Deutsch', 'Instrumental'] }, new Map())).toEqual([
      'Sprache: Deutsch, Instrumental',
    ]);
    expect(songCsvRow(german, new Map())[SONG_CSV_HEADER.indexOf('Sprache')]).toBe('Deutsch');
  });
});

describe('Vergleichen', () => {
  test('describePlace nennt Platz, Stufe und Vergleiche', () => {
    expect(describePlace(ranking({ songId: 1, place: 7, placeTo: 7, comparisons: 12 }))).toBe(
      'Platz 7 von 50 mit 4 Sternen (12 Vergleiche)',
    );
    // Songs mit demselben Stand teilen sich die Plätze.
    expect(describePlace(ranking({ songId: 1, place: 3, placeTo: 7, comparisons: 1 }))).toBe(
      'Platz 3–7 von 50 mit 4 Sternen (1 Vergleich)',
    );
    expect(describePlace(ranking({ songId: 1, rating: 1, levelSize: 2, place: 1, placeTo: 1, comparisons: 1 }))).toBe(
      'Platz 1 von 2 mit 1 Stern (1 Vergleich)',
    );
    expect(describePlace(ranking({ songId: 1 }))).toBe('Noch nicht verglichen');
    expect(describePlace(ranking({ songId: 1, rating: null, levelSize: null, rankedRating: null }))).toBeNull();
    expect(describePlace(undefined)).toBeNull();
  });

  test('describeStanding nennt den Platz und bei Songs ohne Sterne die Stufe, zu der sie bisher passen', () => {
    const rated = ranking({ songId: 1, rating: 4, place: 3, placeTo: 7, levelSize: 50, comparisons: 2 });
    expect(describeStanding(rated)).toBe('Platz 3–7 von 50 mit 4 Sternen (2 Vergleiche)');
    const unrated = ranking({ songId: 1, rating: null, place: null, placeTo: null, levelSize: null, rankedRating: null, comparisons: 1 });
    expect(describeStanding({ ...unrated, estimatedRating: 4 })).toBe('Ohne Sterne, bisher eher 4 ★ (1 Vergleich)');
    expect(describeStanding({ ...unrated, comparisons: 0, estimatedRating: null })).toBe('Ohne Sterne, noch nicht verglichen');
  });

  test('die Historie zeigt jeden Vergleich aus Sicht des Songs, egal auf welcher Seite er stand', () => {
    const comparison = (result: ComparisonResult) => ({ leftSongId: 1, rightSongId: 2, result });
    expect([opponentOf(comparison('left'), 1), opponentOf(comparison('left'), 2)]).toEqual([2, 1]);
    expect((['left', 'equal', 'right'] as const).map((result) => outcomeOf(comparison(result), 1))).toEqual(['won', 'drawn', 'lost']);
    expect((['left', 'equal', 'right'] as const).map((result) => outcomeOf(comparison(result), 2))).toEqual(['lost', 'drawn', 'won']);
    // Umgekehrt führt jede Wahl zu der Antwort, die danach genau so angezeigt wird.
    for (const songId of [1, 2]) {
      for (const { outcome } of OUTCOMES) {
        expect(outcomeOf(comparison(resultFor(comparison('left'), songId, outcome)), songId)).toBe(outcome);
      }
    }
  });

  test('describePair sagt, worum es bei einem Paar geht', () => {
    const hurt = { id: 1, title: 'Hurt', rating: 4 };
    const fresh = { id: 2, title: 'Neu', rating: null };
    const none = new Map<number, SongRanking>();
    expect(describePair(hurt, { id: 3, title: 'Jolene', rating: 4 }, none)).toBe('Beide mit 4 Sternen');
    expect(describePair(hurt, { id: 3, title: 'Jolene', rating: 3 }, none)).toBe('Grenzfall zwischen 3 und 4 Sternen');

    const compared = (comparisons: number, estimatedRating: number) =>
      new Map([[2, ranking({ songId: 2, rating: null, comparisons, estimatedRating })]]);
    const until = (step: number) => `„Neu“ hat noch keine Sterne – Vergleich ${step} von 5, dann schlägt die App eine Stufe vor.`;
    expect(describePair(hurt, fresh, none)).toBe(until(1));
    expect(describePair(fresh, hurt, compared(4, 3))).toBe(until(5));
    // Den Vorschlag gibt es schon: Verglichen wird er nur noch, wenn man die ohne Sterne auswählt.
    expect(describePair(fresh, hurt, compared(5, 3))).toBe('„Neu“ hat noch keine Sterne, bisher eher 3 ★');
  });

  test('describeSuggestion begründet Vorschläge in beide Richtungen und für Songs ohne Sterne', () => {
    expect(describeSuggestion({ rating: 5, againstRating: 5, won: 4, drawn: 0, lost: 1 }, 4)).toBe(
      'gewinnt 4 von 5 Vergleichen gegen Songs mit 5 Sternen',
    );
    expect(describeSuggestion({ rating: 3, againstRating: 3, won: 1, drawn: 1, lost: 3 }, 4)).toBe(
      'verliert 3 von 5 Vergleichen gegen Songs mit 3 Sternen, 1× gleich gern',
    );
    // Hat er fast alle gewonnen oder verloren, zählen die Gegner aller Stufen.
    expect(describeSuggestion({ rating: 5, againstRating: null, won: 4, drawn: 1, lost: 0 }, 4)).toBe(
      'gewinnt 4 von 5 Vergleichen, 1× gleich gern',
    );
    expect(describeSuggestion({ rating: 3, againstRating: null, won: 0, drawn: 0, lost: 6 }, 4)).toBe('verliert 6 von 6 Vergleichen');
    expect(describeSuggestion({ rating: 4, againstRating: null, won: 3, drawn: 0, lost: 2 }, null)).toBe(
      '3 von 5 Vergleichen gewonnen',
    );
  });

  test('sortSongs ordnet gleiche Sterne nach dem Platz aus dem Vergleichen', () => {
    const top = song({ rating: 4 });
    const bottom = song({ rating: 4 });
    const middle = song({ rating: 4 });
    const five = song({ rating: 5 });
    const none = song({ rating: null });
    const rankings = new Map([
      [top.id, ranking({ songId: top.id, rankedRating: 4.45, place: 1, placeTo: 1 })],
      [bottom.id, ranking({ songId: bottom.id, rankedRating: 3.55, place: 3, placeTo: 3 })],
      [middle.id, ranking({ songId: middle.id, rankedRating: 4 })],
      [five.id, ranking({ songId: five.id, rating: 5, rankedRating: 4.6 })],
    ]);
    const sort = { key: 'rating', descending: true } as const;
    expect(sortSongs([bottom, none, middle, five, top], sort, rankings)).toEqual([five, top, middle, bottom, none]);
    // Ohne Reihenfolge zählen nur die Sterne, wie bisher.
    expect(sortSongs([five, top, none], { key: 'rating', descending: false })).toEqual([top, five, none]);
    // Passt die Reihenfolge nicht mehr zu den Sternen (gerade geändert), zählen die Sterne.
    const changed = song({ rating: 3 });
    const stale = new Map([[changed.id, ranking({ songId: changed.id, rating: 4, rankedRating: 4.45 })]]);
    expect(rankedRatingOf(changed, stale)).toBe(3);
  });

  test('Tasten der Vergleichsseite', () => {
    expect(compareActionForKey('ArrowLeft')).toEqual({ type: 'answer', result: 'left' });
    expect(compareActionForKey('ArrowRight')).toEqual({ type: 'answer', result: 'right' });
    expect(compareActionForKey('ArrowDown')).toEqual({ type: 'answer', result: 'equal' });
    expect(compareActionForKey(' ')).toEqual({ type: 'skip' });
    expect(compareActionForKey('Escape')).toEqual({ type: 'end' });
    expect(compareActionForKey('Backspace')).toEqual({ type: 'undo' });
    expect(compareActionForKey('ArrowUp')).toBeNull();
    expect(compareActionForKey('a')).toBeNull();
  });

  test('eine Runde merkt sich gezeigte Paare und vergisst sie beim Zurücknehmen', () => {
    let pairs = rememberPair([], [1, 2]);
    pairs = rememberPair(pairs, [3, 4]);
    pairs = rememberPair(pairs, [2, 1]);
    expect(pairs).toEqual([[1, 2], [3, 4], [2, 1]]);
    expect(forgetPair(pairs, [1, 2])).toEqual([[1, 2], [3, 4]]);
    expect(forgetPair(pairs, [5, 6])).toEqual(pairs);
    expect(rememberPair([[1, 2], [3, 4]], [5, 6], 2)).toEqual([[3, 4], [5, 6]]);
  });

  test('levelProgress fasst den Stand je Stufe zusammen', () => {
    const rankings = [
      ranking({ songId: 1, rating: 4, comparisons: 3 }),
      ranking({ songId: 2, rating: 4, comparisons: 0 }),
      ranking({ songId: 3, rating: 5, comparisons: 2 }),
      ranking({ songId: 4, rating: null, comparisons: 1 }),
    ];
    expect(levelProgress(rankings)).toEqual([
      { rating: 5, songs: 1, compared: 1, averageComparisons: 2 },
      { rating: 4, songs: 2, compared: 1, averageComparisons: 1.5 },
    ]);
  });
});

describe('Wochen der Top 5', () => {
  test('der Montag einer Woche nach dem Kalender des Browsers', () => {
    expect(weekStartOf(new Date(2026, 10, 23, 0, 5))).toBe('2026-11-23');
    expect(weekStartOf(new Date(2026, 10, 29, 23, 55))).toBe('2026-11-23');
    expect(weekStartOf(new Date(2027, 0, 1, 12))).toBe('2026-12-28');
    // Über die Zeitumstellung Ende Oktober hinweg
    expect(weekStartOf(new Date(2026, 9, 26, 1))).toBe('2026-10-26');
    expect(addWeeks('2026-10-19', 1)).toBe('2026-10-26');
    expect(addWeeks('2026-11-23', -1)).toBe('2026-11-16');
    expect(addWeeks('2026-12-28', 1)).toBe('2027-01-04');
  });

  test('erkennt Montage und Kalenderwochen nach ISO 8601', () => {
    expect(isWeekStart('2026-11-23')).toBe(true);
    expect(isWeekStart('2026-11-24')).toBe(false);
    expect(isWeekStart('2026-02-30')).toBe(false);
    expect(isWeekStart('kw48')).toBe(false);
    expect(isoWeekOf('2026-11-23')).toEqual({ year: 2026, week: 48 });
    expect(isoWeekOf('2026-12-28')).toEqual({ year: 2026, week: 53 });
    expect(isoWeekOf('2027-01-04')).toEqual({ year: 2027, week: 1 });
    expect(isoWeekOf('2025-12-29')).toEqual({ year: 2026, week: 1 });
  });

  test('Namen und Zeiträume', () => {
    expect(weekLabel('2026-11-23')).toBe('KW 48');
    expect(weekLabel('2026-11-23', '2026-11-30')).toBe('KW 48');
    expect(weekLabel('2026-12-28', '2027-01-11')).toBe('KW 53/2026');
    expect(formatWeekRange('2026-11-23')).toBe('23.–29. November 2026');
    expect(formatWeekRange('2026-11-30')).toBe('30. November – 6. Dezember 2026');
    expect(formatWeekRange('2026-12-28')).toBe('28. Dezember 2026 – 3. Januar 2027');
    expect(formatWeekRangeShort('2026-11-23')).toBe('23.–29.11.');
    expect(formatWeekRangeShort('2026-11-30')).toBe('30.11.–6.12.');
    expect(top5Path('2026-11-23', '2026-11-23')).toBe('/top5');
    expect(top5Path('2026-11-16', '2026-11-23')).toBe('/top5/2026-11-16');
  });
});

describe('Top 5', () => {
  const week = (weekStart: string, top: number[], mentions: number[] = []): Top5Week => ({ weekStart, top, mentions });

  test('einsortieren schiebt alle dahinter nach unten, Platz 5 zu den Honorable Mentions', () => {
    const full = { top: [1, 2, 3, 4, 5], mentions: [6] };
    expect(insertSong(full, 9, 1)).toEqual({ top: [1, 9, 2, 3, 4], mentions: [5, 6] });
    expect(insertSong(full, 9, targetIndex(full, 'mention'))).toEqual({ top: [1, 2, 3, 4, 5], mentions: [6, 9] });
    // Ein schon gewählter Song wandert nur.
    expect(insertSong(full, 6, 0)).toEqual({ top: [6, 1, 2, 3, 4], mentions: [5] });
    // Hinter den nächsten freien Platz geht es nicht.
    const partial = { top: [1, 2], mentions: [] };
    expect(targetIndex(partial, 4)).toBe(2);
    expect(shownTarget(partial, 4)).toBe(2);
    expect(shownTarget(partial, 'mention')).toBe(2);
    expect(shownTarget(full, 'mention')).toBe('mention');
    expect(insertSong(partial, 9, targetIndex(partial, 4))).toEqual({ top: [1, 2, 9], mentions: [] });
  });

  test('nach dem Einsortieren geht es der Reihe nach weiter, bei vollen Top 5 mit den Honorable Mentions', () => {
    expect(nextTarget({ top: [], mentions: [] }, 0)).toBe(1);
    expect(nextTarget({ top: [1, 2], mentions: [] }, 0)).toBe(1);
    // Mit diesem Song sind alle fünf Plätze vergeben.
    expect(nextTarget({ top: [1, 2, 3, 4], mentions: [] }, 1)).toBe('mention');
    expect(nextTarget({ top: [1, 2, 3, 4, 5], mentions: [] }, 1)).toBe('mention');
    expect(nextTarget({ top: [1, 2, 3, 4, 5], mentions: [6] }, 'mention')).toBe('mention');
  });

  test('sagt vor dem Einsortieren, was mit den anderen passiert', () => {
    const titleOf = (id: number) => `Song ${id}`;
    const full = { top: [1, 2, 3, 4, 5], mentions: [6] };
    expect(describeInsert(full, 1, titleOf)).toBe(
      '„Song 2“ und alle dahinter rücken eine Stelle nach unten, „Song 5“ von Platz 5 zu den Honorable Mentions.',
    );
    expect(describeInsert(full, 4, titleOf)).toBe('„Song 5“ rutscht von Platz 5 zu den Honorable Mentions.');
    expect(describeInsert(full, 'mention', titleOf)).toBe('Kommt ans Ende der Honorable Mentions.');

    const partial = { top: [1, 2, 3], mentions: [] };
    expect(describeInsert(partial, 3, titleOf)).toBe('Platz 4 ist frei.');
    expect(describeInsert(partial, 0, titleOf)).toBe('„Song 1“ und alle dahinter rücken eine Stelle nach unten.');
    expect(describeInsert(partial, 2, titleOf)).toBe('„Song 3“ rückt eine Stelle nach unten.');
  });

  test('in die Top 5 geht immer noch ein Song, auch bei zehn Honorable Mentions – dann fällt die letzte heraus', () => {
    const titleOf = (id: number) => `Song ${id}`;
    const packed = splitRanking(Array.from({ length: 15 }, (_, index) => index + 1));
    expect([canInsert(packed, 0), canInsert(packed, 4), canInsert(packed, 'mention')]).toEqual([true, true, false]);
    expect(insertSong(packed, 99, 4)).toEqual({ top: [1, 2, 3, 4, 99], mentions: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14] });
    expect(describeInsert(packed, 4, titleOf)).toBe(
      '„Song 5“ rutscht von Platz 5 zu den Honorable Mentions. Dafür fällt „Song 15“ ganz heraus, denn mehr als zehn gehen dort nicht.',
    );
    expect(describeInsert(packed, 'mention', titleOf)).toBe(
      'Mehr als zehn Honorable Mentions gehen nicht. Wähle einen Platz in den Top 5 oder nimm erst eine heraus.',
    );
    // Mit neun ist noch Platz für eine.
    expect(canInsert(splitRanking(Array.from({ length: 14 }, (_, index) => index + 1)), 'mention')).toBe(true);
  });

  test('verschieben tauscht mit dem Nachbarn, auch über die Grenze nach Platz 5', () => {
    const lists = { top: [1, 2, 3, 4, 5], mentions: [6, 7] };
    expect(moveSong(lists, 2, -1)).toEqual({ top: [2, 1, 3, 4, 5], mentions: [6, 7] });
    expect(moveSong(lists, 5, 1)).toEqual({ top: [1, 2, 3, 4, 6], mentions: [5, 7] });
    expect(moveSong(lists, 6, -1)).toEqual({ top: [1, 2, 3, 4, 6], mentions: [5, 7] });
    expect(moveSong(lists, 1, -1)).toBe(lists);
    expect(moveSong(lists, 7, 1)).toBe(lists);
    expect(moveSong(lists, 99, 1)).toBe(lists);
  });

  test('herausnehmen lässt die erste Honorable Mention nachrücken; voll ist bei 15', () => {
    expect(removeSong({ top: [1, 2, 3, 4, 5], mentions: [6, 7] }, 2)).toEqual({ top: [1, 3, 4, 5, 6], mentions: [7] });
    expect(removeSong({ top: [1, 2], mentions: [] }, 1)).toEqual({ top: [2], mentions: [] });
    const ids = Array.from({ length: 16 }, (_, index) => index + 1);
    expect(splitRanking(ids)).toEqual({ top: [1, 2, 3, 4, 5], mentions: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15] });
    expect(hasRoom(splitRanking(ids))).toBe(false);
    expect(hasRoom(splitRanking(ids.slice(0, 14)))).toBe(true);
  });

  test('Bewegungen gegenüber der Woche davor', () => {
    const earlier = [week('2026-11-16', [1, 2, 3, 4, 5], [6]), week('2026-11-09', [7])];
    const now = { top: [2, 1, 6, 7, 8], mentions: [5, 4, 9] };
    expect(movementOf(2, now, earlier)).toEqual({ kind: 'up', places: 1 });
    expect(movementOf(1, now, earlier)).toEqual({ kind: 'down', places: 1 });
    expect(movementOf(6, now, earlier)).toEqual({ kind: 'promoted' });
    expect(movementOf(7, now, earlier)).toEqual({ kind: 'back' });
    expect(movementOf(8, now, earlier)).toEqual({ kind: 'new' });
    expect(movementOf(5, now, earlier)).toEqual({ kind: 'dropped' });
    expect(movementOf(9, now, earlier)).toEqual({ kind: 'new' });
    expect(movementOf(3, { top: [9, 8, 3], mentions: [] }, earlier)).toEqual({ kind: 'same' });
    expect(movementOf(6, { top: [], mentions: [6] }, earlier)).toEqual({ kind: 'same' });
    // Ohne frühere Woche wäre jeder Song neu – dann keine Abzeichen.
    expect(movementOf(1, now, [])).toBeNull();

    expect(describeMovement({ kind: 'up', places: 2 }, 'in KW 47')).toEqual({
      badge: '▲ 2',
      label: '2 Plätze höher als in KW 47',
      tone: 'up',
    });
    expect(describeMovement({ kind: 'down', places: 1 }, 'im November 2026').label).toBe('Einen Platz tiefer als im November 2026');
    expect(describeMovement({ kind: 'same' }, '2025').label).toBe('Wie 2025');
    expect(describeMovement({ kind: 'dropped' }, 'in KW 47').label).toBe('Abgerutscht – in KW 47 noch in den Top 5');
    expect(describeMovement({ kind: 'new' }, 'in KW 47').badge).toBe('Neu');
    expect(describeMovement({ kind: 'back' }, 'in KW 47').badge).toBe('Wieder da');
  });

  test('zählt die Wochen in den Top 5 bis zur angezeigten', () => {
    const weeks = [week('2026-11-23', [1]), week('2026-11-16', [1, 2], [3]), week('2026-11-09', [2, 1])];
    expect(weeksInTop(1, weeks, '2026-11-23')).toBe(3);
    expect(weeksInTop(1, weeks, '2026-11-16')).toBe(2);
    expect(weeksInTop(3, weeks, '2026-11-23')).toBe(0);
  });

  test('die Auswahl bietet erst die Vorschläge, dann alle nach Bewertung samt Platz', () => {
    const lastWeekMention = song({ title: 'Vorwoche HM', rating: 2 });
    const lastWeekFirst = song({ title: 'Vorwoche 1', rating: 3 });
    const chosen = song({ title: 'Schon gewählt', rating: 5 });
    const unrated = song({ title: 'Ohne Sterne' });
    const best = song({ title: 'Fünf Sterne', rating: 5 });
    const good = song({ title: 'Vier Sterne', rating: 4 });
    const better = song({ title: 'Vier Sterne, Platz 1', rating: 4 });
    const previous = week('2026-11-16', [lastWeekFirst.id, chosen.id], [lastWeekMention.id]);
    const rankings = new Map([
      [better.id, ranking({ songId: better.id, place: 1, placeTo: 1, rankedRating: 4.45 })],
      [good.id, ranking({ songId: good.id, place: 2, placeTo: 2, rankedRating: 3.55 })],
    ]);

    const entries = pickerEntries([good, unrated, lastWeekMention, best, chosen, better, lastWeekFirst], {
      chosen: { top: [chosen.id], mentions: [] },
      suggestions: suggestFrom(previous, 'KW 47'),
      rankings,
    });
    expect(entries.map((entry) => entry.song.title)).toEqual([
      'Vorwoche 1',
      'Vorwoche HM',
      'Fünf Sterne',
      'Vier Sterne, Platz 1',
      'Vier Sterne',
      'Ohne Sterne',
    ]);
    expect(entries.map((entry) => entry.hint)).toEqual(['KW 47: Platz 1', 'KW 47: Honorable Mention', null, null, null, null]);
    // Ohne Vorschläge zählt nur die Bewertung.
    const plain = pickerEntries([good, best], { chosen: { top: [], mentions: [] }, suggestions: [] });
    expect(plain.map((entry) => [entry.song.title, entry.hint])).toEqual([
      ['Fünf Sterne', null],
      ['Vier Sterne', null],
    ]);
  });
});
