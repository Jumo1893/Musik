import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as z from 'zod';
import {
  categoryInputSchema,
  generatorCriteriaSchema,
  lookupQuerySchema,
  nextPairQuerySchema,
  playlistInputSchema,
  songInputSchema,
  top5InputSchema,
  top5PeriodParamsSchema,
  top5WeekParamsSchema,
} from './schemas.ts';

function messagesOf(fn: () => unknown): string[] {
  try {
    fn();
  } catch (err) {
    if (err instanceof z.ZodError) return err.issues.map((issue) => issue.message);
    throw err;
  }
  assert.fail('Eingabe wurde nicht abgelehnt');
}

describe('songInputSchema', () => {
  test('ein Song braucht nur Titel und Interpret; alles andere wird NULL', () => {
    const song = songInputSchema.parse({ title: '  Hurt ', artist: ' Johnny Cash ' });
    assert.deepEqual(song, {
      title: 'Hurt',
      artist: 'Johnny Cash',
      album: null,
      durationSeconds: null,
      releaseYear: null,
      genres: [],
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
    });
  });

  test('leere Texte und ausdrückliches null werden zu NULL', () => {
    const song = songInputSchema.parse({
      title: 'Hurt',
      artist: 'Johnny Cash',
      album: '   ',
      genres: ['', '  '],
      notes: null,
      rating: null,
      youtubeUrl: ' ',
    });
    assert.equal(song.album, null);
    assert.deepEqual(song.genres, []);
    assert.equal(song.notes, null);
    assert.equal(song.rating, null);
    assert.equal(song.youtubeUrl, null);
  });

  test('doppelte Kategorien werden zusammengefasst, unbekannte Felder verworfen', () => {
    const song = songInputSchema.parse({ title: 'a', artist: 'b', categoryIds: [3, 1, 3], id: 99, foo: 'bar' });
    assert.deepEqual(song.categoryIds, [3, 1]);
    assert.equal('id' in song, false);
    assert.equal('foo' in song, false);
  });

  test('Genres werden getrimmt und jede Schreibweise nur einmal übernommen', () => {
    const song = songInputSchema.parse({
      title: 'a',
      artist: 'b',
      genres: [' Pop ', 'Dance', 'pop', 'Hip-Hop/Rap', 'DANCE'],
    });
    assert.deepEqual(song.genres, ['Pop', 'Dance', 'Hip-Hop/Rap']);
  });

  test('zu viele oder zu lange Genres werden abgelehnt', () => {
    const many = Array.from({ length: 21 }, (_, index) => `Genre ${index}`);
    assert.deepEqual(messagesOf(() => songInputSchema.parse({ title: 'a', artist: 'b', genres: many })), [
      'Bitte höchstens 20 Genres angeben.',
    ]);
    assert.equal(messagesOf(() => songInputSchema.parse({ title: 'a', artist: 'b', genres: ['x'.repeat(101)] })).length, 1);
    assert.equal(messagesOf(() => songInputSchema.parse({ title: 'a', artist: 'b', genres: 'Pop' })).length, 1);
  });

  test('fehlender Titel oder Interpret wird mit deutscher Meldung abgelehnt', () => {
    assert.deepEqual(messagesOf(() => songInputSchema.parse({ title: '  ', artist: 'x' })), [
      'Bitte einen Titel angeben.',
    ]);
    assert.deepEqual(messagesOf(() => songInputSchema.parse({ title: 'x' })), ['Bitte einen Interpreten angeben.']);
  });

  test('Zahlen außerhalb des Bereichs werden abgelehnt', () => {
    const base = { title: 'a', artist: 'b' };
    for (const invalid of [
      { rating: 6 },
      { rating: 0 },
      { energy: 2.5 },
      { singAlong: 6 },
      { singAlong: 0 },
      { mood: 6 },
      { mood: 0 },
      { mood: 3.5 },
      { durationSeconds: 0 },
      { bpm: 5 },
      { releaseYear: 99 },
      { rating: '4' },
    ]) {
      assert.equal(songInputSchema.safeParse({ ...base, ...invalid }).success, false, JSON.stringify(invalid));
    }
  });

  test('Links müssen http(s) sein und zur Plattform passen', () => {
    const base = { title: 'a', artist: 'b' };
    const valid = songInputSchema.parse({
      ...base,
      appleMusicUrl: 'https://music.apple.com/de/album/hurt/1440811595?i=1440811605',
      youtubeUrl: 'https://youtu.be/8AHCfZTRGiI',
      youtubeMusicUrl: 'https://music.youtube.com/watch?v=8AHCfZTRGiI',
      artworkUrl: 'https://example.org/cover.jpg',
    });
    assert.equal(valid.youtubeUrl, 'https://youtu.be/8AHCfZTRGiI');

    for (const invalid of [
      { youtubeUrl: 'javascript:alert(1)' },
      { artworkUrl: 'data:text/html,<script>alert(1)</script>' },
      { youtubeUrl: 'youtube.com/watch?v=8AHCfZTRGiI' },
      { youtubeUrl: 'https://example.org/watch?v=8AHCfZTRGiI' },
      { youtubeUrl: 'https://notyoutube.com/watch?v=8AHCfZTRGiI' },
      { appleMusicUrl: 'https://www.youtube.com/watch?v=8AHCfZTRGiI' },
      { youtubeMusicUrl: 'https://www.youtube.com/watch?v=8AHCfZTRGiI' },
    ]) {
      assert.equal(songInputSchema.safeParse({ ...base, ...invalid }).success, false, JSON.stringify(invalid));
    }
  });

  test('die Meldung zu einem falschen Link nennt die Plattform', () => {
    const [message] = messagesOf(() =>
      songInputSchema.parse({ title: 'a', artist: 'b', youtubeUrl: 'https://example.org/x' }),
    );
    assert.match(message!, /^YouTube: .*youtube\.com/);
  });
});

