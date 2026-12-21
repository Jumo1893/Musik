import { useState } from 'react';
import { Plus, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ConfirmDialog } from '../components/Modal.tsx';
import { Top5Header, Top5History, Top5Notice, Top5Steps } from '../components/Top5Parts.tsx';
import { Top5Ranking } from '../components/Top5Ranking.tsx';
import { EmptyState, ErrorNote, LoadingNote } from '../components/ui.tsx';
import { formatCount } from '../lib/format.ts';
import {
  addPeriods,
  inPeriod,
  latestWeekOf,
  parsePeriod,
  periodLabel,
  periodOfWeek,
  periodPath,
  weeksLabel,
  type PeriodKind,
} from '../lib/periods.ts';
import { describeMovement, movementOf, rankingOf, top5Path, type Top5Lists } from '../lib/top5.ts';
import {
  evaluatedLists,
  evaluateWeeks,
  MENTION_POINTS,
  periodTop5s,
  PLACE_POINTS,
  scoreDetails,
  scoreText,
  weeksInPeriod,
} from '../lib/top5Periods.ts';
import { weekLabel, weekStartOf } from '../lib/weeks.ts';
import { useById, useSaveTop5Period, useSongs, useTop5Periods, useTop5Weeks } from '../queries.ts';
import type { Song, Top5Period, Top5Week } from '../types.ts';

/** So viele Wochen nennt die Auswertung einzeln; darüber steht nur, wie viele es sind. */
const LISTED_WEEKS = 6;

/** Texte je Art, weil Monat, Quartal und Jahr verschiedene Artikel haben */
const TEXTS: Record<
  PeriodKind,
  { choose: string; previous: string; next: string; toCurrent: string; now: string; notStarted: string; unknown: string; plural: string }
> = {
  month: {
    choose: 'Monat wählen',
    previous: 'Voriger Monat',
    next: 'Nächster Monat',
    toCurrent: 'Zum aktuellen Monat',
    now: 'dieser Monat',
    notStarted: 'Dieser Monat hat noch nicht begonnen',
    unknown: 'Diesen Monat gibt es nicht',
    plural: 'Monate',
  },
  quarter: {
    choose: 'Quartal wählen',
    previous: 'Voriges Quartal',
    next: 'Nächstes Quartal',
    toCurrent: 'Zum aktuellen Quartal',
    now: 'dieses Quartal',
    notStarted: 'Dieses Quartal hat noch nicht begonnen',
    unknown: 'Dieses Quartal gibt es nicht',
    plural: 'Quartale',
  },
  year: {
    choose: 'Jahr wählen',
    previous: 'Voriges Jahr',
    next: 'Nächstes Jahr',
    toCurrent: 'Zum aktuellen Jahr',
    now: 'dieses Jahr',
    notStarted: 'Dieses Jahr hat noch nicht begonnen',
    unknown: 'Dieses Jahr gibt es nicht',
    plural: 'Jahre',
  },
};

/**
 * Top 5 für Monat, Quartal oder Jahr. Zuerst steht da, was die Wochen des Zeitraums ergeben; wer
 * etwas verschiebt, herausnimmt oder ergänzt, macht daraus seine eigene Liste, die ab dann gilt.
 */
export function Top5PeriodPage({ kind }: { kind: PeriodKind }) {
  const param = useParams().period;
  const currentWeek = weekStartOf(new Date());
  const current = periodOfWeek(kind, currentWeek);
  const weeks = useTop5Weeks();
  const periods = useTop5Periods();
  const songs = useSongs();

  const shown = param === undefined ? current : parsePeriod(kind, param);
  if (shown === null || shown > current) {
    return (
      <>
        <Top5Header active={kind} week={currentWeek} currentWeek={currentWeek} />
        <EmptyState title={shown === null ? TEXTS[kind].unknown : TEXTS[kind].notStarted}>
          <Link to={periodPath(kind, current, currentWeek)}>{TEXTS[kind].toCurrent}</Link>
        </EmptyState>
      </>
    );
  }

  let content;
  if (weeks.isPending || periods.isPending || songs.isPending) content = <LoadingNote label="Lade Top 5 …" />;
  else if (weeks.isError) content = <ErrorNote error={weeks.error} onRetry={() => void weeks.refetch()} />;
  else if (periods.isError) content = <ErrorNote error={periods.error} onRetry={() => void periods.refetch()} />;
  else if (songs.isError) content = <ErrorNote error={songs.error} onRetry={() => void songs.refetch()} />;
  else {
    content = (
      <PeriodView
        key={`${kind} ${shown}`}
        kind={kind}
        shown={shown}
        currentWeek={currentWeek}
        weeks={weeks.data}
        adjustments={periods.data}
        songs={songs.data}
      />
    );
  }

  return (
    <>
      <Top5Header active={kind} week={latestWeekOf(kind, shown, currentWeek)} currentWeek={currentWeek} />
      {content}
    </>
  );
}

