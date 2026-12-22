import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Play, Scale, Undo2 } from 'lucide-react';
import { Link, useMatch } from 'react-router';
import { api, errorMessage } from '../api.ts';
import { ComparisonHistoryDialog } from '../components/ComparisonHistoryDialog.tsx';
import { LevelChips } from '../components/LevelChips.tsx';
import { PreviewButton, YoutubeEmbed } from '../components/PreviewPlayer.tsx';
import { SongFormDialog } from '../components/SongFormDialog.tsx';
import { StandingsView } from '../components/StandingsView.tsx';
import { Artwork, EmptyState, ErrorNote, LoadingNote, PageHeader, Stars, ViewTabs } from '../components/ui.tsx';
import { formatCount, formatDecimal } from '../lib/format.ts';
import { formatLevels, levelOptions, pairFits, parseLevels, toggleLevel, type Level, type LevelFilter } from '../lib/levels.ts';
import { extractAppleTrackId, extractYoutubeId } from '../lib/links.ts';
import { stopPreview } from '../lib/preview.ts';
import {
  compareActionForKey,
  describePair,
  describeSuggestion,
  forgetPair,
  levelProgress,
  rememberPair,
  SUGGEST_AFTER,
  type CompareAction,
  type Pair,
} from '../lib/ranking.ts';
import {
  useAddComparison,
  useById,
  useRanking,
  useRankingBySong,
  useRemoveComparison,
  useSetRating,
  useSongs,
} from '../queries.ts';
import type { Comparison, ComparisonPair, ComparisonResult, Song, SongRanking } from '../types.ts';

/** Was in dieser Runde schon gezeigt und beantwortet wurde */
interface Round {
  /** Gezeigte Paare, das jüngste zuletzt (beantwortet oder übersprungen) */
  recent: Pair[];
  /** Übersprungene Paare („kenne ich zu wenig“) */
  skipped: Pair[];
  /** Die Vergleiche dieser Runde; was zurückgenommen oder in der Historie gelöscht wurde, zählt nicht mehr */
  answered: number[];
  /** Letzte Antwort, um sie zurückzunehmen */
  last: { comparison: Comparison; pair: ComparisonPair } | null;
}

const NEW_ROUND: Round = { recent: [], skipped: [], answered: [], last: null };

const STANDINGS_PATH = '/vergleichen/zwischenstand';

/** Unter diesem Namen merkt sich der Browser die gewählten Stufen, auch für den nächsten Besuch. */
const LEVELS_KEY = 'vergleichen.stufen';

function storedLevels(): Level[] {
  try {
    return parseLevels(localStorage.getItem(LEVELS_KEY));
  } catch {
    return []; // Der Browser erlaubt der Seite keinen Speicher.
  }
}

function storeLevels(levels: readonly Level[]) {
  try {
    localStorage.setItem(LEVELS_KEY, formatLevels(levels));
  } catch {
    // Dann gilt die Auswahl nur, solange die Seite offen ist.
  }
}

function pairOf(pair: ComparisonPair): Pair {
  return [pair.leftSongId, pair.rightSongId];
}

function samePair(a: ComparisonPair, b: ComparisonPair): boolean {
  return a.leftSongId === b.leftSongId && a.rightSongId === b.rightSongId;
}

/** Tasten gelten nicht, solange in ein Feld getippt wird. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/** Mausklicks auf Knöpfe nehmen ihnen nicht den Fokus: So bleibt die Leertaste beim Überspringen. */
function keepFocus(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('button')) event.preventDefault();
}

/**
 * Vergleichen (E3): zwei Songs nebeneinander, man sagt nur, welchen man lieber hört. Daraus
 * entsteht eine Reihenfolge innerhalb jeder Sternstufe; der Generator und die Songliste nutzen sie.
 * Der Zwischenstand ist eine zweite Ansicht derselben Seite: Wer zurückkommt, macht mit demselben
 * Paar und derselben Runde weiter.
 */
