// Vergleichen (E3): Aus den Antworten auf „Welchen hörst du lieber?“ entsteht eine Reihenfolge
// innerhalb jeder Sternstufe. Reine Funktionen ohne Datenbankzugriff, damit sich das Verhalten
// gut testen lässt.
//
// Modell (Bradley-Terry): Jeder Song hat eine Stärke θ. Wie wahrscheinlich man A lieber hört als
// B, hängt nur vom Abstand ab: 1 / (1 + e^(θB − θA)). „Gleich gern“ zählt für beide als halber
// Sieg. Ausgangspunkt sind die Sterne (eine Einheit je Stern); die Vergleiche verschieben die
// Stärke von dort aus. Ein Sieg gegen einen Song mit mehr Sternen zählt deshalb mehr als einer
// gegen einen Song der eigenen Stufe. Jüngere Vergleiche wiegen mehr: Nach einem halben Jahr
// zählt ein Vergleich noch halb, damit die Reihenfolge dem heutigen Geschmack folgt.
//
// Nach wenigen Vergleichen haben viele Songs denselben Stand, etwa einen Sieg. Sie liegen
// gleichauf und teilen sich die Plätze, statt eine Reihenfolge vorzutäuschen.

import type { ComparisonPair, ComparisonResult, RatingSuggestion, SongRanking } from '../types.ts';

/** Die Angaben eines Songs, die die Reihenfolge braucht. */
export interface RankingSong {
  id: number;
  rating: number | null;
}

export interface ComparisonRecord {
  leftSongId: number;
  rightSongId: number;
  result: ComparisonResult;
  createdAt: Date;
}

/** Abstand der Ausgangsstärken zweier benachbarter Sternstufen */
export const LEVEL_GAP = 1;
/** So weit kann die Stärke eines Songs mit Sternen von seiner Stufe abweichen (Standardabweichung) … */
const PRIOR_SD_RATED = 1;
/** … und die eines Songs ohne Sterne, der in jede Stufe gehören kann (Ausgangspunkt: 3 Sterne). */
const PRIOR_SD_UNRATED = 1.5;
/** Nach so vielen Tagen zählt ein Vergleich noch halb. */
export const HALF_LIFE_DAYS = 182.5;
/**
 * Bis zu diesem Unterschied der Stärken liegen Songs gleichauf. Ganz gleich sind sie nie, weil kein
 * Vergleich genau so alt ist wie ein anderer: Ein Sieg von heute zählt rund 0,001 mehr als einer von
 * gestern. Ein weiterer Vergleich verschiebt einen Song dagegen um etwa 0,1 bis 0,3.
 */
const TIE_TOLERANCE = 0.002;
/** Ab so vielen Vergleichen schlägt die App andere bzw. erste Sterne vor. */
export const SUGGEST_AFTER = 5;
/**
 * Ab diesem Anteil hat ein Song „fast alle“ Vergleiche gewonnen oder verloren: Bei fünf darf einer
 * „gleich gern“ sein, bei zehn einer anders ausgehen. Knapp unter 0,9, weil ein neues „gleich gern“
 * etwas mehr wiegt als ältere Siege.
 */
const SWEEP_SHARE = 0.88;
/** Der stärkste Song einer Stufe zählt im Generator um so viel mehr als seine Sterne, der schwächste um so viel weniger. */
export const RANK_SPREAD = 0.45;

const MAX_SWEEPS = 500;
const TOLERANCE = 1e-9;
/** Größter Schritt einer Stärke je Durchgang; verhindert Überschwingen bei klaren Bilanzen. */
const MAX_STEP = 1;
const DAY_MS = 86_400_000;

/** Gewicht eines Vergleichs nach seinem Alter: heute 1, nach einem halben Jahr 0,5. */
export function comparisonWeight(createdAt: Date, now: Date): number {
  const ageDays = Math.max(0, (now.getTime() - createdAt.getTime()) / DAY_MS);
  return 0.5 ** (ageDays / HALF_LIFE_DAYS);
}

