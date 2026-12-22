// Historie eines Songs auf der Seite „Vergleichen“: gegen welche Songs er angetreten ist und wie es
// ausging. Jede Antwort lässt sich hier ändern oder löschen, ohne das Paar noch einmal zu vergleichen.

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { errorMessage } from '../api.ts';
import { formatRelativeTime } from '../lib/format.ts';
import { stopPreview } from '../lib/preview.ts';
import { describeStanding, opponentOf, outcomeOf, OUTCOMES, resultFor, type Outcome } from '../lib/ranking.ts';
import {
  useById,
  useComparisonsOf,
  useRankingBySong,
  useRemoveComparison,
  useSongs,
  useUpdateComparison,
} from '../queries.ts';
import type { Comparison, Song } from '../types.ts';
import { ConfirmDialog, Modal } from './Modal.tsx';
import { SongPreviewButton, SongPreviewVideo } from './PreviewPlayer.tsx';
import { Artwork, ErrorNote, LoadingNote } from './ui.tsx';

interface ComparisonHistoryDialogProps {
  song: Song;
  onClose: () => void;
  /** Eine Antwort wurde geändert (`changed`) oder gelöscht (null) – auch noch, wenn der Dialog schon zu ist. */
  onEdited: (id: number, changed: Comparison | null) => void;
}

/** Mit `mutateAsync` meldet sich eine Änderung auch nach dem Schließen; ihren Fehler zeigt schon die Oberfläche. */
function ignoreError(): void {}

export function ComparisonHistoryDialog({ song, onClose, onEdited }: ComparisonHistoryDialogProps) {
  const songsById = useById(useSongs().data);
  const ranking = useRankingBySong().get(song.id);
  const comparisons = useComparisonsOf(song.id);
  const remove = useRemoveComparison();
  const [removing, setRemoving] = useState<Comparison | null>(null);

  useEffect(() => stopPreview, []);

  const entries = (comparisons.data ?? []).flatMap((comparison) => {
    const opponent = songsById.get(opponentOf(comparison, song.id));
    return opponent ? [{ comparison, opponent }] : [];
  });
  const removedTitle = removing ? songsById.get(opponentOf(removing, song.id))?.title : undefined;

  return (
    <Modal
      title={`Vergleiche von „${song.title}“`}
      onClose={onClose}
      size="large"
      footer={
        <button type="button" className="button button-primary" data-autofocus onClick={onClose}>
          Fertig
        </button>
      }
    >
      <div className="history-head">
        <div>
          <p>
            {song.artist}
            {ranking && ` · ${describeStanding(ranking)}`}
          </p>
          {entries.length > 0 && (
            <p className="field-hint">
              „Gewonnen“ heißt: Du hörst „{song.title}“ lieber. Ein Klick ändert die Antwort; sie zählt dann wie eine
              neue.
            </p>
          )}
        </div>
        <SongPreviewButton song={song} spot="historie-" />
      </div>
      <SongPreviewVideo song={song} spot="historie-" />

      {comparisons.isPending ? (
        <LoadingNote label="Lade die Vergleiche …" />
      ) : comparisons.data === undefined ? (
        <ErrorNote error={comparisons.error} onRetry={() => void comparisons.refetch()} />
      ) : entries.length === 0 ? (
        <p className="muted">Kein Vergleich mehr übrig.</p>
      ) : (
        <ul className="history-list">
          {entries.map(({ comparison, opponent }) => (
            <HistoryRow
              key={comparison.id}
              song={song}
              opponent={opponent}
              comparison={comparison}
              onEdited={onEdited}
              onRemove={() => {
                remove.reset();
                setRemoving(comparison);
              }}
            />
          ))}
        </ul>
      )}

      {removing && (
        <ConfirmDialog
          title="Vergleich löschen?"
          confirmLabel="Löschen"
          busy={remove.isPending}
          error={remove.isError ? errorMessage(remove.error) : null}
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            // Die Zeile verschwindet, und mit ihr der Knopf zum Anhalten.
            stopPreview();
            remove
              .mutateAsync(removing)
              .then(() => {
                onEdited(removing.id, null);
                setRemoving(null);
              })
              .catch(ignoreError);
          }}
        >
          Der Vergleich von „{song.title}“ mit „{removedTitle}“ zählt dann für keinen der beiden mehr.
        </ConfirmDialog>
      )}
    </Modal>
  );
}

interface HistoryRowProps {
  song: Song;
  opponent: Song;
  comparison: Comparison;
  onEdited: (id: number, changed: Comparison) => void;
  onRemove: () => void;
}

/** Ein Vergleich aus Sicht des Songs: der Gegner, wann es war und wie es ausging */
function HistoryRow({ song, opponent, comparison, onEdited, onRemove }: HistoryRowProps) {
  const update = useUpdateComparison();
  // Während gespeichert wird, ist schon die neue Antwort zu sehen.
  const outcome = outcomeOf(update.isPending ? { ...comparison, result: update.variables.result } : comparison, song.id);
  const spot = `vergleich-${comparison.id}-`;

  function choose(next: Outcome) {
    if (next === outcome) return;
    update
      .mutateAsync({ id: comparison.id, result: resultFor(comparison, song.id, next) })
      .then((changed) => onEdited(changed.id, changed))
      .catch(ignoreError);
  }

  return (
    <li className="history-row">
      <Artwork url={opponent.artworkUrl} />
      <div className="history-text">
        <span className="history-title">{opponent.title}</span>
        <span className="song-sub">
          {opponent.artist} · {opponent.rating === null ? 'ohne Sterne' : `${opponent.rating} ★`} ·{' '}
          {formatRelativeTime(comparison.createdAt)}
        </span>
      </div>
      <div className="segmented history-outcome" role="group" aria-label={`Ergebnis gegen „${opponent.title}“`}>
        {OUTCOMES.map((option) => (
          <button
            key={option.outcome}
            type="button"
            aria-pressed={option.outcome === outcome}
            onClick={() => choose(option.outcome)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <SongPreviewButton song={opponent} spot={spot} />
      <button
        type="button"
        className="icon-button"
        aria-label={`Vergleich mit „${opponent.title}“ löschen`}
        title="Vergleich löschen"
        onClick={onRemove}
      >
        <Trash2 size={16} aria-hidden />
      </button>
      {update.isError && (
        <p className="form-error" role="alert">
          {errorMessage(update.error)}
        </p>
      )}
      <SongPreviewVideo song={opponent} spot={spot} />
    </li>
  );
}
