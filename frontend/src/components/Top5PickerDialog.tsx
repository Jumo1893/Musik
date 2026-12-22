import { useEffect, useId, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { stopPreview } from '../lib/preview.ts';
import {
  canInsert,
  describeInsert,
  hasRoom,
  nextTarget,
  pickerEntries,
  rankingOf,
  shownTarget,
  TOP5_SIZE,
  type Suggestion,
  type Top5Lists,
  type Top5Target,
} from '../lib/top5.ts';
import { filterSongs } from '../lib/songs.ts';
import type { Song, SongRanking } from '../types.ts';
import { Modal } from './Modal.tsx';
import { SongPreviewButton, SongPreviewVideo } from './PreviewPlayer.tsx';
import { Artwork } from './ui.tsx';

/** Mehr Zeilen zeigt die Auswahl nicht auf einmal – die Suche grenzt ein. */
const VISIBLE_LIMIT = 60;

interface Top5PickerDialogProps {
  songs: Song[];
  /** Die Listen, so wie sie gerade stehen */
  lists: Top5Lists;
  /** Songs, die oben stehen, mit dem Grund dafür */
  suggestions: readonly Suggestion[];
  /** Wonach die Vorschläge kommen, etwa „die Songs aus KW 47“; ohne Vorschläge null */
  suggestedBy: string | null;
  rankings: ReadonlyMap<number, SongRanking>;
  initialTarget: Top5Target;
  onAdd: (songId: number, target: Top5Target) => void;
  onClose: () => void;
}

/**
 * Songs für die Top 5 auswählen und gleich einsortieren, auch wenn alle Plätze vergeben sind: Die
 * Platzwahl zeigt, wer gerade wo steht und was mit ihm passiert. Bleibt offen, damit man die Liste
 * der Reihe nach füllen kann.
 */
export function Top5PickerDialog({
  songs,
  lists,
  suggestions,
  suggestedBy,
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
  const possible = canInsert(lists, target);
  // Platz 1 bis zum nächsten freien; Honorable Mentions erst, wenn alle fünf Plätze vergeben sind
  const places = Math.min(ranking.length + 1, TOP5_SIZE);

  const entries = useMemo(
    () =>
      pickerEntries(filterSongs(songs, { text, categoryIds: [], onlyUncategorized: false }), {
        chosen: lists,
        suggestions,
        rankings,
      }),
    [songs, text, lists, suggestions, rankings],
  );

  const titles = useMemo(() => new Map(songs.map((song) => [song.id, song.title])), [songs]);
  const titleOf = (id: number) => titles.get(id) ?? 'unbekannter Song';

  // Was hier läuft, endet mit dem Dialog und beim Wählen – dann verschwindet die Zeile samt Knopf.
  useEffect(() => stopPreview, []);

  function add(song: Song) {
    stopPreview();
    onAdd(song.id, shown);
    setTarget(nextTarget(lists, shown));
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
          Auf welchen Platz soll der neue Song?
        </span>
        <div className="top5-target-options" role="group" aria-labelledby={targetId}>
          {Array.from({ length: places }, (_, index) => {
            const occupant = ranking[index];
            return (
              <button
                key={index}
                type="button"
                aria-pressed={shown === index}
                aria-label={`Platz ${index + 1}, ${occupant === undefined ? 'frei' : `jetzt ${titleOf(occupant)}`}`}
                onClick={() => setTarget(index)}
              >
                <span className="top5-target-place">{index + 1}</span>
                <span className="top5-target-song">{occupant === undefined ? 'frei' : titleOf(occupant)}</span>
              </button>
            );
          })}
          {ranking.length >= TOP5_SIZE && (
            <button
              type="button"
              aria-pressed={shown === 'mention'}
              disabled={!hasRoom(lists)}
              onClick={() => setTarget('mention')}
            >
              <span className="top5-target-song">Honorable Mention</span>
            </button>
          )}
        </div>
        <p className="field-hint" role="status">
          {describeInsert(lists, target, titleOf)}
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
        {suggestedBy ? `Oben ${suggestedBy}, danach alle nach Bewertung.` : 'Sortiert nach Bewertung, die besten zuerst.'}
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
          {entries.slice(0, VISIBLE_LIMIT).map(({ song, hint }) => (
            <li key={song.id} className="picker-row top5-picker-row">
              <Artwork url={song.artworkUrl} size={36} />
              <span className="picker-text">
                <span className="picker-title">{song.title}</span>
                <span className="song-sub">{song.artist}</span>
                {hint && <span className="top5-origin">{hint}</span>}
              </span>
              <SongPreviewButton song={song} />
              <button
                type="button"
                className="button button-small"
                disabled={!possible}
                aria-label={`${song.title} von ${song.artist} ${placeName} setzen`}
                onClick={() => add(song)}
              >
                <Plus size={14} aria-hidden />
                {shown === 'mention' ? 'Mention' : `Platz ${shown + 1}`}
              </button>
              <SongPreviewVideo song={song} />
            </li>
          ))}
        </ul>
      )}
      {entries.length > VISIBLE_LIMIT && (
        <p className="field-hint">{entries.length - VISIBLE_LIMIT} weitere Songs – grenz die Auswahl über die Suche ein.</p>
      )}
    </Modal>
  );
}