function logistic(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/** Ein Vergleich aus Sicht eines der beiden Songs. */
interface Edge {
  opponent: number;
  /** 1: lieber als der Gegner, 0,5: gleich gern, 0: weniger gern */
  score: number;
  weight: number;
}

function priorOf(song: RankingSong): { mean: number; precision: number } {
  return song.rating === null
    ? { mean: 0, precision: 1 / PRIOR_SD_UNRATED ** 2 }
    : { mean: LEVEL_GAP * (song.rating - 3), precision: 1 / PRIOR_SD_RATED ** 2 };
}

/** Vergleiche je Song; Vergleiche mit unbekannten Songs fallen weg. */
function edgesBySong(songIds: ReadonlySet<number>, comparisons: readonly ComparisonRecord[], now: Date): Map<number, Edge[]> {
  const edges = new Map<number, Edge[]>();
  const add = (songId: number, edge: Edge) => {
    const list = edges.get(songId);
    if (list) list.push(edge);
    else edges.set(songId, [edge]);
  };
  for (const comparison of comparisons) {
    const { leftSongId: left, rightSongId: right } = comparison;
    if (left === right || !songIds.has(left) || !songIds.has(right)) continue;
    const weight = comparisonWeight(comparison.createdAt, now);
    const leftScore = comparison.result === 'left' ? 1 : comparison.result === 'right' ? 0 : 0.5;
    add(left, { opponent: right, score: leftScore, weight });
    add(right, { opponent: left, score: 1 - leftScore, weight });
  }
  return edges;
}

/**
 * Schätzt die Stärke jedes Songs (wahrscheinlichster Wert gegeben Sterne und Vergleiche).
 * Songs ohne Vergleich behalten den Ausgangswert ihrer Sterne.
 */
export function fitStrengths(
  songs: readonly RankingSong[],
  comparisons: readonly ComparisonRecord[],
  now: Date,
): Map<number, number> {
  const priors = new Map(songs.map((song) => [song.id, priorOf(song)]));
  const strengths = new Map([...priors].map(([id, prior]) => [id, prior.mean]));
  const edges = edgesBySong(new Set(priors.keys()), comparisons, now);
  // Feste Reihenfolge, damit dieselben Daten immer dieselben Zahlen liefern.
  const compared = [...edges.keys()].sort((a, b) => a - b);

  // Koordinatenweises Newton-Verfahren: Die Zielfunktion ist streng konkav, jeder Schritt
  // verbessert die Schätzung eines Songs bei festen Gegnern.
  for (let sweep = 0; sweep < MAX_SWEEPS; sweep++) {
    let largestStep = 0;
    for (const id of compared) {
      const prior = priors.get(id)!;
      const strength = strengths.get(id)!;
      let gradient = (prior.mean - strength) * prior.precision;
      let curvature = prior.precision;
      for (const edge of edges.get(id)!) {
        const p = logistic(strength - strengths.get(edge.opponent)!);
        gradient += edge.weight * (edge.score - p);
        curvature += edge.weight * p * (1 - p);
      }
      const step = Math.max(-MAX_STEP, Math.min(MAX_STEP, gradient / curvature));
      strengths.set(id, strength + step);
      largestStep = Math.max(largestStep, Math.abs(step));
    }
    if (largestStep < TOLERANCE) break;
  }
  return strengths;
}

/**
 * Songs, die gleichauf liegen, bekommen genau dieselbe Stärke (die des stärksten von ihnen). So
 * genügt überall der einfache Vergleich, ob zwei Songs denselben Stand haben.
 */
function alignTies(strengths: ReadonlyMap<number, number>): Map<number, number> {
  const aligned = new Map<number, number>();
  let shared = Infinity;
  for (const [id, strength] of [...strengths].sort(([idA, a], [idB, b]) => b - a || idA - idB)) {
    if (shared - strength > TIE_TOLERANCE) shared = strength;
    aligned.set(id, shared);
  }
  return aligned;
}

/** Bilanz gegen eine Gruppe von Gegnern */
interface Tally {
  won: number;
  drawn: number;
  lost: number;
  /** Gewichteter Anteil der Punkte (Sieg 1, gleich 0,5) */
  share: number;
}

function tallyOf(edges: readonly Edge[]): Tally {
  let won = 0;
  let drawn = 0;
  let lost = 0;
  let points = 0;
  let weights = 0;
  for (const edge of edges) {
    if (edge.score === 1) won++;
    else if (edge.score === 0) lost++;
    else drawn++;
    points += edge.weight * edge.score;
    weights += edge.weight;
  }
  return { won, drawn, lost, share: weights > 0 ? points / weights : 0.5 };
}

/** Die Sternstufe, zu der eine Stärke am besten passt */
function ratingFor(strength: number): number {
  return Math.min(5, Math.max(1, Math.round(3 + strength / LEVEL_GAP)));
}

/**
 * Eine Stufe höher schlägt die App vor, wenn ein Song nach mindestens fünf Vergleichen gegen die
 * nächsthöhere Stufe die meisten gewinnt. Hat er dort noch nicht so viele, genügt es, dass er
 * bisher fast alle Vergleiche gewonnen hat; Siege gegen Songs mit weniger Sternen sind normal und
 * reichen allein nicht. Tiefer geht es entsprechend. Ein Song ohne Sterne bekommt nach fünf
 * Vergleichen die Stufe, zu der seine Stärke passt.
 */
function suggestionFor(
  song: RankingSong,
  edges: readonly Edge[],
  strength: number,
  ratings: ReadonlyMap<number, number | null>,
): RatingSuggestion | null {
  if (song.rating === null) {
    if (edges.length < SUGGEST_AFTER) return null;
    const { won, drawn, lost } = tallyOf(edges);
    return { rating: ratingFor(strength), againstRating: null, won, drawn, lost };
  }

  const candidates: RatingSuggestion[] = [];
  for (const direction of [1, -1] as const) {
    const neighbor = song.rating + direction;
    if (neighbor < 1 || neighbor > 5) continue;
    // So viele Stufen liegt der Gegner in dieser Richtung; einer ohne Sterne zählt wie einer der eigenen Stufe.
    const distance = (edge: Edge) => ((ratings.get(edge.opponent) ?? song.rating!) - song.rating!) * direction;
    const neighbors = edges.filter((edge) => distance(edge) === 1);
    const direct = neighbors.length >= SUGGEST_AFTER;
    if (!direct && edges.filter((edge) => distance(edge) >= 0).length < SUGGEST_AFTER) continue;
    const { won, drawn, lost, share } = tallyOf(direct ? neighbors : edges);
    // Anteil der Vergleiche, die für diese Richtung sprechen: gewonnene nach oben, verlorene nach unten
    const support = direction === 1 ? share : 1 - share;
    if (direct ? support > 0.5 : support >= SWEEP_SHARE) {
      candidates.push({ rating: neighbor, againstRating: direct ? neighbor : null, won, drawn, lost });
    }
  }
  // Zeigen die Vergleiche in beide Richtungen, ist nichts klar.
  return candidates.length === 1 ? candidates[0]! : null;
}

/**
 * Platz jedes Songs in seiner Sternstufe samt Bilanz, dem Wert, mit dem der Generator rechnet, und
 * Vorschlägen für andere Sterne. Liefert für jeden Song einen Eintrag.
 */
export function rankSongs(
  songs: readonly RankingSong[],
  comparisons: readonly ComparisonRecord[],
  now: Date,
): Map<number, SongRanking> {
  const strengths = alignTies(fitStrengths(songs, comparisons, now));
  const edges = edgesBySong(new Set(songs.map((song) => song.id)), comparisons, now);
  const ratings = new Map(songs.map((song) => [song.id, song.rating]));

  const levels = new Map<number, RankingSong[]>();
  for (const song of songs) {
    if (song.rating === null) continue;
    const level = levels.get(song.rating);
    if (level) level.push(song);
    else levels.set(song.rating, [song]);
  }

  const rankings = new Map<number, SongRanking>();
  for (const song of songs) {
    const songEdges = edges.get(song.id) ?? [];
    const strength = strengths.get(song.id)!;
    const { won, drawn, lost } = tallyOf(songEdges);
    let place: number | null = null;
    let placeTo: number | null = null;
    let levelSize: number | null = null;
    let rankedRating: number | null = null;
    if (song.rating !== null) {
      const level = levels.get(song.rating)!;
      levelSize = level.length;
      let stronger = 0;
      let equal = 0;
      for (const other of level) {
        if (other.id === song.id) continue;
        const otherStrength = strengths.get(other.id)!;
        if (otherStrength === strength) equal++;
        else if (otherStrength > strength) stronger++;
      }
      if (songEdges.length > 0) {
        place = stronger + 1;
        placeTo = place + equal;
      }
      // Anteil der Stufe, der vor dem Song liegt (Gleichstand zählt halb): 0 beim stärksten, 1 beim schwächsten.
      const ahead = levelSize > 1 ? (stronger + equal / 2) / (levelSize - 1) : 0.5;
      rankedRating = song.rating + RANK_SPREAD * (1 - 2 * ahead);
    }
    rankings.set(song.id, {
      songId: song.id,
      rating: song.rating,
      comparisons: songEdges.length,
      won,
      drawn,
      lost,
      strength,
      place,
      placeTo,
      levelSize,
      rankedRating,
      estimatedRating: song.rating === null && songEdges.length > 0 ? ratingFor(strength) : null,
      suggestion: suggestionFor(song, songEdges, strength, ratings),
    });
  }
  return rankings;
}

// --- Paare wählen -------------------------------------------------------------

/** Anteil der Paare aus zwei benachbarten Stufen („ab und zu“) */
export const NEIGHBOR_SHARE = 0.2;
/** So viele der stärksten bzw. schwächsten Songs einer Stufe kommen für ein Nachbarpaar in Frage. */
const NEIGHBOR_POOL = 3;
/** Erst nach so vielen Vergleichen gilt ein Song als einer der stärksten oder schwächsten seiner Stufe. */
const NEIGHBOR_MIN_COMPARISONS = 3;
/** Ein übersprungenes Paar zählt für beide Songs wie so viele zusätzliche Vergleiche: Sie kommen seltener dran. */
const SKIP_PENALTY = 2;
/** Wer Stufen und Songs ohne Sterne auswählt, bekommt bei höchstens so vielen Paaren einen Song ohne Sterne. */
const UNRATED_SHARE = 0.5;
/** Wie stark wenige Vergleiche des Gegners gegenüber ähnlicher Stärke zählen */
const COUNT_WEIGHT = 0.1;
/** Erst wenn seine Vergleiche zusammen nur noch so viel zählen, gilt ein Paar wieder als neu: nach einem halben Jahr. */
const NEW_AGAIN = 0.5;
/** Gibt es keine neuen Paare mehr, kommt zuerst, was am seltensten und am längsten her ist; das zählt mehr als die Stärke. */
const REPEAT_WEIGHT = 10;

export type SongPair = readonly [number, number];

export interface PairOptions {
  /** Nur Songs aus diesen Sternstufen, null steht für die ohne Sterne; leer: alle Songs */
  levels: ReadonlyArray<number | null>;
  /** Zuletzt gezeigte Paare (beantwortet oder übersprungen), das jüngste zuletzt */
  recent: readonly SongPair[];
  /** In dieser Runde übersprungene Paare („kenne ich zu wenig“) */
  skipped: readonly SongPair[];
  /** Was schon verglichen wurde, siehe askedPairs */
  asked: ReadonlyMap<string, number>;
  rng: () => number;
}

export function pairKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

/** Wie oft jedes Paar schon verglichen wurde. Ältere Vergleiche zählen weniger, genau wie bei der Reihenfolge. */
export function askedPairs(comparisons: readonly ComparisonRecord[], now: Date): Map<string, number> {
  const asked = new Map<string, number>();
  for (const { leftSongId, rightSongId, createdAt } of comparisons) {
    const key = pairKey(leftSongId, rightSongId);
    asked.set(key, (asked.get(key) ?? 0) + comparisonWeight(createdAt, now));
  }
  return asked;
}

/**
 * Wie streng ausgewählt wird; gelockert wird erst, wenn sonst nichts übrig bleibt.
 * strict: ein neues Paar ohne die Songs des letzten; new: irgendein neues Paar; relaxed: auch eines,
 * das schon dran war, nur nicht das letzte und kein übersprungenes; any: jedes
 */
type Strictness = 'strict' | 'new' | 'relaxed' | 'any';

class PairPicker {
  private readonly rankings: ReadonlyMap<number, SongRanking>;
  private readonly options: PairOptions;
  /** Gewählte Sternstufen; leer heißt alle */
  private readonly stars: number[];
  private readonly rated: RankingSong[];
  private readonly withoutStars: RankingSong[];
  private readonly levels = new Map<number, RankingSong[]>();
  private readonly skips = new Map<number, number>();
  private readonly lastPair: SongPair | null;
  private readonly recentKeys: Set<string>;
  private readonly skippedKeys: Set<string>;

  constructor(songs: readonly RankingSong[], rankings: ReadonlyMap<number, SongRanking>, options: PairOptions) {
    this.rankings = rankings;
    this.options = options;
    this.stars = options.levels.filter((level) => level !== null);
    this.rated = songs.filter((song) => song.rating !== null && (this.stars.length === 0 || this.stars.includes(song.rating)));
    this.withoutStars =
      options.levels.length === 0 || options.levels.includes(null) ? songs.filter((song) => song.rating === null) : [];
    for (const song of this.rated) {
      const level = this.levels.get(song.rating!);
      if (level) level.push(song);
      else this.levels.set(song.rating!, [song]);
    }
    for (const [a, b] of options.skipped) {
      this.skips.set(a, (this.skips.get(a) ?? 0) + 1);
      this.skips.set(b, (this.skips.get(b) ?? 0) + 1);
    }
    this.lastPair = options.recent.at(-1) ?? null;
    this.recentKeys = new Set(options.recent.map(([a, b]) => pairKey(a, b)));
    this.skippedKeys = new Set(options.skipped.map(([a, b]) => pairKey(a, b)));
  }

  pick(): ComparisonPair | null {
    const unratedFirst = this.options.rng() < this.unratedShare();
    for (const strictness of ['strict', 'new', 'relaxed', 'any'] as const) {
      const pair = unratedFirst
        ? (this.unrated(strictness) ?? this.withStars(strictness))
        : (this.withStars(strictness) ?? this.unrated(strictness));
      if (pair) return pair;
    }
    return null;
  }

  /**
   * Wie oft ein Song ohne Sterne dran ist: ohne Auswahl immer zuerst. Wer dazu Stufen auswählt, will
   * beides sehen: Dann ist es jedes zweite Paar, bis alle ihren Vorschlag haben, und danach höchstens
   * so oft, dass jeder Song der Auswahl etwa gleich oft drankommt.
   */
  private unratedShare(): number {
    if (this.stars.length === 0) return 1;
    if (this.withoutStars.some((song) => this.comparisons(song.id) < SUGGEST_AFTER)) return UNRATED_SHARE;
    // Sind n von m Songs ohne Sterne und jedes Paar hat zwei Plätze, ist das bei 2n von m Paaren der Fall.
    const songs = this.withoutStars.length + this.rated.length;
    return Math.min(UNRATED_SHARE, (2 * this.withoutStars.length) / songs);
  }

  private withStars(strictness: Strictness): ComparisonPair | null {
    // Nur „ohne Sterne“ gewählt: Die übrigen Songs sind dann bloß Gegner.
    if (this.options.levels.length > 0 && this.stars.length === 0) return null;
    return this.neighbors(strictness) ?? this.withinLevel(strictness);
  }

  private strength(id: number): number {
    return this.rankings.get(id)?.strength ?? 0;
  }

  private comparisons(id: number): number {
    return this.rankings.get(id)?.comparisons ?? 0;
  }

  /** Vergleiche plus Strafe für Übersprungenes: Wer oft übersprungen wird, kommt seltener dran. */
  private need(id: number): number {
    return this.comparisons(id) + SKIP_PENALTY * (this.skips.get(id) ?? 0);
  }

  private inLastPair(id: number): boolean {
    return this.lastPair !== null && (this.lastPair[0] === id || this.lastPair[1] === id);
  }

  private asked(a: number, b: number): number {
    return this.options.asked.get(pairKey(a, b)) ?? 0;
  }

  /** Neu ist ein Paar, das in dieser Runde noch nicht zu sehen war und im letzten halben Jahr nicht verglichen wurde. */
  private isNew(a: number, b: number): boolean {
    const key = pairKey(a, b);
    return !this.recentKeys.has(key) && !this.skippedKeys.has(key) && this.asked(a, b) <= NEW_AGAIN;
  }

  /** Darf dieses Paar jetzt kommen? */
  private allowed(a: number, b: number, strictness: Strictness): boolean {
    if (a === b) return false;
    if (strictness === 'strict' || strictness === 'new') return this.isNew(a, b);
    if (strictness === 'relaxed') {
      const key = pairKey(a, b);
      return !this.skippedKeys.has(key) && !(this.lastPair && key === pairKey(this.lastPair[0], this.lastPair[1]));
    }
    return true;
  }

  private orient(a: number, b: number, kind: ComparisonPair['kind']): ComparisonPair {
    const repeated = !this.isNew(a, b);
    return this.options.rng() < 0.5
      ? { leftSongId: a, rightSongId: b, kind, repeated }
      : { leftSongId: b, rightSongId: a, kind, repeated };
  }

  /** Gegner mit ähnlicher Stärke und wenigen Vergleichen; etwas Zufall entscheidet bei Gleichstand. */
  private bestOpponent(songId: number, candidates: readonly RankingSong[], target: number, strictness: Strictness): number | null {
    let best: number | null = null;
    let bestScore = Infinity;
    for (const candidate of candidates) {
      if (!this.allowed(songId, candidate.id, strictness)) continue;
      if (strictness === 'strict' && this.inLastPair(candidate.id)) continue;
      const score =
        Math.abs(this.strength(candidate.id) - target) +
        COUNT_WEIGHT * this.need(candidate.id) +
        REPEAT_WEIGHT * this.asked(songId, candidate.id) +
        0.1 * this.options.rng();
      if (score < bestScore) {
        bestScore = score;
        best = candidate.id;
      }
    }
    return best;
  }

  /**
   * Ein Song ohne Sterne gegen einen mit Sternen, die mit den wenigsten Vergleichen zuerst. Ohne
   * Auswahl reicht es, bis die App Sterne vorschlagen kann; wer sie auswählt, sieht sie auch danach.
   */
  private unrated(strictness: Strictness): ComparisonPair | null {
    if (this.rated.length === 0) return null;
    // Der Song des letzten Paars stellt sich hinten an, noch weiter hinten stehen übersprungene.
    const order = (id: number) =>
      100 * (this.skips.get(id) ?? 0) + (this.inLastPair(id) ? 50 : 0) + this.comparisons(id) + 0.5 * this.options.rng();
    const waiting = this.withoutStars
      .filter((song) => this.options.levels.length > 0 || this.comparisons(song.id) < SUGGEST_AFTER)
      .map((song) => ({ song, order: order(song.id) }))
      .sort((a, b) => a.order - b.order);

    for (const { song } of waiting) {
      // Gegner aus der Stufe, zu der der Song nach bisherigen Vergleichen passt, gemessen an
      // deren Mitte: Gewinnt er, geht es eine Stufe höher weiter, verliert er, eine tiefer.
      const estimate = 3 + this.strength(song.id) / LEVEL_GAP;
      const levels = [...this.levels.keys()].sort((a, b) => Math.abs(a - estimate) - Math.abs(b - estimate) || b - a);
      for (const rating of levels) {
        const level = this.levels.get(rating)!;
        const opponent = this.bestOpponent(song.id, level, median(level.map((other) => this.strength(other.id))), strictness);
        if (opponent !== null) return this.orient(song.id, opponent, 'unrated');
      }
    }
    return null;
  }

  /** Ab und zu: einer der stärksten Songs einer Stufe gegen einen der schwächsten der nächsthöheren. */
  private neighbors(strictness: Strictness): ComparisonPair | null {
    if (strictness !== 'strict' || this.options.rng() >= NEIGHBOR_SHARE) return null;
    const settled = (rating: number) =>
      (this.levels.get(rating) ?? []).filter((song) => this.comparisons(song.id) >= NEIGHBOR_MIN_COMPARISONS);

    const boundaries: Array<{ strongest: RankingSong[]; weakest: RankingSong[]; order: number }> = [];
    for (let rating = 1; rating < 5; rating++) {
      const lower = settled(rating);
      const upper = settled(rating + 1);
      if (lower.length === 0 || upper.length === 0) continue;
      boundaries.push({
        strongest: [...lower].sort((a, b) => this.strength(b.id) - this.strength(a.id)).slice(0, NEIGHBOR_POOL),
        weakest: [...upper].sort((a, b) => this.strength(a.id) - this.strength(b.id)).slice(0, NEIGHBOR_POOL),
        order: this.options.rng(),
      });
    }
    boundaries.sort((a, b) => a.order - b.order);

    for (const { strongest, weakest } of boundaries) {
      let best: { low: number; high: number } | null = null;
      let bestScore = Infinity;
      for (const [i, low] of strongest.entries()) {
        for (const [j, high] of weakest.entries()) {
          if (!this.allowed(low.id, high.id, strictness) || this.inLastPair(low.id) || this.inLastPair(high.id)) continue;
          // Die stärksten gegen die schwächsten zuerst; etwas Zufall für Abwechslung.
          const score = i + j + 0.5 * this.options.rng();
          if (score < bestScore) {
            bestScore = score;
            best = { low: low.id, high: high.id };
          }
        }
      }
      if (best) return this.orient(best.low, best.high, 'neighbors');
    }
    return null;
  }

  /** Zwei Songs mit gleich vielen Sternen: einer mit wenigen Vergleichen, dazu einer mit ähnlicher Stärke. */
  private withinLevel(strictness: Strictness): ComparisonPair | null {
    const candidates = this.rated
      .filter((song) => this.levels.get(song.rating!)!.length >= 2)
      .filter((song) => strictness !== 'strict' || !this.inLastPair(song.id))
      .map((song) => ({ song, order: this.need(song.id) + 0.5 * this.options.rng() }))
      .sort((a, b) => a.order - b.order);

    for (const { song } of candidates) {
      const level = this.levels.get(song.rating!)!.filter((other) => other.id !== song.id);
      const opponent = this.bestOpponent(song.id, level, this.strength(song.id), strictness);
      if (opponent !== null) return this.orient(song.id, opponent, 'level');
    }
    return null;
  }
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/**
 * Wählt das Paar, das jetzt am meisten bringt: zuerst Songs ohne Sterne, ab und zu zwei Songs
 * benachbarter Stufen, sonst zwei Songs derselben Stufe mit wenigen Vergleichen und ähnlicher
 * Stärke. Schon verglichene Paare kommen erst wieder, wenn es keine neuen mehr gibt (`repeated`).
 * Mit `levels` kommen nur Songs aus den gewählten Stufen. Sind das nur die ohne Sterne, treten sie
 * gegen Songs aller Stufen an, sonst ließe sich nicht sagen, in welche sie gehören.
 * null, wenn es nichts zu vergleichen gibt.
 */
export function choosePair(
  songs: readonly RankingSong[],
  rankings: ReadonlyMap<number, SongRanking>,
  options: PairOptions,
): ComparisonPair | null {
  return new PairPicker(songs, rankings, options).pick();
}