describe('categoryInputSchema', () => {
  test('setzt eine Standardfarbe und schreibt Farben klein', () => {
    assert.equal(categoryInputSchema.parse({ name: 'Sommer' }).color, '#2a78d6');
    assert.equal(categoryInputSchema.parse({ name: 'Sommer', color: '#EDA100' }).color, '#eda100');
  });

  test('lehnt ungültige Farben und leere Namen ab', () => {
    assert.equal(categoryInputSchema.safeParse({ name: 'Sommer', color: 'red' }).success, false);
    assert.equal(categoryInputSchema.safeParse({ name: 'Sommer', color: '#12345' }).success, false);
    assert.equal(categoryInputSchema.safeParse({ name: ' ' }).success, false);
  });

  test('ohne Angabe ist eine Kategorie ein Merkmal ohne Beispielsongs', () => {
    const category = categoryInputSchema.parse({ name: 'groovy' });
    assert.equal(category.kind, 'feature');
    assert.deepEqual(category.exampleSongIds, []);
    assert.equal(categoryInputSchema.parse({ name: 'Ski', kind: 'occasion' }).kind, 'occasion');
  });

  test('lehnt unbekannte Arten und mehr als drei Beispielsongs ab', () => {
    assert.deepEqual(messagesOf(() => categoryInputSchema.parse({ name: 'x', kind: 'Laune' })), [
      'Bitte als Art Merkmal, Anlass oder Stimmung angeben.',
    ]);
    assert.deepEqual(messagesOf(() => categoryInputSchema.parse({ name: 'x', exampleSongIds: [1, 2, 3, 4] })), [
      'Bitte höchstens 3 Beispielsongs wählen.',
    ]);
  });
});

describe('generatorCriteriaSchema', () => {
  test('ein leeres Objekt ergibt „alles, gemischt“', () => {
    assert.deepEqual(generatorCriteriaSchema.parse({}), {
      includeCategoryIds: [],
      matchMode: 'any',
      excludeCategoryIds: [],
      excludeSongIds: [],
      genres: [],
      minRating: null,
      energyMin: null,
      energyMax: null,
      moodMin: null,
      moodMax: null,
      singAlongMin: null,
      singAlongMax: null,
      yearFrom: null,
      yearTo: null,
      excludeExplicit: false,
      languages: [],
      targetMinutes: null,
      maxSongs: null,
      maxPerArtist: null,
      order: 'shuffle',
      seed: null,
    });
  });

  test('lehnt unbekannte Reihenfolgen ab', () => {
    assert.equal(generatorCriteriaSchema.safeParse({ order: 'rückwärts' }).success, false);
  });
});

describe('playlistInputSchema', () => {
  test('behält die Reihenfolge der Songs und entfernt Dopplungen', () => {
    const playlist = playlistInputSchema.parse({ name: ' Abendrunde ', songIds: [5, 2, 5, 9] });
    assert.deepEqual(playlist, { name: 'Abendrunde', description: null, songIds: [5, 2, 9], criteria: null });
  });

  test('übernimmt Kriterien samt Standardwerten', () => {
    const playlist = playlistInputSchema.parse({ name: 'x', criteria: { includeCategoryIds: [1], targetMinutes: 45 } });
    assert.equal(playlist.criteria?.targetMinutes, 45);
    assert.equal(playlist.criteria?.order, 'shuffle');
  });
});

