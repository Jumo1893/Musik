import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, CopyPlus, Plus, Trash2, Trophy, X } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ConfirmDialog } from '../components/Modal.tsx';
import { SongPreviewButton, SongPreviewVideo } from '../components/PreviewPlayer.tsx';
import { Top5PickerDialog } from '../components/Top5PickerDialog.tsx';
import { Artwork, EmptyState, ErrorNote, LoadingNote, PageHeader } from '../components/ui.tsx';
import { previewSourceOf } from '../lib/links.ts';
import { stopPreview, stopPreviewOf } from '../lib/preview.ts';
import {
  describeMovement,
  hasRoom,
  insertSong,
  movementOf,
  moveSong,
  rankingOf,
  removeSong,
  shownTarget,
  splitRanking,
  targetIndex,
  top5Path,
  TOP5_SIZE,
  weeksInTop,
  type MovementText,
  type Top5Lists,
  type Top5Target,
} from '../lib/top5.ts';
import { addWeeks, formatWeekRange, formatWeekRangeShort, isWeekStart, weekLabel, weekStartOf } from '../lib/weeks.ts';
import { useById, useRankingBySong, useSaveTop5Week, useSongs, useTop5Weeks } from '../queries.ts';
import type { Song, Top5Week } from '../types.ts';

/** So viele andere Wochen zeigt der Verlauf, bevor er sich aufklappen lässt. */
const HISTORY_PREVIEW = 6;

/**
 * Top 5 der Woche: jede Woche die fünf Lieblingssongs in einer Reihenfolge, dazu Honorable
 * Mentions für die, die es knapp nicht geschafft haben. Pfeile zeigen, wie sich ein Song gegenüber
 * der Woche davor bewegt hat.
 */
export function Top5Page() {
  const param = useParams().week;
  const currentWeek = weekStartOf(new Date());
  const weeks = useTop5Weeks();
  const songs = useSongs();

  const header = (
    <PageHeader
      title="Top 5"
      subtitle="Jede Woche deine fünf Lieblingssongs in deiner Reihenfolge – dazu Honorable Mentions für die, die es knapp nicht geschafft haben."
    />
  );

  if (param !== undefined && (!isWeekStart(param) || param > currentWeek)) {
    return (
      <>
        {header}
        <EmptyState title={isWeekStart(param) ? 'Diese Woche hat noch nicht begonnen' : 'Diese Woche gibt es nicht'}>
          <Link to="/top5">Zur aktuellen Woche</Link>
        </EmptyState>
      </>
    );
  }
  const shown = param ?? currentWeek;

  let content;
  if (weeks.isPending || songs.isPending) content = <LoadingNote label="Lade Top 5 …" />;
  else if (weeks.isError) content = <ErrorNote error={weeks.error} onRetry={() => void weeks.refetch()} />;
  else if (songs.isError) content = <ErrorNote error={songs.error} onRetry={() => void songs.refetch()} />;
  else content = <WeekView key={shown} shown={shown} currentWeek={currentWeek} weeks={weeks.data} songs={songs.data} />;

  return (
    <>
      {header}
      {content}
    </>
  );
}

interface WeekViewProps {
  shown: string;
  currentWeek: string;
  /** Alle Wochen mit einer Wahl, die jüngste zuerst */
  weeks: Top5Week[];
  songs: Song[];
}