export function ComparePage() {
  const songs = useSongs();
  const songsById = useById(songs.data);
  const ranking = useRanking();
  const rankingBySong = useRankingBySong();
  const addComparison = useAddComparison();
  const removeComparison = useRemoveComparison();

  const standingsOpen = useMatch(STANDINGS_PATH) !== null;
  const [standingsFilter, setStandingsFilter] = useState<LevelFilter>('all');
  /** Aus diesen Stufen kommen die Paare; leer heißt aus allen. */
  const [levels, setLevels] = useState(storedLevels);
  const levelsRef = useRef(levels);
  const [round, setRound] = useState<Round>(NEW_ROUND);
  /** undefined: wird geladen; null: es gibt nichts zu vergleichen */
  const [pair, setPair] = useState<ComparisonPair | null | undefined>(undefined);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Song | null>(null);
  /** Der Song, dessen einzelne Vergleiche gerade zu sehen sind */
  const [history, setHistory] = useState<Song | null>(null);
  /** Läuft gerade eine Antwort? Verhindert doppelte Antworten bei gehaltener Taste oder Doppelklick. */
  const working = useRef(false);
  /** Das nächste Paar, schon geladen, während man noch überlegt */
  const upcoming = useRef<{ after: ComparisonPair; promise: Promise<ComparisonPair | null> } | null>(null);
  const roundRef = useRef(round);
  roundRef.current = round;

  /** Das nächste Paar aus den gewählten Stufen. Ändert sich die Auswahl, während es lädt, gilt die neue. */
  async function fetchNext(recent: Pair[], skipped: Pair[]): Promise<ComparisonPair | null> {
    const wanted = levelsRef.current;
    const { pair: next } = await api.comparisons.next(wanted, recent, skipped);
    return wanted === levelsRef.current ? next : fetchNext(recent, skipped);
  }

  // Erstes Paar beim Öffnen der Seite
  useEffect(() => {
    let cancelled = false;
    fetchNext([], [])
      .then((next) => {
        if (!cancelled) setPair(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Die Hörprobe endet beim Wechsel der Ansicht und beim Verlassen der Seite.
  useEffect(() => stopPreview, [standingsOpen]);

  // Während man überlegt, steht das nächste Paar schon bereit – danach geht es ohne Wartezeit weiter.
  // Eine andere Auswahl oder andere Sterne, etwa nach einem übernommenen Vorschlag, ändern auch dieses Paar.
  useEffect(() => {
    if (!pair || !songs.data) return;
    const promise = fetchNext(rememberPair(roundRef.current.recent, pairOf(pair)), roundRef.current.skipped);
    promise.catch(() => undefined); // Fehler zeigt erst der Versuch, das Paar zu verwenden.
    upcoming.current = { after: pair, promise };
  }, [pair, levels, songs.data]);

  /** Zeigt das nächste Paar: das vorab geladene, sonst frisch geholt. */
  async function showNext(current: ComparisonPair, next: Round) {
    stopPreview();
    const prepared = upcoming.current && samePair(upcoming.current.after, current) ? upcoming.current.promise : null;
    let following: ComparisonPair | null;
    try {
      following = prepared ? await prepared : await fetchNext(next.recent, next.skipped);
    } catch {
      following = await fetchNext(next.recent, next.skipped);
    }
    setPair(following);
  }

  async function run(task: () => Promise<void>) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(err);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function answer(result: ComparisonResult) {
    const current = pair;
    if (!current || ended) return;
    void run(async () => {
      const comparison = await addComparison.mutateAsync({
        leftSongId: current.leftSongId,
        rightSongId: current.rightSongId,
        result,
      });
      const next: Round = {
        ...roundRef.current,
        recent: rememberPair(roundRef.current.recent, pairOf(current)),
        answered: [...roundRef.current.answered, comparison.id],
        last: { comparison, pair: current },
      };
      setRound(next);
      await showNext(current, next);
    });
  }

  function skip() {
    const current = pair;
    if (!current || ended) return;
    void run(async () => {
      const next: Round = {
        ...roundRef.current,
        recent: rememberPair(roundRef.current.recent, pairOf(current)),
        skipped: rememberPair(roundRef.current.skipped, pairOf(current)),
      };
      setRound(next);
      await showNext(current, next);
    });
  }

  /** Nimmt die letzte Antwort zurück und zeigt dasselbe Paar noch einmal. */
  function undo() {
    const last = roundRef.current.last;
    if (!last) return;
    void run(async () => {
      await removeComparison.mutateAsync(last.comparison);
      stopPreview();
      setRound({
        ...roundRef.current,
        recent: forgetPair(roundRef.current.recent, pairOf(last.pair)),
        answered: roundRef.current.answered.filter((id) => id !== last.comparison.id),
        last: null,
      });
      setEnded(false);
      setPair(last.pair);
    });
  }

  /** Ab jetzt nur Paare aus diesen Stufen. Passt das gezeigte Paar dazu, bleibt es stehen. */
  function chooseLevels(next: Level[]) {
    levelsRef.current = next;
    setLevels(next);
    storeLevels(next);
    upcoming.current = null;
    const loading = pair === undefined && error === null;
    if (loading || (left && right && pairFits(next, left.rating, right.rating))) return;
    void run(async () => {
      const following = await fetchNext(roundRef.current.recent, roundRef.current.skipped);
      stopPreview();
      setPair(following);
    });
  }

  /** Was in der Historie geändert oder gelöscht wird, gilt auch für diese Runde und „Rückgängig“. */
  function syncRound(id: number, changed: Comparison | null) {
    setRound((current) => ({
      ...current,
      answered: changed ? current.answered : current.answered.filter((answered) => answered !== id),
      last: current.last?.comparison.id === id ? changed && { ...current.last, comparison: changed } : current.last,
    }));
  }

  function openHistory(song: Song) {
    stopPreview();
    setHistory(song);
  }

  function end() {
    stopPreview();
    setEnded(true);
  }

  function resume() {
    setEnded(false);
    if (pair === null) {
      void run(async () => setPair(await fetchNext(roundRef.current.recent, roundRef.current.skipped)));
    }
  }

  // Tasten: ← links lieber, → rechts lieber, ↓ gleich, Leertaste überspringen, Rücktaste zurück, Esc beenden.
  const onKey = useRef<(action: CompareAction) => void>(() => undefined);
  onKey.current = (action) => {
    if (action.type === 'answer') answer(action.result);
    else if (action.type === 'skip') skip();
    else if (action.type === 'undo') undo();
    else end();
  };
  const keysActive = pair !== undefined && pair !== null && !ended && editing === null && history === null && !standingsOpen;
  useEffect(() => {
    if (!keysActive) return;
    function handleKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || isTyping(event.target)) return;
      const action = compareActionForKey(event.key);
      if (!action) return;
      // Auf einem fokussierten Knopf löst die Leertaste den Knopf aus, wie gewohnt. Links reagieren nicht
      // auf sie; der in der Navigation behält nach dem Klick den Fokus und darf nicht stören.
      if (action.type === 'skip' && event.target instanceof Element && event.target.closest('button')) return;
      event.preventDefault();
      // Gehaltene Tasten wiederholen sich – gezählt wird nur der erste Druck.
      if (event.repeat) return;
      onKey.current(action);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [keysActive]);

  const left = pair ? songsById.get(pair.leftSongId) : undefined;
  const right = pair ? songsById.get(pair.rightSongId) : undefined;
  const suggestions = (ranking.data?.songs ?? []).filter((entry) => entry.suggestion !== null && songsById.has(entry.songId));
  const options = levelOptions((songs.data ?? []).map((song) => song.rating), levels);

  // Passt das Paar nicht zur Songliste (ein Song eben angelegt oder gelöscht), beides neu holen.
  const outdated = Boolean(pair && songs.data && (!left || !right));
  useEffect(() => {
    if (!outdated) return;
    void run(async () => {
      await songs.refetch();
      setPair(await fetchNext(roundRef.current.recent, roundRef.current.skipped));
    });
  }, [outdated]);

  let content;
  if (songs.isPending || (pair === undefined && !error)) {
    content = <LoadingNote label="Suche ein Paar …" />;
  } else if (songs.isError) {
    content = <ErrorNote error={songs.error} onRetry={() => void songs.refetch()} />;
  } else if (pair === undefined) {
    content = <ErrorNote error={error} onRetry={() => window.location.reload()} />;
  } else if (ended) {
    content = (
      <RoundSummary
        round={round}
        rankings={ranking.data?.songs ?? []}
        comparisonCount={ranking.data?.comparisonCount ?? null}
        canContinue={pair !== null}
        onContinue={resume}
        onUndo={round.last ? undo : null}
        busy={busy}
      />
    );
  } else if (pair === null && levels.length > 0) {
    content = (
      <EmptyState icon={<Scale size={28} aria-hidden />} title="In dieser Auswahl gibt es nichts zu vergleichen">
        <p>
          Verglichen werden Songs mit gleich vielen Sternen, dazu Songs ohne Sterne gegen solche mit Sternen. Nimm eine
          weitere Stufe dazu.
        </p>
        <button type="button" className="button" onClick={() => chooseLevels([])}>
          Alle Songs vergleichen
        </button>
      </EmptyState>
    );
  } else if (pair === null) {
    content = (
      <EmptyState icon={<Scale size={28} aria-hidden />} title="Gerade gibt es nichts zu vergleichen">
        <p>
          Verglichen werden Songs mit gleich vielen Sternen, dazu Songs ohne Sterne. Dafür braucht es mindestens zwei Songs
          mit derselben Bewertung.
        </p>
        <Link to="/songs">Zur Songliste</Link>
      </EmptyState>
    );
  } else if (!left || !right) {
    // Die Songliste ist älter als das Paar (eben angelegt oder gelöscht): neu laden.
    content = <LoadingNote label="Lade Songs …" />;
  } else {
    content = (
      <div className="compare" onMouseDown={keepFocus}>
        <PairHint pair={pair} left={left} right={right} ranking={rankingBySong} selected={levels.length > 0} />
        <div className="compare-pair">
          <CompareCard key={`l-${left.id}`} song={left} side="left" disabled={busy} onChoose={() => answer('left')} />
          <CompareCard key={`r-${right.id}`} song={right} side="right" disabled={busy} onChoose={() => answer('right')} />
        </div>
        <div className="compare-actions" role="group" aria-label="Welchen hörst du lieber?">
          <button type="button" className="button compare-answer" disabled={busy} onClick={() => answer('left')}>
            <ArrowLeft size={18} aria-hidden />
            Links lieber
          </button>
          <button type="button" className="button compare-answer" disabled={busy} onClick={() => answer('equal')}>
            <ArrowDown size={18} aria-hidden />
            Gleich gern
          </button>
          <button type="button" className="button compare-answer" disabled={busy} onClick={() => answer('right')}>
            Rechts lieber
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
        <div className="compare-secondary">
          <button type="button" className="button button-small" disabled={busy} onClick={skip}>
            Überspringen – kenne ich zu wenig <kbd>Leertaste</kbd>
          </button>
          <button type="button" className="button button-small" onClick={end}>
            Beenden <kbd>Esc</kbd>
          </button>
        </div>
        <RoundStatus round={round} songsById={songsById} onUndo={undo} busy={busy} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Vergleichen"
        subtitle={
          <span>
            Welchen hörst du lieber? <span className="compare-purpose">Daraus entsteht eine Reihenfolge je Sternstufe.</span>
          </span>
        }
      />
      <ViewTabs
        label="Vergleichen oder Zwischenstand"
        tabs={[
          { label: 'Vergleichen', to: '/vergleichen', active: !standingsOpen },
          { label: 'Zwischenstand', to: STANDINGS_PATH, active: standingsOpen },
        ]}
      />
      {standingsOpen ? (
        <StandingsView
          filter={standingsFilter}
          onFilter={setStandingsFilter}
          onOpen={(song) => setEditing(song)}
          onHistory={openHistory}
        />
      ) : (
        <>
          {songs.data && songs.data.length > 0 && (
            <div className="compare-levels" onMouseDown={keepFocus}>
              <LevelChips
                label="Welche Songs vergleichen?"
                options={options}
                isChosen={(filter) => (filter === 'all' ? levels.length === 0 : levels.includes(filter))}
                onChoose={(filter) => chooseLevels(toggleLevel(levelsRef.current, filter, options))}
              />
            </div>
          )}
          {error !== null && pair !== undefined && <ErrorNote error={error} />}
          {content}
          {suggestions.length > 0 && (
            <SuggestionList
              entries={suggestions}
              songsById={songsById}
              onOpen={(song) => setEditing(song)}
              onHistory={openHistory}
            />
          )}
        </>
      )}
      {editing && <SongFormDialog song={editing} onClose={() => setEditing(null)} />}
      {history && <ComparisonHistoryDialog song={history} onClose={() => setHistory(null)} onEdited={syncRound} />}
    </>
  );
}

interface PairHintProps {
  pair: ComparisonPair;
  left: Song;
  right: Song;
  ranking: Map<number, SongRanking>;
  /** Kommen die Paare nur aus gewählten Stufen? */
  selected: boolean;
}

/** Worum es bei diesem Paar geht und ob man es schon einmal hatte */
function PairHint({ pair, left, right, ranking, selected }: PairHintProps) {
  return (
    <p className="compare-hint">
      {describePair(left, right, ranking)}
      {pair.repeated && (
        <span className="compare-repeated">
          Dieses Paar hattest du schon – neue gibt es {selected ? 'in dieser Auswahl' : 'gerade'} nicht mehr.
        </span>
      )}
    </p>
  );
}

interface CompareCardProps {
  song: Song;
  side: 'left' | 'right';
  disabled: boolean;
  onChoose: () => void;
}

/** Ein Song des Paars: Cover, Titel, Interpret und Reinhören. Ein Klick wählt ihn. */
function CompareCard({ song, side, disabled, onChoose }: CompareCardProps) {
  const [youtubeOpen, setYoutubeOpen] = useState(false);
  const label = `${song.title} von ${song.artist}`;
  const videoId = extractYoutubeId(song.youtubeUrl) ?? extractYoutubeId(song.youtubeMusicUrl);
  const canPreview = extractAppleTrackId(song.appleMusicUrl) !== null;
  const details = [song.album, song.releaseYear].filter(Boolean).join(' · ');
  return (
    <article className={`card compare-card compare-card-${side}`}>
      <button
        type="button"
        className="compare-choose"
        disabled={disabled}
        aria-label={`${label} lieber hören`}
        title={`Diesen lieber hören (${side === 'left' ? '←' : '→'})`}
        onClick={onChoose}
      >
        <Artwork url={song.artworkUrl} size={168} />
        <span className="compare-title">{song.title}</span>
        <span className="compare-artist">{song.artist}</span>
        {details && <span className="song-sub">{details}</span>}
      </button>
      <div className="compare-listen">
        {canPreview ? (
          <PreviewButton url={null} appleMusicUrl={song.appleMusicUrl} label={label} />
        ) : videoId ? (
          <button type="button" className="preview-button" aria-expanded={youtubeOpen} onClick={() => setYoutubeOpen((open) => !open)}>
            <Play size={16} aria-hidden />
            Video abspielen
          </button>
        ) : (
          <span className="muted">Keine Hörprobe</span>
        )}
      </div>
      {youtubeOpen && videoId && <YoutubeEmbed videoId={videoId} title={label} onClose={() => setYoutubeOpen(false)} />}
    </article>
  );
}

/** Stand der Runde und die letzte Antwort zum Zurücknehmen */
function RoundStatus({ round, songsById, onUndo, busy }: { round: Round; songsById: Map<number, Song>; onUndo: () => void; busy: boolean }) {
  const last = round.last;
  const lastText = (() => {
    if (!last) return null;
    const left = songsById.get(last.pair.leftSongId)?.title ?? 'links';
    const right = songsById.get(last.pair.rightSongId)?.title ?? 'rechts';
    if (last.comparison.result === 'equal') return `„${left}“ und „${right}“ gleich gern`;
    const [winner, loser] = last.comparison.result === 'left' ? [left, right] : [right, left];
    return `„${winner}“ lieber als „${loser}“`;
  })();
  return (
    <p className="compare-status" role="status">
      {round.answered.length === 0 && round.skipped.length === 0
        ? 'Tipp: Mit den Pfeiltasten geht es am schnellsten.'
        : `Diese Runde: ${formatCount(round.answered.length, 'Vergleich', 'Vergleiche')}${round.skipped.length > 0 ? `, ${round.skipped.length} übersprungen` : ''}`}
      {lastText && (
        <>
          {' · Zuletzt: '}
          {lastText}{' '}
          <button type="button" className="link-button compare-undo" disabled={busy} onClick={onUndo}>
            <Undo2 size={14} aria-hidden />
            Rückgängig
          </button>
        </>
      )}
    </p>
  );
}

interface RoundSummaryProps {
  round: Round;
  rankings: SongRanking[];
  comparisonCount: number | null;
  canContinue: boolean;
  onContinue: () => void;
  onUndo: (() => void) | null;
  busy: boolean;
}

/** Nach „Beenden“: was die Runde gebracht hat und wie weit die Reihenfolge je Stufe ist. */
function RoundSummary({ round, rankings, comparisonCount, canContinue, onContinue, onUndo, busy }: RoundSummaryProps) {
  const levels = levelProgress(rankings);
  return (
    <section className="card compare-summary" aria-labelledby="compare-summary-title">
      <h2 id="compare-summary-title">Runde beendet</h2>
      <p>
        {formatCount(round.answered.length, 'Vergleich', 'Vergleiche')}
        {round.skipped.length > 0 ? `, ${round.skipped.length} übersprungen` : ''}
        {comparisonCount !== null && ` · insgesamt ${formatCount(comparisonCount, 'Vergleich', 'Vergleiche')}`}
      </p>
      {levels.length > 0 && (
        <table className="table compare-progress">
          <thead>
            <tr>
              <th>Sterne</th>
              <th className="cell-number">Songs</th>
              <th className="cell-number">davon verglichen</th>
              <th className="cell-number">Vergleiche je Song</th>
            </tr>
          </thead>
          <tbody>
            {levels.map((level) => (
              <tr key={level.rating}>
                <td>
                  <Stars value={level.rating} />
                </td>
                <td className="cell-number">{level.songs}</td>
                <td className="cell-number">{level.compared}</td>
                <td className="cell-number">{formatDecimal(level.averageComparisons)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="field-hint">
        Für eine brauchbare Reihenfolge reichen etwa sechs Vergleiche je Song – bei 50 Songs einer Stufe rund 150 Antworten.
        Jüngere Vergleiche zählen mehr: Nach einem halben Jahr zählt ein Vergleich noch halb.
      </p>
      <div className="compare-summary-actions">
        {canContinue && (
          <button type="button" className="button button-primary" autoFocus onClick={onContinue}>
            Weiter vergleichen
          </button>
        )}
        {/* Auf dem Handy steht dieser Knopf weit unten, die Rangliste soll oben beginnen. */}
        <Link className="button" to={STANDINGS_PATH} onClick={() => window.scrollTo(0, 0)}>
          Zwischenstand ansehen
        </Link>
        {onUndo && (
          <button type="button" className="button" disabled={busy} onClick={onUndo}>
            <Undo2 size={16} aria-hidden />
            Letzte Antwort zurücknehmen
          </button>
        )}
        <Link className="button" to="/songs">
          Zur Songliste
        </Link>
      </div>
    </section>
  );
}

interface SuggestionListProps {
  entries: SongRanking[];
  songsById: Map<number, Song>;
  onOpen: (song: Song) => void;
  onHistory: (song: Song) => void;
}

/** Vorschläge für andere Sterne. Übernommen wird nur, was man selbst bestätigt. */
function SuggestionList({ entries, songsById, onOpen, onHistory }: SuggestionListProps) {
  const setRating = useSetRating();
  return (
    <section className="compare-suggestions" aria-labelledby="compare-suggestions-title">
      <h2 id="compare-suggestions-title">Vorschläge für andere Sterne</h2>
      <p className="field-hint">
        Einen Stern mehr schlägt die App vor, wenn ein Song nach mindestens {SUGGEST_AFTER} Vergleichen fast alle gewonnen hat
        oder die meisten gegen die nächsthöhere Stufe, im umgekehrten Fall einen weniger. Songs ohne Sterne bekommen nach{' '}
        {SUGGEST_AFTER} Vergleichen eine Stufe vorgeschlagen.
      </p>
      <ul className="note-list">
        {entries.map((entry) => {
          const song = songsById.get(entry.songId)!;
          const suggestion = entry.suggestion!;
          const pending = setRating.isPending && setRating.variables?.id === song.id;
          return (
            <li key={song.id} className="card note-row compare-suggestion">
              <Artwork url={song.artworkUrl} />
              <span className="note-text">
                <span className="note-title">
                  {song.title} <span className="muted">· {song.artist}</span>
                </span>
                <span className="song-sub">
                  {song.rating === null ? 'ohne Sterne' : `${song.rating} ★`} → {suggestion.rating} ★:{' '}
                  <button
                    type="button"
                    className="link-button"
                    title="Vergleiche ansehen und ändern"
                    onClick={() => onHistory(song)}
                  >
                    {describeSuggestion(suggestion, song.rating)}
                  </button>
                </span>
              </span>
              <span className="note-actions">
                <button
                  type="button"
                  className="button button-primary"
                  disabled={setRating.isPending}
                  onClick={() => setRating.mutate({ id: song.id, rating: suggestion.rating })}
                >
                  {pending ? 'Speichere …' : `Auf ${suggestion.rating} ★ setzen`}
                </button>
                <button type="button" className="button" onClick={() => onOpen(song)}>
                  Öffnen
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {setRating.isError && (
        <p className="form-error" role="alert">
          {errorMessage(setRating.error)}
        </p>
      )}
    </section>
  );
}