interface PeriodViewProps {
  kind: PeriodKind;
  /** Erster Tag des Zeitraums */
  shown: string;
  currentWeek: string;
  /** Alle Wochen mit einer Wahl, die jüngste zuerst */
  weeks: Top5Week[];
  /** Von Hand angepasste Zeiträume aller Arten */
  adjustments: Top5Period[];
  songs: Song[];
}

function PeriodView({ kind, shown, currentWeek, weeks, adjustments, songs }: PeriodViewProps) {
  const texts = TEXTS[kind];
  const save = useSaveTop5Period();
  const songsById = useById(songs);
  const [confirmReset, setConfirmReset] = useState(false);

  const current = periodOfWeek(kind, currentWeek);
  const isCurrent = shown === current;
  const label = periodLabel(kind, shown);

  // Was die Wochen ergeben. Eben gelöschte Songs fallen heraus, bis die Listen neu geladen sind.
  const ownWeeks = weeksInPeriod(kind, shown, weeks);
  const scores = evaluateWeeks(ownWeeks).filter((score) => songsById.has(score.songId));
  const scoreBySong = new Map(scores.map((score) => [score.songId, score]));
  const evaluated = evaluatedLists(scores);

  const adjusted = adjustments.find((entry) => entry.kind === kind && entry.start === shown);
  const lists: Top5Lists = adjusted
    ? { top: adjusted.top.filter((id) => songsById.has(id)), mentions: adjusted.mentions.filter((id) => songsById.has(id)) }
    : evaluated;
  const empty = rankingOf(lists).length === 0;

  const all = periodTop5s(kind, weeks, adjustments);
  const earlier = all.filter((entry) => entry.start < shown);
  const previous = earlier[0] ?? null;

  function update(next: Top5Lists) {
    save.mutate({ kind, start: shown, top: next.top, mentions: next.mentions });
  }

  // Die Hinweise wechseln an derselben Stelle: Mit der ersten Änderung soll die Liste nicht verrutschen.
  const counted = ownWeeks.length > 0 && <CountedWeeks weeks={ownWeeks} currentWeek={currentWeek} />;
  const reset = (
    <button type="button" className="link-button" onClick={() => setConfirmReset(true)}>
      {counted ? 'Zurück zur Auswertung' : 'Liste leeren'}
    </button>
  );

  return (
    <div className="top5-layout">
      <div className="top5-main">
        <Top5Steps
          name={texts.choose}
          title={label}
          now={isCurrent ? texts.now : null}
          detail={weeksLabel(kind, shown)}
          previous={{
            to: periodPath(kind, addPeriods(kind, shown, -1), currentWeek),
            label: periodLabel(kind, addPeriods(kind, shown, -1), shown),
            hint: texts.previous,
          }}
          next={
            isCurrent
              ? null
              : {
                  to: periodPath(kind, addPeriods(kind, shown, 1), currentWeek),
                  label: periodLabel(kind, addPeriods(kind, shown, 1), shown),
                  hint: texts.next,
                }
          }
          current={isCurrent ? null : { to: periodPath(kind, current, currentWeek), label: texts.toCurrent }}
        />

        {save.isError && <ErrorNote error={save.error} />}

        <Top5Ranking
          songs={songs}
          songsById={songsById}
          lists={lists}
          badge={adjusted ? adjustedBadge(ownWeeks.length) : null}
          hint={
            <>
              {adjusted ? (
                <span className="field-hint">
                  {counted ? (
                    <>
                      Von Hand angepasst; neue oder geänderte Wochen wirken sich hier nicht mehr aus. {reset}. Punkte aus{' '}
                      {counted}.
                    </>
                  ) : (
                    <>
                      Von Hand gewählt; {inPeriod(kind, shown)} gibt es keine Top 5 der Woche. {reset}.
                    </>
                  )}
                </span>
              ) : (
                counted && (
                  <span className="field-hint">
                    Ausgewertet aus {counted}: Platz 1 bringt {PLACE_POINTS[0]} Punkte, dann {PLACE_POINTS.slice(1, -1).join(', ')}{' '}
                    und {PLACE_POINTS.at(-1)}, eine Honorable Mention {MENTION_POINTS}. Änderst du etwas, gilt ab dann deine Liste.
                  </span>
                )
              )}
              {previous && !empty && (
                <span className="field-hint">Veränderung gegenüber {periodLabel(kind, previous.start)}</span>
              )}
            </>
          }
          intro={(pick) =>
            empty && (
              <Top5Notice
                icon={<Trophy size={22} />}
                title={`${upperFirst(inPeriod(kind, shown))} gibt es noch keine Top 5 der Woche`}
                actions={
                  <button type="button" className="button button-primary" onClick={pick}>
                    <Plus size={16} aria-hidden />
                    Songs wählen
                  </button>
                }
              >
                Sobald du welche wählst, steht hier die Auswertung. Du kannst die Liste auch von Hand zusammenstellen.
              </Top5Notice>
            )
          }
          movementOf={(songId) => {
            const movement = movementOf(songId, lists, earlier);
            return movement && describeMovement(movement, inPeriod(kind, previous!.start));
          }}
          noteOf={(songId) => {
            const score = scoreBySong.get(songId);
            if (score) return { text: scoreText(score), title: scoreDetails(score) };
            if (!counted) return null;
            return { text: 'von Hand ergänzt', title: `${upperFirst(inPeriod(kind, shown))} in keiner Top 5 der Woche` };
          }}
          suggestions={scores.map((score) => ({ songId: score.songId, hint: scoreText(score) }))}
          suggestedBy={scores.length > 0 ? 'die Songs aus den Wochen nach Punkten' : null}
          onChange={update}
        />

        {adjusted && counted && (
          <p className="field-hint top5-evaluated">
            Die Auswertung der Wochen ergibt zurzeit{' '}
            {evaluated.top.join() === lists.top.join()
              ? 'dieselben Top 5'
              : evaluated.top.map((id, index) => `${index + 1}. ${songsById.get(id)!.title}`).join(', ')}
            .
          </p>
        )}
      </div>

      <Top5History
        entries={all
          .filter((entry) => entry.start !== shown)
          .map((entry) => ({
            key: entry.start,
            to: periodPath(kind, entry.start, currentWeek),
            label: periodLabel(kind, entry.start),
            detail: entry.adjusted ? adjustedBadge(entry.weekCount) : `aus ${formatCount(entry.weekCount, 'Woche', 'Wochen')}`,
            lists: entry,
          }))}
        songsById={songsById}
        empty={`Hier stehen später die Top 5 der anderen ${texts.plural}.`}
        plural={texts.plural}
      />

      {confirmReset && (
        <ConfirmDialog
          title={ownWeeks.length > 0 ? 'Zurück zur Auswertung?' : 'Liste leeren?'}
          confirmLabel={ownWeeks.length > 0 ? 'Zurücksetzen' : 'Leeren'}
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            update({ top: [], mentions: [] });
            setConfirmReset(false);
          }}
        >
          {ownWeeks.length > 0
            ? `Deine Anpassungen für ${label} gehen verloren; danach gilt wieder, was die Wochen ergeben.`
            : `Deine Liste für ${label} wird entfernt.`}{' '}
          Die Songs bleiben in deiner Bibliothek.
        </ConfirmDialog>
      )}
    </div>
  );
}

/** Eine eigene Liste ersetzt entweder die Auswertung, oder es gab gar keine Wochen auszuwerten. */
function adjustedBadge(weekCount: number): string {
  return weekCount > 0 ? 'angepasst' : 'von Hand';
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** „2 Wochen (KW 51, KW 52)“, die älteste zuerst und mit Link; sind es viele, nur ihre Zahl */
function CountedWeeks({ weeks, currentWeek }: { weeks: Top5Week[]; currentWeek: string }) {
  const count = formatCount(weeks.length, 'Woche', 'Wochen');
  if (weeks.length > LISTED_WEEKS) return <>{count}</>;
  return (
    <>
      {count} (
      {[...weeks].reverse().map((week, index) => (
        <span key={week.weekStart}>
          {index > 0 && ', '}
          <Link to={top5Path(week.weekStart, currentWeek)}>{weekLabel(week.weekStart, currentWeek)}</Link>
        </span>
      ))}
      )
    </>
  );
}
