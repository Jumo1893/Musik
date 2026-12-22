import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createRng } from './generator.ts';
import {
  askedPairs,
  choosePair,
  comparisonWeight,
  fitStrengths,
  pairKey,
  rankSongs,
  RANK_SPREAD,
  SUGGEST_AFTER,
  type ComparisonRecord,
  type PairOptions,
  type RankingSong,
} from './ranking.ts';

const NOW = new Date('2026-11-23T12:00:00Z');
const DAY_MS = 86_400_000;

function daysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * DAY_MS);
}

/** Man hört `winner` lieber als `loser`. */
function beat(winner: number, loser: number, ago = 0): ComparisonRecord {
  return { leftSongId: winner, rightSongId: loser, result: 'left', createdAt: daysAgo(ago) };
}

function tie(a: number, b: number, ago = 0): ComparisonRecord {
  return { leftSongId: a, rightSongId: b, result: 'equal', createdAt: daysAgo(ago) };
}

/** Songs mit IDs ab `firstId` und denselben Sternen */
function level(rating: number | null, firstId: number, count: number): RankingSong[] {
  return Array.from({ length: count }, (_, index) => ({ id: firstId + index, rating }));
}

describe('Gewicht der Vergleiche', () => {
  test('ein Vergleich von heute zählt voll, nach einem halben Jahr halb, nach einem Jahr ein Viertel', () => {
    assert.equal(comparisonWeight(NOW, NOW), 1);
    assert.ok(Math.abs(comparisonWeight(daysAgo(182.5), NOW) - 0.5) < 1e-9);
    assert.ok(Math.abs(comparisonWeight(daysAgo(365), NOW) - 0.25) < 1e-9);
    // Uhren können leicht abweichen: Vergleiche „aus der Zukunft“ zählen wie heutige.
    assert.equal(comparisonWeight(new Date(NOW.getTime() + 60_000), NOW), 1);
  });
});

