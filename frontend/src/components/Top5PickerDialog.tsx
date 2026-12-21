import { useEffect, useId, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { stopPreview } from '../lib/preview.ts';
import {
  hasRoom,
  nextTarget,
  pickerEntries,
  rankingOf,
  shownTarget,
  TOP5_SIZE,
  type PickerEntry,
  type Top5Lists,
  type Top5Target,
} from '../lib/top5.ts';
import { filterSongs } from '../lib/songs.ts';
import type { Song, SongRanking, Top5Week } from '../types.ts';
import { Modal } from './Modal.tsx';
import { SongPreviewButton, SongPreviewVideo } from './PreviewPlayer.tsx';
import { Artwork } from './ui.tsx';

/** Mehr Zeilen zeigt die Auswahl nicht auf einmal – die Suche grenzt ein. */
const VISIBLE_LIMIT = 60;

interface Top5PickerDialogProps {
  songs: Song[];
  /** Die Woche, so wie sie gerade steht */
  lists: Top5Lists;
  /** Die jüngste frühere Woche mit einer Wahl und ihr Name („KW 47“) */
  previous: Top5Week | null;
  previousLabel: string | null;
  rankings: ReadonlyMap<number, SongRanking>;
  initialTarget: Top5Target;
  onAdd: (songId: number, target: Top5Target) => void;
  onClose: () => void;
}

/** Platz in der Woche davor: „KW 47: Platz 2“, „KW 47: Honorable Mention“ */
function originOf(entry: PickerEntry, previousLabel: string | null): string | null {
  if (entry.before === null || !previousLabel) return null;
  return `${previousLabel}: ${entry.before === 'mention' ? 'Honorable Mention' : `Platz ${entry.before}`}`;
}

/**
 * Songs für die Top 5 auswählen und gleich einsortieren. Bleibt offen, damit man die Woche der
 * Reihe nach füllen kann: Nach jedem Song geht es auf dem nächsten Platz weiter.
 */
export function Top5PickerDialog({
  songs,
  lists,
  previous,
  previousLabel,
  rankings,
  initialTarget,
  onAdd,
  onClose,
}: Top5PickerDialogProps) {
  const [text, setText] = useState('');
  const [target, setTarget] = useState<Top5Target>(initialTarget);
  const targetId = useId();

  const ranking = rankingOf(lists);
  const shown = shownTarget(lists, target);
  const room = hasRoom(lists);
  // Platz 1 bis zum nächsten freien; Honorable Mentions erst, wenn alle fünf Plätze vergeben sind
  const places = Math.min(ranking.length + 1, TOP5_SIZE);

  const entries = useMemo(
    () =>
      pickerEntries(filterSongs(songs, { text, categoryIds: [], onlyUncategorized: false }), {
        chosen: lists,
        previous,
        rankings,
      }),
    [songs, text, lists, previous, rankings],
  );

  const songTitle = (id: number | undefined) => songs.find((song) => song.id === id)?.title;
  const targetHint = (() => {
    if (!room) return 'Die Liste ist voll: fünf Plätze und zehn Honorable Mentions. Entferne erst einen Song.';
    if (shown === 'mention') return 'Hinten an die Honorable Mentions.';
    if (shown === ranking.length) return `Auf den freien Platz ${shown + 1}.`;
    const occupant = songTitle(ranking[shown]);
    return `Auf Platz ${shown + 1} – ${occupant ? `„${occupant}“` : 'der bisherige Song'} und alle dahinter rücken eine Stelle nach unten${
      ranking.length >= TOP5_SIZE ? ', Platz 5 zu den Honorable Mentions' : ''
    }.`;
  })();

  // Was hier läuft, endet mit dem Dialog und beim Wählen – dann verschwindet die Zeile samt Knopf.
  useEffect(() => stopPreview, []);

  function add(song: Song) {
    stopPreview();
    onAdd(song.id, shown);
    setTarget(nextTarget(shown));
  }

  const placeName = shown === 'mention' ? 'als Honorable Mention' : `auf Platz ${shown + 1}`;

  return (
    <Modal
      title="Songs wählen"
      onClose={onClose}
      size="large"
      footer={
        <button type="button" className="button button-primary" onClick={onClose}>
          Fertig
        </button>
      }
    >
      <div className="top5-target">
        <span className="field-label" id={targetId}>
          Einsortieren auf
        </span>
        <div className="top5-target-options" role="group" aria-labelledby={targetId}>
          {Array.from({ length: places }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={shown === index}
              aria-label={`Platz ${index + 1}`}
              onClick={() => setTarget(index)}
            >
              {index + 1}
            </button>
          ))}
          {ranking.length >= TOP5_SIZE && (
            <button type="button" aria-pressed={shown === 'mention'} onClick={() => setTarget('mention')}>
              Honorable Mention
            </button>
          )}
        </div>
        <p className="field-hint" role="status">
          {targetHint}
        </p>
      </div>

      <input
        className="input"
        type="search"
        value={text}
        data-autofocus
        placeholder="Titel, Interpret, Album oder Genre suchen"
        aria-label="Bibliothek durchsuchen"
        aria-describedby={`${targetId}-order`}
        onChange={(event) => setText(event.target.value)}
      />
      <p className="field-hint top5-order-hint" id={`${targetId}-order`}>
        {previousLabel ? `Oben die Songs aus ${previousLabel}, danach alle nach Bewertung.` : 'Sortiert nach Bewertung, die besten zuerst.'}
      </p>

      {entries.length === 0 ? (
        <p className="field-hint picker-empty" role="status">
          {songs.length === 0
            ? 'Deine Bibliothek ist noch leer.'
            : text.trim() === ''
              ? 'Alle Songs deiner Bibliothek sind schon gewählt.'
              : 'Kein passender Song gefunden.'}
        </p>
      ) : (
        <ul className="picker-list">
          {entries.slice(0, VISIBLE_LIMIT).map((entry) => {
            const origin = originOf(entry, previousLabel);
            return (
              <li key={entry.song.id} className="picker-row top5-picker-row">
                <Artwork url={entry.song.artworkUrl} size={36} />
                <span className="picker-text">
                  <span className="picker-title">{entry.song.title}</span>
                  <span className="song-sub">{entry.song.artist}</span>
                  {origin && <span className="top5-origin">{origin}</span>}
                </span>
                <SongPreviewButton song={entry.song} />
                <button
                  type="button"
                  className="button button-small"
                  disabled={!room}
                  aria-label={`${entry.song.title} von ${entry.song.artist} ${placeName} setzen`}
                  onClick={() => add(entry.song)}
                >
                  <Plus size={14} aria-hidden />
                  Wählen
                </button>
                <SongPreviewVideo song={entry.song} />
              </li>
            );
          })}
        </ul>
      )}
      {entries.length > VISIBLE_LIMIT && (
        <p className="field-hint">{entries.length - VISIBLE_LIMIT} weitere Songs – grenz die Auswahl über die Suche ein.</p>
      )}
    </Modal>
  );
}
