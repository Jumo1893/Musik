// Teile, die sich die Seiten der Top 5 teilen: Kopf mit der Wahl zwischen Woche, Monat, Quartal und
// Jahr, das Blättern zum Zeitraum davor und danach, die Startkarte und der Verlauf.

import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { PERIOD_KINDS, periodOfWeek, periodPath, type PeriodKind } from '../lib/periods.ts';
import { top5Path, type Top5Lists } from '../lib/top5.ts';
import type { Song } from '../types.ts';
import { Artwork, PageHeader } from './ui.tsx';

/** So viele andere Zeiträume zeigt der Verlauf, bevor er sich aufklappen lässt. */
const HISTORY_PREVIEW = 6;

const PERIOD_NAMES: Record<PeriodKind, string> = { month: 'Monat', quarter: 'Quartal', year: 'Jahr' };

interface Top5HeaderProps {
  active: 'week' | PeriodKind;
  /** Hält beim Umschalten die Stelle: Von KW 47 geht es zum November und zurück. */
  week: string;
  currentWeek: string;
}

/** Überschrift der Seite und die Wahl zwischen Woche, Monat, Quartal und Jahr */
export function Top5Header({ active, week, currentWeek }: Top5HeaderProps) {
  const tabs = [
    { key: 'week', label: 'Woche', to: top5Path(week, currentWeek) },
    ...PERIOD_KINDS.map((kind) => ({
      key: kind,
      label: PERIOD_NAMES[kind],
      to: periodPath(kind, periodOfWeek(kind, week), currentWeek),
    })),
  ];
  return (
    <>
      <PageHeader
        title="Top 5"
        subtitle="Jede Woche deine fünf Lieblingssongs in deiner Reihenfolge, dazu Honorable Mentions. Daraus entstehen die Top 5 für Monat, Quartal und Jahr."
      />
      <nav className="top5-kinds" aria-label="Woche, Monat, Quartal oder Jahr">
        {tabs.map(({ key, label, to }) => (
          <Link key={key} to={to} aria-current={key === active ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

interface Step {
  to: string;
  /** „KW 47“, „November“ */
  label: string;
  /** Für Screenreader: „Vorige Woche“ */
  hint: string;
}

interface Top5StepsProps {
  /** Für Screenreader: „Woche wählen“ */
  name: string;
  title: string;
  /** Abzeichen am laufenden Zeitraum, etwa „diese Woche“; sonst null */
  now: string | null;
  detail: string;
  previous: Step;
  /** null: Danach hat noch nichts begonnen. */
  next: Step | null;
  /** Zurück zum laufenden Zeitraum; null, wenn er schon zu sehen ist */
  current: { to: string; label: string } | null;
}

/** Blättern: der Zeitraum davor, der gezeigte, der danach */
export function Top5Steps({ name, title, now, detail, previous, next, current }: Top5StepsProps) {
  return (
    <nav className="top5-week-nav" aria-label={name}>
      <Link className="button top5-week-step" to={previous.to}>
        <ChevronLeft size={16} aria-hidden />
        <StepLabel step={previous} />
      </Link>
      <div className="top5-week-title">
        <h2>
          {title}
          {now && <span className="top5-badge">{now}</span>}
        </h2>
        <span className="song-sub">
          {detail}
          {current && (
            <>
              {' · '}
              <Link to={current.to}>{current.label}</Link>
            </>
          )}
        </span>
      </div>
      {next ? (
        <Link className="button top5-week-step" to={next.to}>
          <StepLabel step={next} />
          <ChevronRight size={16} aria-hidden />
        </Link>
      ) : (
        <span className="top5-week-step" aria-hidden />
      )}
    </nav>
  );
}

function StepLabel({ step }: { step: Step }) {
  return (
    <span className="top5-week-step-label">
      <span className="visually-hidden">{step.hint}: </span>
      {step.label}
    </span>
  );
}

interface Top5NoticeProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}

/** Startkarte über den freien Plätzen einer leeren Woche oder eines leeren Zeitraums */
export function Top5Notice({ icon, title, children, actions }: Top5NoticeProps) {
  return (
    <div className="top5-start">
      <span className="top5-start-icon" aria-hidden>
        {icon}
      </span>
      <div className="top5-start-text">
        <strong>{title}</strong>
        <span className="field-hint">{children}</span>
      </div>
      <div className="top5-start-actions">{actions}</div>
    </div>
  );
}

export interface HistoryEntry {
  key: string;
  to: string;
  /** „KW 47“, „November 2026“ */
  label: string;
  /** „16.–22.11.“, „aus 4 Wochen“ */
  detail: string;
  lists: Top5Lists;
}

interface Top5HistoryProps {
  /** Die anderen Wochen bzw. Zeiträume, der jüngste zuerst */
  entries: HistoryEntry[];
  songsById: Map<number, Song>;
  /** Steht da, solange es keine anderen gibt */
  empty: string;
  /** „Wochen“, „Monate“ */
  plural: string;
}

/** Die Top 5 der anderen Wochen, Monate … zum Nachsehen und Öffnen */
export function Top5History({ entries, songsById, empty, plural }: Top5HistoryProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? entries : entries.slice(0, HISTORY_PREVIEW);
  return (
    <section className="top5-history" aria-labelledby="top5-history-title">
      <h2 id="top5-history-title">Verlauf</h2>
      {entries.length === 0 ? (
        <p className="field-hint">{empty}</p>
      ) : (
        <ul className="top5-history-grid">
          {visible.map(({ key, to, label, detail, lists }) => (
            <li key={key} className="card top5-history-card">
              <Link className="top5-history-head" to={to}>
                <strong>{label}</strong>
                <span className="song-sub">{detail}</span>
              </Link>
              <ol className="top5-history-list">
                {lists.top.map((songId, index) => {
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
              {lists.mentions.length > 0 && (
                <p className="song-sub top5-history-mentions">
                  + {lists.mentions.length === 1 ? 'eine Honorable Mention' : `${lists.mentions.length} Honorable Mentions`}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {entries.length > visible.length && (
        <button type="button" className="button" onClick={() => setShowAll(true)}>
          Alle {entries.length} {plural} anzeigen
        </button>
      )}
    </section>
  );
}