describe('Reihenfolge', () => {
  test('ohne Vergleiche gilt der Ausgangswert der Sterne, und kein Song hat einen Platz', () => {
    const songs = [...level(4, 1, 3), ...level(2, 10, 1), { id: 20, rating: null }];
    const strengths = fitStrengths(songs, [], NOW);
    assert.equal(strengths.get(1), 1);
    assert.equal(strengths.get(10), -1);
    assert.equal(strengths.get(20), 0);

    const rankings = rankSongs(songs, [], NOW);
    for (const song of songs) {
      const ranking = rankings.get(song.id)!;
      assert.equal(ranking.place, null);
      assert.equal(ranking.comparisons, 0);
      // Ohne Vergleiche rechnet der Generator genau mit den Sternen.
      assert.equal(ranking.rankedRating, song.rating);
      assert.equal(ranking.suggestion, null);
    }
    assert.equal(rankings.get(1)!.levelSize, 3);
    assert.equal(rankings.get(20)!.levelSize, null);
  });

  test('aus den Antworten entstehen Plätze innerhalb der Stufe', () => {
    const songs = level(4, 1, 3);
    const rankings = rankSongs(songs, [beat(1, 2), beat(2, 3), beat(1, 3)], NOW);
    assert.deepEqual(
      [1, 2, 3].map((id) => rankings.get(id)!.place),
      [1, 2, 3],
    );
    assert.deepEqual(
      [1, 2, 3].map((id) => rankings.get(id)!.comparisons),
      [2, 2, 2],
    );
    assert.equal(rankings.get(1)!.levelSize, 3);
  });

  test('der stärkste Song mit 4 Sternen zählt fast wie 4,5, der schwächste wie 3,5', () => {
    const songs = level(4, 1, 5);
    const rankings = rankSongs(songs, [beat(1, 2), beat(2, 3), beat(3, 4), beat(4, 5), beat(1, 3), beat(3, 5)], NOW);
    assert.ok(Math.abs(rankings.get(1)!.rankedRating! - (4 + RANK_SPREAD)) < 1e-9);
    assert.ok(Math.abs(rankings.get(5)!.rankedRating! - (4 - RANK_SPREAD)) < 1e-9);
    assert.ok(Math.abs(rankings.get(3)!.rankedRating! - 4) < 1e-9);
    // Die Stufen bleiben getrennt: Auch der stärkste 4-Sterne-Song liegt unter 4,5.
    assert.ok(rankings.get(1)!.rankedRating! < 4.5);
  });

  test('„gleich gern“ zählt für beide als halber Sieg', () => {
    const songs = level(3, 1, 2);
    const rankings = rankSongs(songs, [tie(1, 2), tie(2, 1)], NOW);
    assert.ok(Math.abs(rankings.get(1)!.strength - rankings.get(2)!.strength) < 1e-9);
    assert.equal(rankings.get(1)!.place, 1);
    assert.equal(rankings.get(2)!.place, 1);
  });

  test('Songs mit demselben Stand teilen sich die Plätze, auch wenn ihre Vergleiche verschieden alt sind', () => {
    const songs = level(4, 1, 7);
    // Drei Siege: eben, vor ein paar Minuten und gestern. Song 7 war noch nie dran.
    const rankings = rankSongs(songs, [beat(1, 4), beat(2, 5, 0.005), beat(3, 6, 1)], NOW);
    const places = (ids: number[]) => ids.map((id) => [rankings.get(id)!.place, rankings.get(id)!.placeTo]);
    assert.deepEqual(places([1, 2, 3]), [[1, 3], [1, 3], [1, 3]]);
    assert.deepEqual(places([4, 5, 6]), [[5, 7], [5, 7], [5, 7]]);
    assert.deepEqual(places([7]), [[null, null]]);
    // Gleichauf heißt überall gleichauf: beim Ordnen und beim Wert für den Generator.
    for (const id of [2, 3]) {
      assert.equal(rankings.get(id)!.strength, rankings.get(1)!.strength);
      assert.equal(rankings.get(id)!.rankedRating, rankings.get(1)!.rankedRating);
    }
  });

  test('ein Vergleich mehr trennt Songs, die gleichauf lagen', () => {
    const songs = level(4, 1, 6);
    const tied = [beat(1, 4), beat(2, 5), beat(3, 6)];
    const rankings = rankSongs(songs, [...tied, beat(1, 2)], NOW);
    const place = (id: number) => [rankings.get(id)!.place, rankings.get(id)!.placeTo];
    assert.deepEqual(place(1), [1, 1]);
    assert.deepEqual(place(3), [2, 2]);
    assert.deepEqual(place(2), [3, 3]);
  });

  test('die Bilanz zählt, wie oft man einen Song lieber, gleich gern und weniger gern hört', () => {
    const songs = [...level(4, 1, 3), ...level(5, 10, 1)];
    const rankings = rankSongs(songs, [beat(1, 2), beat(1, 10, 300), tie(3, 1), beat(3, 1)], NOW);
    const tally = (id: number) => {
      const { comparisons, won, drawn, lost } = rankings.get(id)!;
      return { comparisons, won, drawn, lost };
    };
    assert.deepEqual(tally(1), { comparisons: 4, won: 2, drawn: 1, lost: 1 });
    assert.deepEqual(tally(3), { comparisons: 2, won: 1, drawn: 1, lost: 0 });
    assert.deepEqual(tally(10), { comparisons: 1, won: 0, drawn: 0, lost: 1 });
    assert.deepEqual(rankSongs(songs, [], NOW).get(1)!.won, 0);
  });

  test('nie verglichene Songs liegen in der Mitte ihrer Stufe', () => {
    const songs = level(4, 1, 5);
    const rankings = rankSongs(songs, [beat(1, 2)], NOW);
    assert.equal(rankings.get(1)!.place, 1);
    // Der Verlierer liegt hinter den drei Songs, über die noch nichts bekannt ist.
    assert.equal(rankings.get(2)!.place, 5);
    assert.equal(rankings.get(3)!.place, null);
    const middle = rankings.get(3)!.rankedRating!;
    assert.ok(rankings.get(1)!.rankedRating! > middle && middle > rankings.get(2)!.rankedRating!);
    assert.ok(Math.abs(middle - 4) < 1e-9);
  });

  test('jüngere Vergleiche zählen mehr als alte', () => {
    const songs = level(4, 1, 2);
    // Vor einem Jahr zweimal 1 lieber, heute einmal 2 lieber: Heute gilt 2.
    const rankings = rankSongs(songs, [beat(1, 2, 365), beat(1, 2, 360), beat(2, 1)], NOW);
    assert.equal(rankings.get(2)!.place, 1);
    assert.equal(rankings.get(1)!.place, 2);
  });

  test('ein Sieg gegen einen Song mit mehr Sternen zählt mehr als einer in der eigenen Stufe', () => {
    const songs = [...level(4, 1, 3), ...level(5, 10, 1)];
    const rankings = rankSongs(songs, [beat(1, 10), beat(2, 3)], NOW);
    assert.equal(rankings.get(1)!.place, 1);
    assert.equal(rankings.get(2)!.place, 2);
  });

  test('das Ergebnis hängt nicht von der Reihenfolge der Songs und Vergleiche ab', () => {
    const songs = level(4, 1, 4);
    const comparisons = [beat(1, 2), beat(2, 3, 10), tie(3, 4, 40), beat(4, 1, 100), beat(1, 3)];
    const a = rankSongs(songs, comparisons, NOW);
    const b = rankSongs([...songs].reverse(), [...comparisons].reverse(), NOW);
    for (const song of songs) {
      assert.ok(Math.abs(a.get(song.id)!.strength - b.get(song.id)!.strength) < 1e-6);
      assert.equal(a.get(song.id)!.place, b.get(song.id)!.place);
    }
  });

  test('Vergleiche mit gelöschten Songs und mit sich selbst werden ignoriert', () => {
    const songs = level(4, 1, 2);
    const rankings = rankSongs(songs, [beat(1, 99), beat(1, 1)], NOW);
    assert.equal(rankings.get(1)!.comparisons, 0);
    assert.equal(rankings.get(1)!.strength, 1);
  });

  test('bleibt auch bei eindeutigen Bilanzen endlich', () => {
    const songs = level(4, 1, 2);
    const comparisons = Array.from({ length: 50 }, () => beat(1, 2));
    const rankings = rankSongs(songs, comparisons, NOW);
    const strength = rankings.get(1)!.strength;
    assert.ok(Number.isFinite(strength) && strength > 1 && strength < 10);
  });
});