function WeekView({ shown, currentWeek, weeks, songs }: WeekViewProps) {
  const save = useSaveTop5Week();
  const songsById = useById(songs);
  const rankings = useRankingBySong();
  const [picking, setPicking] = useState<Top5Target | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // Die Hörprobe endet beim Wechsel der Woche und beim Verlassen der Seite.
  useEffect(() => stopPreview, []);

  const stored = weeks.find((week) => week.weekStart === shown);
  // Eben gelöschte Songs fallen heraus, bis die Liste neu geladen ist.
  const lists: Top5Lists = {
    top: (stored?.top ?? []).filter((id) => songsById.has(id)),
    mentions: (stored?.mentions ?? []).filter((id) => songsById.has(id)),
  };
  const ranking = rankingOf(lists);
  const earlier = weeks.filter((week) => week.weekStart < shown);
  const previous = earlier[0] ?? null;
  const previousLabel = previous ? weekLabel(previous.weekStart, currentWeek) : null;
  const isCurrent = shown === currentWeek;
  const label = weekLabel(shown, currentWeek);

  function update(next: Top5Lists) {
    save.mutate({ weekStart: shown, top: next.top, mentions: next.mentions });
  }

  function add(songId: number, target: Top5Target) {
    update(insertSong(lists, songId, targetIndex(lists, target)));
  }

  function copyPrevious() {
    if (!previous) return;
    update(splitRanking(rankingOf(previous).filter((id) => songsById.has(id))));
  }

  function movementText(songId: number): MovementText | null {
    const movement = movementOf(songId, lists, earlier);
    return movement && previousLabel ? describeMovement(movement, previousLabel) : null;
  }

  // Die angezeigte Woche zählt so mit, wie sie gerade dasteht.
  const countedWeeks = [...earlier, { weekStart: shown, ...lists }];

  function rowFor(songId: number) {
    const song = songsById.get(songId)!;
    // Stelle in der Rangliste: Die Pfeile tauschen mit dem Nachbarn, ab Stelle 5 beginnen die Honorable Mentions.
    const index = ranking.indexOf(songId);
    const place = lists.top.indexOf(songId);
    return (
      <RankRow
        key={songId}
        song={song}
        place={place >= 0 ? place + 1 : null}
        movement={movementText(songId)}
        weekCount={place >= 0 ? weeksInTop(songId, countedWeeks, shown) : 0}
        upLabel={index === 0 ? null : index === TOP5_SIZE ? 'In die Top 5' : 'Nach oben'}
        downLabel={index === ranking.length - 1 ? null : index === TOP5_SIZE - 1 ? 'Zu den Honorable Mentions' : 'Nach unten'}
        onUp={() => update(moveSong(lists, songId, -1))}
        onDown={() => update(moveSong(lists, songId, 1))}
        onRemove={() => {
          stopPreviewOf(previewSourceOf(song));
          update(removeSong(lists, songId));
        }}
      />
    );
  }

  const empty = ranking.length === 0;
  const room = hasRoom(lists);
  const others = weeks.filter((week) => week.weekStart !== shown);

  return (
    <div className="top5-layout">
      <div className="top5-main">
        <nav className="top5-week-nav" aria-label="Woche wählen">
          <Link className="button top5-week-step" to={top5Path(addWeeks(shown, -1), currentWeek)}>
            <ChevronLeft size={16} aria-hidden />
            <span className="top5-week-step-label">
              <span className="visually-hidden">Vorige Woche: </span>
              {weekLabel(addWeeks(shown, -1), currentWeek)}
            </span>
          </Link>
          <div className="top5-week-title">
            <h2>
              {label}
              {isCurrent && <span className="top5-week-now">diese Woche</span>}
            </h2>
            <span className="song-sub">
              {formatWeekRange(shown)}
              {!isCurrent && (
                <>
                  {' · '}
                  <Link to="/top5">Zur aktuellen Woche</Link>
                </>
              )}
            </span>
          </div>
          {isCurrent ? (
            <span className="top5-week-step" aria-hidden />
          ) : (
            <Link className="button top5-week-step" to={top5Path(addWeeks(shown, 1), currentWeek)}>
              <span className="top5-week-step-label">
                <span className="visually-hidden">Nächste Woche: </span>
                {weekLabel(addWeeks(shown, 1), currentWeek)}
              </span>
              <ChevronRight size={16} aria-hidden />
            </Link>
          )}
        </nav>

        {save.isError && <ErrorNote error={save.error} />}

        <section className="card top5-card" aria-labelledby="top5-title">
          <div className="top5-card-header">
            <h2 id="top5-title">Deine Top 5</h2>
            {previousLabel && !empty && <span className="field-hint">Veränderung gegenüber {previousLabel}</span>}
          </div>

          {empty && (
            <div className="top5-start">
              <span className="top5-start-icon" aria-hidden>
                <Trophy size={22} />
              </span>
              <div className="top5-start-text">
                <strong>{isCurrent ? 'Neue Woche, neue Top 5' : `Für ${label} hast du noch keine Top 5 gewählt`}</strong>
                <span className="field-hint">
                  Welche fünf Songs {isCurrent ? 'begleiten dich diese Woche' : 'haben dich in dieser Woche begleitet'}? Wähle
                  sie in deiner Reihenfolge{previous ? ` oder fang mit der Liste aus ${previousLabel} an und pass sie an` : ''}.
                </span>
              </div>
              <div className="top5-start-actions">
                {previous && (
                  <button type="button" className="button" disabled={save.isPending} onClick={copyPrevious}>
                    <CopyPlus size={16} aria-hidden />
                    Aus {previousLabel} übernehmen
                  </button>
                )}
                <button type="button" className="button button-primary" onClick={() => setPicking(0)}>
                  <Plus size={16} aria-hidden />
                  Songs wählen
                </button>
              </div>
            </div>
          )}

          <ol className="top5-list">
            {Array.from({ length: TOP5_SIZE }, (_, index) => {
              const songId = lists.top[index];
              if (songId !== undefined) return rowFor(songId);
              const firstFree = index === lists.top.length;
              return (
                <li key={`frei-${index}`} className="top5-row top5-row-free">
                  <span className="top5-place">
                    <span className="top5-place-number">{index + 1}</span>
                  </span>
                  <span className="top5-free-cover" aria-hidden />
                  <span className="top5-text muted">frei</span>
                  {firstFree && !empty && (
                    <button type="button" className="button button-small" onClick={() => setPicking(index)}>
                      <Plus size={14} aria-hidden />
                      Song wählen
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card top5-card top5-mentions" aria-labelledby="top5-mentions-title">
          <div className="top5-card-header">
            <h2 id="top5-mentions-title">Honorable Mentions</h2>
            <span className="field-hint">
              Knapp nicht in den Top 5. Rutscht ein Song von Platz 5, landet er hier; wird oben ein Platz frei, rückt der erste
              nach.
            </span>
          </div>
          {lists.mentions.length > 0 && <ul className="top5-list">{lists.mentions.map(rowFor)}</ul>}
          {lists.top.length < TOP5_SIZE ? (
            <p className="field-hint top5-mentions-note">Sobald alle fünf Plätze vergeben sind, kommen weitere Songs hierher.</p>
          ) : room ? (
            <button type="button" className="button top5-add-mention" onClick={() => setPicking('mention')}>
              <Plus size={16} aria-hidden />
              Honorable Mention hinzufügen
            </button>
          ) : (
            <p className="field-hint top5-mentions-note">Mehr als zehn Honorable Mentions gehen nicht – nimm erst eine heraus.</p>
          )}
        </section>

        {!empty && (
          <div className="top5-actions">
            <button type="button" className="button button-danger-quiet" onClick={() => setConfirmClear(true)}>
              <Trash2 size={16} aria-hidden />
              Woche leeren
            </button>
          </div>
        )}
      </div>

      <History weeks={others} songsById={songsById} currentWeek={currentWeek} />

      {picking !== null && (
        <Top5PickerDialog
          songs={songs}
          lists={lists}
          previous={previous}
          previousLabel={previousLabel}
          rankings={rankings}
          initialTarget={shownTarget(lists, picking)}
          onAdd={add}
          onClose={() => setPicking(null)}
        />
      )}

      {confirmClear && (
        <ConfirmDialog
          title={`Top 5 für ${label} leeren?`}
          confirmLabel="Leeren"
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            update({ top: [], mentions: [] });
            setConfirmClear(false);
          }}
        >
          Die Plätze und Honorable Mentions dieser Woche werden entfernt. Die Songs bleiben in deiner Bibliothek.
        </ConfirmDialog>
      )}
    </div>
  );
}

interface RankRowProps {
  song: Song;
  /** Platz 1 bis 5; null bei Honorable Mentions */
  place: number | null;
  movement: MovementText | null;
  /** In so vielen Wochen stand der Song bisher in den Top 5, diese eingeschlossen; genannt ab zwei */
  weekCount: number;
  /** Beschriftung der Pfeile; null, wenn es in diese Richtung nicht weitergeht */
  upLabel: string | null;
  downLabel: string | null;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}

/** Ein Song der Rangliste: Platz, Bewegung, Cover, Reinhören und Knöpfe zum Verschieben */
function RankRow({ song, place, movement, weekCount, upLabel, downLabel, onUp, onDown, onRemove }: RankRowProps) {
  return (
    <li className={`top5-row ${place === 1 ? 'top5-row-first' : ''} ${place === null ? 'top5-row-mention' : ''}`}>
      <span className="top5-place">
        {place !== null && <span className="top5-place-number">{place}</span>}
        {movement && (
          <span className={`top5-move top5-move-${movement.tone}`} title={movement.label}>
            <span aria-hidden>{movement.badge}</span>
            <span className="visually-hidden">{movement.label}</span>
          </span>
        )}
      </span>
      <Artwork url={song.artworkUrl} size={place === null ? 40 : 48} />
      <span className="top5-text">
        <span className="top5-title" title={song.title}>
          {song.title}
        </span>
        <span className="song-sub">{song.artist}</span>
        {weekCount >= 2 && (
          <span className="top5-note" title={`${weekCount} Wochen in den Top 5`}>
            {weekCount} Wochen dabei
          </span>
        )}
      </span>
      <SongPreviewButton song={song} />
      <span className="row-actions">
        <button
          type="button"
          className="icon-button"
          aria-label={`${song.title}: ${upLabel ?? 'Nach oben'}`}
          title={upLabel ?? undefined}
          disabled={upLabel === null}
          onClick={onUp}
        >
          <ArrowUp size={16} aria-hidden />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={`${song.title}: ${downLabel ?? 'Nach unten'}`}
          title={downLabel ?? undefined}
          disabled={downLabel === null}
          onClick={onDown}
        >
          <ArrowDown size={16} aria-hidden />
        </button>
        <button type="button" className="icon-button" aria-label={`${song.title} herausnehmen`} title="Herausnehmen" onClick={onRemove}>
          <X size={16} aria-hidden />
        </button>
      </span>
      <SongPreviewVideo song={song} />
    </li>
  );
}

interface HistoryProps {
  /** Die anderen Wochen mit einer Wahl, die jüngste zuerst */
  weeks: Top5Week[];
  songsById: Map<number, Song>;
  currentWeek: string;
}

/** Die Top 5 der anderen Wochen, zum Nachsehen und Öffnen */
function History({ weeks, songsById, currentWeek }: HistoryProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? weeks : weeks.slice(0, HISTORY_PREVIEW);
  return (
    <section className="top5-history" aria-labelledby="top5-history-title">
      <h2 id="top5-history-title">Verlauf</h2>
      {weeks.length === 0 ? (
        <p className="field-hint">Hier stehen später deine Top 5 der anderen Wochen.</p>
      ) : (
        <ul className="top5-history-grid">
          {visible.map((week) => (
            <li key={week.weekStart} className="card top5-history-card">
              <Link className="top5-history-head" to={top5Path(week.weekStart, currentWeek)}>
                <strong>{weekLabel(week.weekStart, currentWeek)}</strong>
                <span className="song-sub">
                  {week.weekStart === currentWeek ? 'diese Woche' : formatWeekRangeShort(week.weekStart)}
                </span>
              </Link>
              <ol className="top5-history-list">
                {week.top.map((songId, index) => {
                  const song = songsById.get(songId);
                  if (!song) return null;
                  return (
                    <li key={songId}>
                      <span className="top5-history-place">{index + 1}</span>
                      <Artwork url={song.artworkUrl} size={28} />
                      <span className="top5-history-text">
                        <span className="top5-history-title">{song.title}</span>
                        <span className="song-sub">{song.artist}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
              {week.mentions.length > 0 && (
                <p className="song-sub top5-history-mentions">
                  + {week.mentions.length === 1 ? 'eine Honorable Mention' : `${week.mentions.length} Honorable Mentions`}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {weeks.length > visible.length && (
        <button type="button" className="button" onClick={() => setShowAll(true)}>
          Alle {weeks.length} Wochen anzeigen
        </button>
      )}
    </section>
  );
}