describe('top5InputSchema', () => {
  test('behält die Reihenfolge, entfernt Dopplungen und ergänzt fehlende Listen', () => {
    assert.deepEqual(top5InputSchema.parse({ top: [4, 2, 4, 9] }), { top: [4, 2, 9], mentions: [] });
    assert.deepEqual(top5InputSchema.parse({}), { top: [], mentions: [] });
  });

  test('höchstens fünf Plätze und zehn Honorable Mentions, kein Song an beiden Stellen', () => {
    assert.deepEqual(messagesOf(() => top5InputSchema.parse({ top: [1, 2, 3, 4, 5, 6] })), [
      'Bitte höchstens 5 Songs in die Top 5 nehmen.',
    ]);
    assert.deepEqual(
      messagesOf(() => top5InputSchema.parse({ top: [1], mentions: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] })),
      ['Bitte höchstens 10 Honorable Mentions wählen.'],
    );
    assert.deepEqual(messagesOf(() => top5InputSchema.parse({ top: [1, 2], mentions: [3, 2] })), [
      'Ein Song steht entweder in den Top 5 oder bei den Honorable Mentions, nicht an beiden Stellen.',
    ]);
  });

  test('die Woche ist das Datum ihres Montags', () => {
    assert.deepEqual(top5WeekParamsSchema.parse({ week: '2026-11-23' }), { week: '2026-11-23' });
    assert.deepEqual(messagesOf(() => top5WeekParamsSchema.parse({ week: '2026-11-24' })), [
      'Eine Woche beginnt am Montag – bitte das Datum ihres Montags angeben.',
    ]);
    for (const week of ['kw48', '2026-02-30', '23.11.2026']) {
      assert.deepEqual(messagesOf(() => top5WeekParamsSchema.parse({ week })), [
        'Bitte die Woche als Datum ihres Montags angeben, etwa 2026-11-23.',
      ]);
    }
  });
});

describe('top5PeriodParamsSchema', () => {
  test('Monat, Quartal und Jahr heißen nach ihrem ersten Tag', () => {
    assert.deepEqual(top5PeriodParamsSchema.parse({ kind: 'quarter', start: '2026-10-01' }), {
      kind: 'quarter',
      start: '2026-10-01',
    });
    for (const [kind, start] of [
      ['month', '2026-11-02'],
      ['quarter', '2026-11-01'],
      ['year', '2026-10-01'],
    ]) {
      assert.deepEqual(messagesOf(() => top5PeriodParamsSchema.parse({ kind, start })), [
        'An diesem Tag beginnt kein solcher Zeitraum – bitte den ersten Tag angeben, etwa 2026-10-01.',
      ]);
    }
    assert.equal(
      messagesOf(() => top5PeriodParamsSchema.parse({ kind: 'month', start: 'november' }))[0],
      'Bitte den Zeitraum als Datum seines ersten Tages angeben, etwa 2026-10-01.',
    );
    assert.deepEqual(messagesOf(() => top5PeriodParamsSchema.parse({ kind: 'week', start: '2026-11-23' })), [
      'Bitte als Zeitraum month, quarter oder year angeben.',
    ]);
  });
});

describe('nextPairQuerySchema', () => {
  test('ohne Angaben: keine gezeigten Paare, alle Stufen', () => {
    assert.deepEqual(nextPairQuerySchema.parse({}), { recent: [], skipped: [], levels: [] });
    assert.deepEqual(nextPairQuerySchema.parse({ recent: '', skipped: '', levels: '' }), { recent: [], skipped: [], levels: [] });
  });

  test('liest Paare und Stufen; „unrated“ steht für Songs ohne Sterne', () => {
    const query = nextPairQuerySchema.parse({ recent: '12-34,56-78', levels: '5,4,unrated' });
    assert.deepEqual(query, { recent: [[12, 34], [56, 78]], skipped: [], levels: [5, 4, null] });
  });

  test('lehnt unbekannte Stufen ab', () => {
    for (const levels of ['6', '0', '5,', 'alle', '5;4', '4.5']) {
      assert.equal(nextPairQuerySchema.safeParse({ levels }).success, false, levels);
    }
  });
});

describe('lookupQuerySchema', () => {
  test('verlangt einen Suchbegriff mit mindestens zwei Zeichen', () => {
    assert.equal(lookupQuerySchema.parse({ term: '  hurt ' }).term, 'hurt');
    assert.equal(lookupQuerySchema.safeParse({ term: 'a' }).success, false);
    assert.equal(lookupQuerySchema.safeParse({}).success, false);
    assert.equal(lookupQuerySchema.safeParse({ term: ['a', 'b'] }).success, false);
  });
});