describe('Vorschläge für andere Sterne', () => {
  // Stufen 3, 4 und 5 mit je sechs Songs; Song 10 ist ein 4-Sterne-Song.
  const songs = [...level(3, 1, 6), ...level(4, 10, 6), ...level(5, 20, 6)];

  test('gewinnt ein Song die meisten von fünf Vergleichen gegen die nächsthöhere Stufe, schlägt die App sie vor', () => {
    const comparisons = [beat(10, 20), beat(10, 21), beat(22, 10), beat(10, 23), beat(10, 24)];
    const suggestion = rankSongs(songs, comparisons, NOW).get(10)!.suggestion;
    assert.deepEqual(suggestion, { rating: 5, againstRating: 5, won: 4, drawn: 0, lost: 1 });
  });

  test('vor dem fünften Vergleich gibt es keinen Vorschlag', () => {
    const comparisons = [beat(10, 20), beat(10, 21), beat(10, 22), beat(10, 23)];
    assert.equal(comparisons.length, SUGGEST_AFTER - 1);
    assert.equal(rankSongs(songs, comparisons, NOW).get(10)!.suggestion, null);
  });

  test('verliert ein Song die meisten Vergleiche gegen die nächstniedrigere Stufe, schlägt die App sie vor', () => {
    const comparisons = [beat(1, 10), beat(2, 10), beat(10, 3), beat(4, 10), tie(5, 10)];
    const suggestion = rankSongs(songs, comparisons, NOW).get(10)!.suggestion;
    assert.deepEqual(suggestion, { rating: 3, againstRating: 3, won: 1, drawn: 1, lost: 3 });
  });

  test('ein ausgeglichenes Ergebnis ist kein Grund für andere Sterne', () => {
    const comparisons = [beat(10, 20), beat(10, 21), tie(10, 22), beat(23, 10), beat(24, 10)];
    assert.equal(rankSongs(songs, comparisons, NOW).get(10)!.suggestion, null);
  });

  const suggestionOf = (id: number, comparisons: ComparisonRecord[], library: RankingSong[] = songs) =>
    rankSongs(library, comparisons, NOW).get(id)!.suggestion;

  test('gewinnt ein Song in seiner Stufe alle Vergleiche, schlägt die App einen Stern mehr vor, verliert er alle, einen weniger', () => {
    const others = [11, 12, 13, 14, 15];
    const wins = others.map((other) => beat(10, other));
    const losses = others.map((other) => beat(other, 10));
    assert.deepEqual(suggestionOf(10, wins), { rating: 5, againstRating: null, won: 5, drawn: 0, lost: 0 });
    assert.deepEqual(suggestionOf(10, losses), { rating: 3, againstRating: null, won: 0, drawn: 0, lost: 5 });
    // Die Gegner haben je einen Vergleich, und vor dem fünften gibt es keinen Vorschlag.
    for (const other of others) assert.equal(suggestionOf(other, wins), null);
    assert.equal(suggestionOf(10, wins.slice(1)), null);
    assert.equal(suggestionOf(10, losses.slice(1)), null);
  });

  test('fast alle genügen: bei fünf Vergleichen darf einer „gleich gern“ sein, bei zehn einer verloren', () => {
    const wins = (count: number, ago = 0) => Array.from({ length: count }, (_, index) => beat(10, 11 + (index % 5), ago));
    // Auch wenn das „gleich gern“ neuer ist als die Siege und deshalb etwas mehr zählt
    assert.deepEqual(suggestionOf(10, [...wins(4, 30), tie(10, 15)]), { rating: 5, againstRating: null, won: 4, drawn: 1, lost: 0 });
    assert.equal(suggestionOf(10, [...wins(9), beat(15, 10)])?.rating, 5);
    assert.equal(suggestionOf(10, [...wins(3), tie(10, 14), tie(10, 15)]), null);
    assert.equal(suggestionOf(10, [...wins(5), beat(15, 10)]), null);
  });

  test('Siege gegen Songs mit weniger Sternen sind normal und zählen nicht als Grund, gegen solche ohne Sterne schon', () => {
    const withNew = [...songs, ...level(null, 50, 2)];
    const againstLower = [1, 2, 3, 4, 5].map((other) => beat(10, other));
    assert.equal(suggestionOf(10, againstLower), null);
    const withinLevel = [11, 12, 13].map((other) => beat(10, other));
    assert.equal(suggestionOf(10, [...againstLower, ...withinLevel]), null);
    assert.equal(suggestionOf(10, [...withinLevel, beat(10, 50), beat(10, 51)], withNew)?.rating, 5);
    // Eine Niederlage gegen einen Song mit weniger Sternen spricht aber gegen einen Aufstieg.
    assert.equal(suggestionOf(10, [...[11, 12, 13, 14, 15].map((other) => beat(10, other)), beat(1, 10)]), null);
  });

  test('gibt es genug direkte Vergleiche mit der Nachbarstufe, entscheiden sie allein', () => {
    const withinLevel = Array.from({ length: 30 }, (_, index) => beat(10, 11 + (index % 5)));
    const direct = [beat(10, 20), beat(10, 21), beat(22, 10), beat(23, 10), beat(24, 10)];
    assert.equal(suggestionOf(10, [...withinLevel, ...direct.slice(0, 4)])?.rating, 5);
    assert.equal(suggestionOf(10, [...withinLevel, ...direct]), null);
  });

  test('ein übernommener Vorschlag wird nicht gleich wieder umgekehrt', () => {
    // Song 10 hat alle in der alten Stufe geschlagen, jetzt hat er 5 Sterne und verliert dort alles.
    const promoted = songs.map((song) => (song.id === 10 ? { id: 10, rating: 5 } : song));
    const wins = [11, 12, 13, 14, 15].map((other) => beat(10, other));
    assert.equal(suggestionOf(10, wins, promoted), null);
    assert.equal(suggestionOf(10, [...wins, ...[20, 21, 22, 23, 24].map((other) => beat(other, 10))], promoted), null);
  });

  test('mehr als 5 Sterne und weniger als einen gibt es nicht', () => {
    const edge = [...level(5, 1, 6), ...level(1, 10, 6)];
    assert.equal(suggestionOf(1, [2, 3, 4, 5, 6].map((other) => beat(1, other)), edge), null);
    assert.equal(suggestionOf(10, [11, 12, 13, 14, 15].map((other) => beat(other, 10)), edge), null);
  });

  test('ein Song ohne Sterne bekommt nach fünf Vergleichen eine Stufe vorgeschlagen', () => {
    const withNew = [...songs, { id: 50, rating: null }];
    const comparisons = [beat(50, 1), beat(50, 10), beat(20, 50), beat(50, 11), beat(21, 50)];
    const before = rankSongs(withNew, comparisons.slice(0, 4), NOW).get(50)!;
    assert.equal(before.suggestion, null);
    assert.equal(before.place, null);
    assert.equal(before.rankedRating, null);

    const after = rankSongs(withNew, comparisons, NOW).get(50)!;
    assert.deepEqual(after.suggestion, { rating: 4, againstRating: null, won: 3, drawn: 0, lost: 2 });
  });

  test('zu welcher Stufe ein Song ohne Sterne passt, steht schon ab dem ersten Vergleich fest', () => {
    const withNew = [...songs, { id: 50, rating: null }];
    const estimate = (comparisons: ComparisonRecord[], id = 50) => rankSongs(withNew, comparisons, NOW).get(id)!.estimatedRating;
    assert.equal(estimate([]), null);
    assert.equal(estimate([tie(50, 1)]), 3);
    assert.equal(estimate([beat(50, 10)]), 4);
    assert.equal(estimate([beat(1, 50)]), 2);
    // Mit fünf Vergleichen wird daraus der Vorschlag, mit derselben Stufe.
    const five = [beat(50, 1), beat(50, 10), beat(20, 50), beat(50, 11), beat(21, 50)];
    assert.equal(estimate(five), rankSongs(withNew, five, NOW).get(50)!.suggestion!.rating);
    // Songs mit Sternen haben ihre Stufe schon.
    assert.equal(estimate([beat(50, 10)], 10), null);
  });

  test('ein Song ohne Sterne, der alles gewinnt, landet bei 5 Sternen', () => {
    const withNew = [...songs, { id: 50, rating: null }];
    const comparisons = [beat(50, 1), beat(50, 10), beat(50, 20), beat(50, 21), beat(50, 22), beat(50, 23)];
    assert.equal(rankSongs(withNew, comparisons, NOW).get(50)!.suggestion?.rating, 5);
  });
});

