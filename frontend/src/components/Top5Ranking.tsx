import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { previewSourceOf } from '../lib/links.ts';
import { stopPreview, stopPreviewOf } from '../lib/preview.ts';
import {
  hasRoom,
  insertSong,
  moveSong,
  rankingOf,
  removeSong,
  shownTarget,
  targetIndex,
  TOP5_SIZE,
  type MovementText,
  type Suggestion,
  type Top5Lists,
  type Top5Target,
} from '../lib/top5.ts';
import { useRankingBySong } from '../queries.ts';
import type { Song } from '../types.ts';
import { SongPreviewButton, SongPreviewVideo } from './PreviewPlayer.tsx';
import { Top5PickerDialog } from './Top5PickerDialog.tsx';
import { Artwork } from './ui.tsx';

/** Kleine Zeile unter dem Interpreten, etwa „3 Wochen dabei“ */
export interface RankNote {
  text: string;
  /** Ausgeschrieben für den Tooltip */
  title: string;
}

interface Top5RankingProps {
  songs: Song[];
  songsById: Map<number, Song>;
  /** Die Listen, so wie sie gelten; nur Songs aus `songsById` */
  lists: Top5Lists;
  /** Abzeichen neben der Überschrift, etwa „angepasst“ */
  badge?: string | null;
  /** Steht unter der Überschrift „Deine Top 5“. */
  hint?: ReactNode;
  /** Steht über den Plätzen, etwa die Startkarte einer leeren Woche; `pick` öffnet die Auswahl. */
  intro?: (pick: () => void) => ReactNode;
  movementOf: (songId: number) => MovementText | null;
  noteOf: (songId: number) => RankNote | null;
  /** Songs, die die Auswahl zuerst anbietet, und wonach sie kommen („die Songs aus KW 47“) */
  suggestions: readonly Suggestion[];
  suggestedBy: string | null;
  onChange: (next: Top5Lists) => void;
}

/**
 * Die Rangliste einer Woche oder eines Zeitraums zum Bearbeiten: Platz 1 bis 5, darunter die
 * Honorable Mentions. Jede Änderung geht sofort an `onChange`.
 */
export function Top5Ranking({
  songs,
  songsById,
  lists,
  badge,
  hint,
  intro,
  movementOf,
  noteOf,
  suggestions,
  suggestedBy,
  onChange,
}: Top5RankingProps) {
  const rankings = useRankingBySong();
  const [picking, setPicking] = useState<Top5Target | null>(null);
  // Die Hörprobe endet beim Wechsel der Woche oder des Zeitraums und beim Verlassen der Seite.
  useEffect(() => stopPreview, []);

  const ranking = rankingOf(lists);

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
        movement={movementOf(songId)}
        note={noteOf(songId)}
        upLabel={index === 0 ? null : index === TOP5_SIZE ? 'In die Top 5' : 'Nach oben'}
        downLabel={index === ranking.length - 1 ? null : index === TOP5_SIZE - 1 ? 'Zu den Honorable Mentions' : 'Nach unten'}
        onUp={() => onChange(moveSong(lists, songId, -1))}
        onDown={() => onChange(moveSong(lists, songId, 1))}
        onRemove={() => {
          stopPreviewOf(previewSourceOf(song));
          onChange(removeSong(lists, songId));
        }}
      />
    );
  }

  return (
    <>
      <section className="card top5-card" aria-labelledby="top5-title">
        <div className="top5-card-header">
          <h2 id="top5-title">
            Deine Top 5
            {badge && <span className="top5-badge">{badge}</span>}
          </h2>
          {hint}
        </div>

        {intro?.(() => setPicking(0))}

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
                {firstFree && ranking.length > 0 && (
                  <button type="button" className="button button-small" onClick={() => setPicking(index)}>
                    <Plus size={14} aria-hidden />
                    Song wählen
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {lists.top.length >= TOP5_SIZE && (
          <button type="button" className="button top5-add" onClick={() => setPicking(TOP5_SIZE - 1)}>
            <Plus size={16} aria-hidden />
            Song hinzufügen
          </button>
        )}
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
        ) : hasRoom(lists) ? (
          <button type="button" className="button top5-add" onClick={() => setPicking('mention')}>
            <Plus size={16} aria-hidden />
            Honorable Mention hinzufügen
          </button>
        ) : (
          <p className="field-hint top5-mentions-note">Mehr als zehn Honorable Mentions gehen nicht – nimm erst eine heraus.</p>
        )}
      </section>

      {picking !== null && (
        <Top5PickerDialog
          songs={songs}
          lists={lists}
          suggestions={suggestions}
          suggestedBy={suggestedBy}
          rankings={rankings}
          initialTarget={shownTarget(lists, picking)}
          onAdd={(songId, target) => onChange(insertSong(lists, songId, targetIndex(lists, target)))}
          onClose={() => setPicking(null)}
        />
      )}
    </>
  );
}

interface RankRowProps {
  song: Song;
  /** Platz 1 bis 5; null bei Honorable Mentions */
  place: number | null;
  movement: MovementText | null;
  note: RankNote | null;
  /** Beschriftung der Pfeile; null, wenn es in diese Richtung nicht weitergeht */
  upLabel: string | null;
  downLabel: string | null;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}

/** Ein Song der Rangliste: Platz, Bewegung, Cover, Reinhören und Knöpfe zum Verschieben */
function RankRow({ song, place, movement, note, upLabel, downLabel, onUp, onDown, onRemove }: RankRowProps) {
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
        {note && (
          <span className="top5-note" title={note.title}>
            {note.text}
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
