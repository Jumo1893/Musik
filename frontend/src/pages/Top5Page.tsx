import { useState } from 'react';
import { CopyPlus, Plus, Trash2, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ConfirmDialog } from '../components/Modal.tsx';
import { Top5Header, Top5History, Top5Notice, Top5Steps } from '../components/Top5Parts.tsx';
import { Top5Ranking } from '../components/Top5Ranking.tsx';
import { EmptyState, ErrorNote, LoadingNote } from '../components/ui.tsx';
import {
  describeMovement,
  movementOf,
  rankingOf,
  splitRanking,
  suggestFrom,
  top5Path,
  weeksInTop,
  type Top5Lists,
} from '../lib/top5.ts';
import { addWeeks, formatWeekRange, formatWeekRangeShort, isWeekStart, weekLabel, weekStartOf } from '../lib/weeks.ts';
import { useById, useSaveTop5Week, useSongs, useTop5Weeks } from '../queries.ts';
import type { Song, Top5Week } from '../types.ts';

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

  if (param !== undefined && (!isWeekStart(param) || param > currentWeek)) {
    return (
      <>
        <Top5Header active="week" week={currentWeek} currentWeek={currentWeek} />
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
      <Top5Header active="week" week={shown} currentWeek={currentWeek} />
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
  const [confirmClear, setConfirmClear] = useState(false);

  const stored = weeks.find((week) => week.weekStart === shown);
  // Eben gelöschte Songs fallen heraus, bis die Liste neu geladen ist.
  const lists: Top5Lists = {
    top: (stored?.top ?? []).filter((id) => songsById.has(id)),
    mentions: (stored?.mentions ?? []).filter((id) => songsById.has(id)),
  };
  const empty = rankingOf(lists).length === 0;
  const earlier = weeks.filter((week) => week.weekStart < shown);
  const previous = earlier[0] ?? null;
  const previousLabel = previous ? weekLabel(previous.weekStart, currentWeek) : null;
  const isCurrent = shown === currentWeek;
  const label = weekLabel(shown, currentWeek);
  // Die angezeigte Woche zählt so mit, wie sie gerade dasteht.
  const countedWeeks = [...earlier, { weekStart: shown, ...lists }];

  function update(next: Top5Lists) {
    save.mutate({ weekStart: shown, top: next.top, mentions: next.mentions });
  }

  function copyPrevious() {
    if (!previous) return;
    update(splitRanking(rankingOf(previous).filter((id) => songsById.has(id))));
  }

  return (
    <div className="top5-layout">
      <div className="top5-main">
        <Top5Steps
          name="Woche wählen"
          title={label}
          now={isCurrent ? 'diese Woche' : null}
          detail={formatWeekRange(shown)}
          previous={{
            to: top5Path(addWeeks(shown, -1), currentWeek),
            label: weekLabel(addWeeks(shown, -1), currentWeek),
            hint: 'Vorige Woche',
          }}
          next={
            isCurrent
              ? null
              : {
                  to: top5Path(addWeeks(shown, 1), currentWeek),
                  label: weekLabel(addWeeks(shown, 1), currentWeek),
                  hint: 'Nächste Woche',
                }
          }
          current={isCurrent ? null : { to: '/top5', label: 'Zur aktuellen Woche' }}
        />

        {save.isError && <ErrorNote error={save.error} />}

        <Top5Ranking
          songs={songs}
          songsById={songsById}
          lists={lists}
          hint={previousLabel && !empty && <span className="field-hint">Veränderung gegenüber {previousLabel}</span>}
          intro={(pick) =>
            empty && (
              <Top5Notice
                icon={<Trophy size={22} />}
                title={isCurrent ? 'Neue Woche, neue Top 5' : `Für ${label} hast du noch keine Top 5 gewählt`}
                actions={
                  <>
                    {previous && (
                      <button type="button" className="button" disabled={save.isPending} onClick={copyPrevious}>
                        <CopyPlus size={16} aria-hidden />
                        Aus {previousLabel} übernehmen
                      </button>
                    )}
                    <button type="button" className="button button-primary" onClick={pick}>
                      <Plus size={16} aria-hidden />
                      Songs wählen
                    </button>
                  </>
                }
              >
                Welche fünf Songs {isCurrent ? 'begleiten dich diese Woche' : 'haben dich in dieser Woche begleitet'}? Wähle
                sie in deiner Reihenfolge{previous ? ` oder fang mit der Liste aus ${previousLabel} an und pass sie an` : ''}.
              </Top5Notice>
            )
          }
          movementOf={(songId) => {
            const movement = movementOf(songId, lists, earlier);
            return movement && describeMovement(movement, `in ${previousLabel}`);
          }}
          noteOf={(songId) => {
            const count = lists.top.includes(songId) ? weeksInTop(songId, countedWeeks, shown) : 0;
            return count >= 2 ? { text: `${count} Wochen dabei`, title: `${count} Wochen in den Top 5` } : null;
          }}
          suggestions={previous && previousLabel ? suggestFrom(previous, previousLabel) : []}
          suggestedBy={previousLabel && `die Songs aus ${previousLabel}`}
          onChange={update}
        />

        {!empty && (
          <div className="top5-actions">
            <button type="button" className="button button-danger-quiet" onClick={() => setConfirmClear(true)}>
              <Trash2 size={16} aria-hidden />
              Woche leeren
            </button>
          </div>
        )}
      </div>

      <Top5History
        entries={weeks
          .filter((week) => week.weekStart !== shown)
          .map((week) => ({
            key: week.weekStart,
            to: top5Path(week.weekStart, currentWeek),
            label: weekLabel(week.weekStart, currentWeek),
            detail: week.weekStart === currentWeek ? 'diese Woche' : formatWeekRangeShort(week.weekStart),
            lists: week,
          }))}
        songsById={songsById}
        empty="Hier stehen später deine Top 5 der anderen Wochen."
        plural="Wochen"
      />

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