describe('Paare wählen', () => {
  function pairOf(songs: RankingSong[], comparisons: ComparisonRecord[], options: Partial<PairOptions> = {}) {
    return choosePair(songs, rankSongs(songs, comparisons, NOW), {
      levels: [],
      recent: [],
      skipped: [],
      asked: askedPairs(comparisons, NOW),
      rng: createRng(7),
      ...options,
    });
  }

  function key(pair: { leftSongId: number; rightSongId: number } | null): string | null {
    return pair ? pairKey(pair.leftSongId, pair.rightSongId) : null;
  }

  test('zwei Songs mit gleich vielen Sternen', () => {
    const pair = pairOf([...level(4, 1, 2), ...level(3, 10, 1)], []);
    assert.equal(key(pair), '1-2');
    assert.equal(pair!.kind, 'level');
  });

  test('ohne zwei Songs gleicher Stufe gibt es nichts zu vergleichen', () => {
    assert.equal(pairOf([], []), null);
    assert.equal(pairOf(level(4, 1, 1), []), null);
    assert.equal(pairOf([...level(3, 1, 1), ...level(4, 2, 1), ...level(5, 3, 1)], []), null);
    // Songs ohne Sterne allein lassen sich keiner Stufe zuordnen.
    assert.equal(pairOf(level(null, 1, 3), []), null);
  });

  test('Songs mit wenigen Vergleichen kommen zuerst', () => {
    const songs = level(4, 1, 4);
    const comparisons = [beat(1, 2), beat(2, 1), beat(1, 2), tie(1, 2)];
    for (const seed of [1, 2, 3, 4, 5]) {
      assert.equal(key(pairOf(songs, comparisons, { rng: createRng(seed) })), '3-4', `Seed ${seed}`);
    }
  });

  test('der Gegner hat einen ähnlichen Stand', () => {
    // Song 4 ist noch nie verglichen und steht damit in der Mitte der Stufe – wie Song 3,
    // der gegen 1 verloren und gegen 2 gewonnen hat. 1 und 2 haben weniger Vergleiche, liegen aber weit weg.
    const songs = level(4, 1, 4);
    const comparisons = [beat(1, 3), beat(1, 3), beat(3, 2), beat(3, 2)];
    for (const seed of [1, 2, 3, 4, 5]) {
      assert.equal(key(pairOf(songs, comparisons, { rng: createRng(seed) })), '3-4', `Seed ${seed}`);
    }
  });

  test('dasselbe Paar kommt nicht zweimal hintereinander, möglichst auch kein Song', () => {
    const songs = level(4, 1, 4);
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const pair = pairOf(songs, [], { recent: [[1, 2]], rng: createRng(seed) });
      assert.equal(key(pair), '3-4', `Seed ${seed}`);
    }
    // Mit nur drei Songs geht es nicht ohne Wiederholung eines Songs, aber das Paar wechselt.
    const three = level(4, 1, 3);
    for (const seed of [1, 2, 3]) {
      const pair = pairOf(three, [], { recent: [[1, 2]], rng: createRng(seed) });
      assert.notEqual(key(pair), '1-2', `Seed ${seed}`);
    }
    // Bei zwei Songs bleibt nur dasselbe Paar.
    assert.equal(key(pairOf(level(4, 1, 2), [], { recent: [[1, 2]] })), '1-2');
  });

  test('schon verglichene Paare kommen erst wieder, wenn es keine neuen mehr gibt', () => {
    // 1 und 4 lagen im letzten Paar; trotzdem kommt lieber 2–4 als ein Paar, das man schon beantwortet hat.
    const songs = level(5, 1, 4);
    const comparisons = [beat(1, 2, 3), beat(3, 4, 3), beat(1, 3, 2), beat(2, 3, 2), beat(1, 4, 1)];
    for (const seed of [1, 2, 3, 4, 5]) {
      const pair = pairOf(songs, comparisons, { recent: [[1, 4]], rng: createRng(seed) });
      assert.equal(key(pair), '2-4', `Seed ${seed}`);
      assert.equal(pair!.repeated, false);
    }

    // Sind alle sechs verglichen, kommt eines noch einmal, und zwar nicht das letzte.
    const all = [...comparisons, beat(4, 2)];
    for (const seed of [1, 2, 3, 4, 5]) {
      const pair = pairOf(songs, all, { recent: [[2, 4]], rng: createRng(seed) });
      assert.notEqual(key(pair), '2-4', `Seed ${seed}`);
      assert.equal(pair!.repeated, true);
    }
  });

  test('wiederholt wird zuerst, was am seltensten verglichen wurde', () => {
    // Nur 1–2 und 3–4 waren erst einmal dran, alle anderen zweimal.
    const songs = level(5, 1, 4);
    const twice = [[1, 3], [1, 4], [2, 3], [2, 4]].flatMap(([a, b]) => [beat(a!, b!), beat(b!, a!)]);
    for (const seed of [1, 2, 3, 4, 5]) {
      const pair = pairOf(songs, [...twice, beat(1, 2), beat(3, 4)], { rng: createRng(seed) });
      assert.ok(['1-2', '3-4'].includes(key(pair)!), `Seed ${seed}: ${key(pair)}`);
    }
  });

  test('nach einem halben Jahr gilt ein Paar wieder als neu', () => {
    const songs = level(5, 1, 2);
    assert.equal(pairOf(songs, [beat(1, 2, 150)])!.repeated, true);
    assert.equal(pairOf(songs, [beat(1, 2, 190)])!.repeated, false);
    // Zwei Antworten halten länger vor als eine.
    assert.equal(pairOf(songs, [beat(1, 2, 190), beat(1, 2, 190)])!.repeated, true);
  });

  test('übersprungene Paare kommen in dieser Runde nicht wieder', () => {
    const songs = level(4, 1, 3);
    for (const seed of [1, 2, 3, 4]) {
      const pair = pairOf(songs, [], { skipped: [[1, 2]], recent: [[1, 2], [1, 3]], rng: createRng(seed) });
      assert.equal(key(pair), '2-3', `Seed ${seed}`);
    }
  });

  test('Songs ohne Sterne kommen zuerst dran und suchen ihre Stufe', () => {
    const songs = [...level(2, 1, 3), ...level(3, 10, 3), ...level(4, 20, 3), ...level(5, 30, 3), { id: 50, rating: null }];
    const first = pairOf(songs, []);
    assert.equal(first?.kind, 'unrated');
    assert.ok([first!.leftSongId, first!.rightSongId].includes(50));
    // Ohne Vergleich steht er bei 3 Sternen und tritt gegen einen 3-Sterne-Song an …
    const opponentOf = (pair: typeof first) => (pair!.leftSongId === 50 ? pair!.rightSongId : pair!.leftSongId);
    assert.ok(opponentOf(first) >= 10 && opponentOf(first) < 13);
    // … nach zwei Siegen gegen einen mit mehr Sternen.
    const second = pairOf(songs, [beat(50, 10), beat(50, 20)], { recent: [[50, 20]] });
    assert.equal(second?.kind, 'unrated');
    assert.ok(opponentOf(second) >= 20);
  });

  test('nach fünf Vergleichen drängt sich ein Song ohne Sterne nicht mehr vor', () => {
    const songs = [...level(4, 1, 4), { id: 50, rating: null }];
    const comparisons = [beat(50, 1), beat(2, 50), beat(50, 3), beat(4, 50), beat(50, 1)];
    for (const seed of [1, 2, 3]) {
      const pair = pairOf(songs, comparisons, { rng: createRng(seed) });
      assert.equal(pair?.kind, 'level', `Seed ${seed}`);
    }
  });

  test('ab und zu tritt einer der stärksten einer Stufe gegen einen der schwächsten der nächsthöheren an', () => {
    const three = level(3, 1, 4);
    const four = level(4, 10, 4);
    // Innerhalb jeder Stufe ist die Reihenfolge klar: 1 > 2 > 3 > 4 und 10 > 11 > 12 > 13.
    const order = (ids: number[]) => ids.flatMap((id, i) => ids.slice(i + 1).flatMap((other) => [beat(id, other), beat(id, other)]));
    const comparisons = [...order([1, 2, 3, 4]), ...order([10, 11, 12, 13])];
    const pair = pairOf([...three, ...four], comparisons, { rng: () => 0.1 });
    assert.equal(pair?.kind, 'neighbors');
    assert.equal(key(pair), '1-13');
    // Auch hier kommt kein Paar zweimal.
    const next = pairOf([...three, ...four], [...comparisons, beat(13, 1)], { rng: () => 0.1 });
    assert.equal(next?.kind, 'neighbors');
    assert.notEqual(key(next), '1-13');

    // Meistens bleibt es bei Paaren innerhalb einer Stufe.
    const kinds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((seed) => pairOf([...three, ...four], comparisons, { rng: createRng(seed) })!.kind);
    assert.ok(kinds.filter((kind) => kind === 'level').length >= 6, kinds.join(', '));
  });

  test('wartet noch ein anderer Song ohne Sterne, kommt derselbe nicht zweimal hintereinander', () => {
    const songs = [...level(4, 1, 4), ...level(null, 50, 2)];
    for (const seed of [1, 2, 3, 4, 5]) {
      const pair = pairOf(songs, [beat(1, 51)], { recent: [[50, 2]], rng: createRng(seed) });
      assert.ok([pair!.leftSongId, pair!.rightSongId].includes(51), `Seed ${seed}`);
    }
  });

  describe('nur aus gewählten Stufen', () => {
    const three = level(3, 1, 4);
    const four = level(4, 10, 4);
    const five = level(5, 20, 4);
    const fresh = level(null, 50, 2);
    const songs = [...three, ...four, ...five, ...fresh];
    const ratings = new Map(songs.map((song) => [song.id, song.rating]));

    /** Die Sterne der beiden Songs über viele Ziehungen, etwa „4 5“ oder „ohne 5“, mit ihrer Häufigkeit */
    function drawn(levels: PairOptions['levels'], comparisons: ComparisonRecord[] = [], draws = 200): Map<string, number> {
      const counts = new Map<string, number>();
      for (let seed = 1; seed <= draws; seed++) {
        const pair = pairOf(songs, comparisons, { levels, rng: createRng(seed) })!;
        const sorted = [pair.leftSongId, pair.rightSongId].map((id) => ratings.get(id) ?? 0).sort((a, b) => a - b);
        const stars = sorted.map((rating) => rating || 'ohne').join(' ');
        counts.set(stars, (counts.get(stars) ?? 0) + 1);
      }
      return counts;
    }

    /** Fünf Vergleiche für jeden Song ohne Sterne: Die App kann ihm Sterne vorschlagen. */
    const suggested = fresh.flatMap(({ id }) => [1, 10, 11, 12, 13].map((opponent) => beat(id, opponent)));

    test('eine Stufe: nur Songs mit so vielen Sternen, auch wenn welche ohne Sterne warten', () => {
      assert.deepEqual([...drawn([5]).keys()], ['5 5']);
      assert.deepEqual([...drawn([3]).keys()], ['3 3']);
    });

    test('eine Stufe und die ohne Sterne: beides gemischt, je etwa die Hälfte', () => {
      const pairs = drawn([5, null]);
      assert.deepEqual([...pairs.keys()].sort(), ['5 5', 'ohne 5']);
      assert.ok(pairs.get('ohne 5')! > 70 && pairs.get('ohne 5')! < 130, `${pairs.get('ohne 5')} von 200`);
    });

    test('wer die ohne Sterne auswählt, sieht sie auch nach dem fünften Vergleich noch', () => {
      assert.ok(![...drawn([], suggested).keys()].some((stars) => stars.startsWith('ohne')));
      assert.deepEqual([...drawn([5, null], suggested).keys()].sort(), ['5 5', 'ohne 5']);
    });

    test('haben die ohne Sterne ihren Vorschlag, kommt jeder Song etwa gleich oft dran', () => {
      // 2 von 14 Songs ohne Sterne: Bei gleich vielen Auftritten je Song sind sie in 4 von 14 Paaren.
      const pairs = drawn([5, 4, 3, null], suggested);
      const unrated = [...pairs].filter(([stars]) => stars.startsWith('ohne')).reduce((sum, [, count]) => sum + count, 0);
      assert.ok(unrated > 35 && unrated < 80, `${unrated} von 200`);
    });

    test('nur die ohne Sterne: Sie treten gegen Songs aller Stufen an, sonst fänden sie ihre nicht', () => {
      // 50 hat dreimal gewonnen, 51 dreimal verloren: Der eine trifft auf 5 Sterne, der andere auf 3.
      const pairs = drawn([null], [beat(50, 1), beat(50, 10), beat(50, 20), beat(1, 51), beat(2, 51), beat(3, 51)]);
      assert.deepEqual([...pairs.keys()].sort(), ['ohne 3', 'ohne 5']);
    });

    test('Grenzfälle gibt es nur zwischen gewählten Stufen', () => {
      const order = (ids: number[]) => ids.flatMap((id, i) => ids.slice(i + 1).map((other) => beat(id, other, 200)));
      const comparisons = [three, four, five].flatMap((songsOfLevel) => order(songsOfLevel.map((song) => song.id)));
      assert.deepEqual([...drawn([5, 4], comparisons).keys()].sort(), ['4 4', '4 5', '5 5']);
      assert.deepEqual([...drawn([5, 3], comparisons).keys()].sort(), ['3 3', '5 5']);
    });

    test('gibt die Auswahl nichts her, gibt es kein Paar', () => {
      assert.equal(pairOf([...level(5, 1, 1), ...level(4, 2, 5)], [], { levels: [5] }), null);
      assert.equal(pairOf(level(4, 1, 5), [], { levels: [null] }), null);
      // Ein einziger Song mit 5 Sternen reicht, wenn die ohne Sterne dabei sind.
      assert.equal(pairOf([...level(5, 1, 1), ...level(null, 50, 1)], [], { levels: [5, null] })?.kind, 'unrated');
    });
  });

  test('nie ein Song gegen sich selbst, und beide Seiten kommen vor', () => {
    const songs = level(4, 1, 6);
    const sides = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const pair = pairOf(songs, [], { rng: createRng(seed) })!;
      assert.notEqual(pair.leftSongId, pair.rightSongId);
      sides.add(pair.leftSongId < pair.rightSongId ? 'kleinere links' : 'kleinere rechts');
    }
    assert.equal(sides.size, 2);
  });
});
