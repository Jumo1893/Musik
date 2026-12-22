import { describe, expect, test } from 'vitest';
import type { Song, SongRanking } from '../types.ts';
import {
  describeProgress,
  describeRecord,
  describeWaiting,
  filterEntries,
  filterOptions,
  filterTitle,
  standingEntries,
  standingsOf,
  type StandingEntry,
  type StandingGroup,
} from './standings.ts';

let nextId = 1;

/** Ein Song mit seinem Stand; `strength` und `rating` entscheiden, wo er steht. */
function entry(artist: string, ranking: Partial<SongRanking>): StandingEntry {
  const id = nextId++;
  const comparisons = ranking.comparisons ?? (ranking.won ?? 0) + (ranking.drawn ?? 0) + (ranking.lost ?? 0);
  return {
    song: { id, title: `Titel ${id}`, artist, rating: ranking.rating ?? null } as Song,
    ranking: {
      songId: id,
      rating: null,
      won: 0,
      drawn: 0,
      lost: 0,
      strength: 0,
      place: null,
      placeTo: null,
      levelSize: null,
      rankedRating: null,
      estimatedRating: null,
      suggestion: null,
      ...ranking,
      comparisons,
    },
  };
}

const artists = (entries: readonly StandingEntry[]) => entries.map(({ song }) => song.artist);
const outline = (groups: readonly StandingGroup[]) =>
  groups.map(({ from, to, compared, waiting }) => [`${from}–${to}`, artists(compared), artists(waiting)]);

// Zwei Siege mit 4 Sternen, eine Niederlage, dazwischen ein Neuer ohne Sterne; dazu Songs, die noch nie dran waren.
const library = [
  entry('Sieger B', { rating: 4, strength: 1.26, won: 1 }),
  entry('Neuer', { rating: null, strength: 1.1, won: 2, estimatedRating: 4 }),
  entry('Wartet 4 a', { rating: 4, strength: 1 }),
  entry('Verlierer', { rating: 4, strength: 0.64, lost: 1 }),
  entry('Wartet 5', { rating: 5, strength: 2 }),
  entry('Sieger A', { rating: 4, strength: 1.26, won: 1 }),
  entry('Wartet 4 b', { rating: 4, strength: 1 }),
  entry('Drei', { rating: 3, strength: -0.2, drawn: 1, lost: 1 }),
  entry('Unbekannt', { rating: null, strength: 0 }),
];
const entries = standingEntries(
  library.map(({ song }) => song),
  library.map(({ ranking }) => ranking),
);

describe('Zwischenstand', () => {
  test('ordnet alle Songs nach Stärke, auch die ohne Sterne; gleicher Stand teilt sich die Plätze', () => {
    const { groups, unplaced } = standingsOf(entries);
    expect(outline(groups)).toEqual([
      ['1–1', [], ['Wartet 5']],
      ['2–3', ['Sieger A', 'Sieger B'], []],
      ['4–4', ['Neuer'], []],
      ['5–6', [], ['Wartet 4 a', 'Wartet 4 b']],
      ['7–7', ['Verlierer'], []],
      ['8–8', ['Drei'], []],
    ]);
    // Ohne Sterne und ohne Vergleich gibt es keinen Platz.
    expect(artists(unplaced)).toEqual(['Unbekannt']);
  });

  test('zählt die Plätze nur unter den gezeigten Songs', () => {
    expect(outline(standingsOf(filterEntries(entries, 4)).groups)).toEqual([
      ['1–2', ['Sieger A', 'Sieger B'], []],
      ['3–4', [], ['Wartet 4 a', 'Wartet 4 b']],
      ['5–5', ['Verlierer'], []],
    ]);
    const unrated = standingsOf(filterEntries(entries, 'unrated'));
    expect(outline(unrated.groups)).toEqual([['1–1', ['Neuer'], []]]);
    expect(artists(unrated.unplaced)).toEqual(['Unbekannt']);
  });

  test('wer trotz Vergleich noch genau in der Mitte steht, teilt sich die Plätze mit den Wartenden', () => {
    const even = [
      entry('Wartet', { rating: 4, strength: 1 }),
      entry('Gleich gern', { rating: 4, strength: 1, drawn: 1 }),
      entry('Auch gleich gern', { rating: 4, strength: 1, drawn: 1 }),
    ];
    expect(outline(standingsOf(even).groups)).toEqual([['1–3', ['Gleich gern', 'Auch gleich gern'], ['Wartet']]]);
    expect(standingsOf([])).toEqual({ groups: [], unplaced: [] });
  });

  test('Songs, deren Stand noch nicht geladen ist, fehlen', () => {
    const [first, second] = library as [StandingEntry, StandingEntry];
    expect(standingEntries([first.song, second.song], [first.ranking])).toEqual([first]);
  });

  test('zur Wahl stehen nur Stufen, die es gibt', () => {
    expect(filterOptions(entries)).toEqual([
      { filter: 'all', label: 'Alle', count: 9 },
      { filter: 5, label: '5 ★', count: 1 },
      { filter: 4, label: '4 ★', count: 5 },
      { filter: 3, label: '3 ★', count: 1 },
      { filter: 'unrated', label: 'Ohne Sterne', count: 2 },
    ]);
    expect([filterTitle('all'), filterTitle(4), filterTitle(1), filterTitle('unrated')]).toEqual([
      'Alle Songs',
      '4 Sterne',
      '1 Stern',
      'Ohne Sterne',
    ]);
  });

  test('Bilanz und Wartende in Worten', () => {
    expect(describeRecord({ won: 2, drawn: 1, lost: 1 })).toBe('2 gewonnen, 1 gleich gern, 1 verloren');
    expect(describeRecord({ won: 1, drawn: 0, lost: 0 })).toBe('1 gewonnen');
    expect(describeRecord({ won: 0, drawn: 0, lost: 3 })).toBe('3 verloren');
    expect(describeRecord({ won: 0, drawn: 0, lost: 0 })).toBe('noch nicht verglichen');

    expect(describeWaiting(filterEntries(entries, 5))).toBe('1 Song mit 5 Sternen, noch nicht verglichen');
    expect(describeWaiting(standingsOf(entries).groups[3]!.waiting)).toBe('2 Songs mit 4 Sternen, noch nicht verglichen');
    expect(describeWaiting(standingsOf(entries).unplaced)).toBe('1 Song ohne Sterne, noch nicht verglichen');
  });

  test('sagt, ob die Reihenfolge schon trägt', () => {
    expect(describeProgress(filterEntries(entries, 4))).toBe(
      '3 von 5 Songs verglichen, im Schnitt 0,6 Vergleiche je Song. Noch vorläufig: Brauchbar wird die Reihenfolge ab etwa 6 Vergleichen je Song.',
    );
    expect(describeProgress(filterEntries(entries, 5))).toBe('Noch nicht verglichen: 1 Song.');
    const settled = [entry('A', { rating: 4, won: 5, lost: 1 }), entry('B', { rating: 4, won: 1, lost: 6 })];
    expect(describeProgress(settled)).toBe('2 von 2 Songs verglichen, im Schnitt 6,5 Vergleiche je Song.');
  });
});
