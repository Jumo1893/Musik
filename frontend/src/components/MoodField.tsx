// Stimmungsfeld im Song-Dialog: 5 × 5 Kästchen, nach rechts heiterer, nach oben mehr Energie. Ein
// Klick setzt Stimmung und Energie zugleich. In den Kästchen liegen die schon eingeordneten Songs,
// damit man einen neuen Song neben ähnliche setzt. Tastatur: Pfeiltasten wandern, Enter wählt.

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  cellKey,
  ENERGY_STEPS_TOP_DOWN,
  MOOD_LABELS,
  MOOD_STEPS,
  moveInField,
  regionOf,
  regionPosition,
  songsByCell,
} from '../lib/moodField.ts';
import { formatSongCount } from '../lib/format.ts';
import type { Song } from '../types.ts';
import { Artwork, ENERGY_LABELS } from './ui.tsx';

/** So viele Cover zeigt ein Kästchen, den Rest als „+4“. */
const COVERS_PER_CELL = 3;
/** So viele Songs nennt die Liste zu einem Kästchen, den Rest als „und 5 weitere“. */
const LISTED_SONGS = 6;

interface Cell {
  mood: number;
  energy: number;
}

interface MoodFieldProps {
  mood: number | null;
  energy: number | null;
  /** Songs der Bibliothek; der Song, der gerade bearbeitet wird, fehlt darin. */
  songs: readonly Song[];
  onChange: (mood: number | null, energy: number) => void;
  /** Element, das das Feld beschriftet */
  labelledBy: string;
  /** Steht rechts neben dem Feld über der Liste, z. B. die beiden Skalen einzeln. */
  children?: ReactNode;
}

function sameCell(a: Cell | null, b: Cell | null): boolean {
  return a !== null && b !== null && a.mood === b.mood && a.energy === b.energy;
}

function describeCell(cell: Cell): string {
  return `Stimmung ${cell.mood} – ${MOOD_LABELS[cell.mood - 1]}, Energie ${cell.energy} – ${ENERGY_LABELS[cell.energy - 1]}`;
}

/** Lieblingssongs zuerst, dann nach Titel: So zeigen die Cover die Songs, die man am ehesten kennt. */
function compareForField(a: Song, b: Song): number {
  return (b.rating ?? 0) - (a.rating ?? 0) || a.title.localeCompare(b.title, 'de');
}

export function MoodField({ mood, energy, songs, onChange, labelledBy, children }: MoodFieldProps) {
  const cells = useMemo(() => {
    const byCell = songsByCell(songs);
    for (const list of byCell.values()) list.sort(compareForField);
    return byCell;
  }, [songs]);
  const selected = mood !== null && energy !== null ? { mood, energy } : null;
  /** Kästchen, das per Tab erreichbar ist (wandert mit den Pfeiltasten) */
  const [cursor, setCursor] = useState<Cell>({ mood: mood ?? 3, energy: energy ?? 3 });
  /** Kästchen unter der Maus bzw. mit dem Tastaturfokus */
  const [pointed, setPointed] = useState<Cell | null>(null);
  const [focused, setFocused] = useState<Cell | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const infoId = useId();

  // Setzen die Skalen daneben einen Wert, folgt die Tastaturposition.
  useEffect(() => {
    setCursor((current) => ({ mood: mood ?? current.mood, energy: energy ?? current.energy }));
  }, [mood, energy]);

  function choose(cell: Cell) {
    // Ein Klick auf das gewählte Kästchen nimmt die Stimmung zurück; die Energie bleibt.
    if (sameCell(cell, selected)) onChange(null, cell.energy);
    else onChange(cell.mood, cell.energy);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, cell: Cell) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = moveInField(cell.mood, cell.energy, event.key);
    if (!next) return;
    event.preventDefault();
    // Wer mit den Pfeiltasten wandert, will das Kästchen mit dem Fokus sehen, nicht das unter der ruhenden Maus.
    setPointed(null);
    setCursor(next);
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${cellKey(next.mood, next.energy)}"]`)?.focus();
  }

  const shown = pointed ?? focused ?? selected;
  const shownSongs = shown ? (cells.get(cellKey(shown.mood, shown.energy)) ?? []) : [];

  return (
    <div className="mood-layout">
      <div className="mood-field">
        <span className="mood-axis-y" aria-hidden>
          Energie ↑
        </span>
        <div
          ref={gridRef}
          className="mood-grid"
          role="grid"
          aria-labelledby={labelledBy}
          aria-describedby={infoId}
          onMouseLeave={() => setPointed(null)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
          }}
        >
          {ENERGY_STEPS_TOP_DOWN.map((rowEnergy) => (
            <div key={rowEnergy} className="mood-row" role="row">
              <span className="mood-row-label" aria-hidden>
                {rowEnergy}
              </span>
              {MOOD_STEPS.map((columnMood) => {
                const cell = { mood: columnMood, energy: rowEnergy };
                const key = cellKey(columnMood, rowEnergy);
                const list = cells.get(key) ?? [];
                const region = regionOf(columnMood, rowEnergy);
                const { row, column } = regionPosition(region);
                const isSelected = sameCell(cell, selected);
                // Ist nur eine der beiden Angaben gesetzt, ist ihre Zeile bzw. Spalte leicht markiert.
                const inLine =
                  !isSelected && ((mood === null && energy === rowEnergy) || (energy === null && mood === columnMood));
                const classes = [
                  'mood-cell',
                  (row + column) % 2 === 0 ? 'mood-region-a' : 'mood-region-b',
                  isSelected ? 'mood-cell-selected' : '',
                  inLine ? 'mood-cell-line' : '',
                ];
                return (
                  <div key={key} role="gridcell" aria-selected={isSelected} className="mood-gridcell">
                    <button
                      type="button"
                      className={classes.join(' ')}
                      data-cell={key}
                      tabIndex={sameCell(cell, cursor) ? 0 : -1}
                      aria-label={`${region.name}: ${describeCell(cell)}, ${list.length === 0 ? 'noch kein Song' : formatSongCount(list.length)}`}
                      onClick={() => choose(cell)}
                      onKeyDown={(event) => handleKeyDown(event, cell)}
                      onMouseEnter={() => setPointed(cell)}
                      onFocus={() => {
                        setCursor(cell);
                        setFocused(cell);
                      }}
                    >
                      {list.length > 0 && (
                        <span className="mood-covers">
                          {list.slice(0, COVERS_PER_CELL).map((song) => (
                            <Artwork key={song.id} url={song.artworkUrl} size={18} />
                          ))}
                        </span>
                      )}
                      {list.length > COVERS_PER_CELL && <span className="mood-more">+{list.length - COVERS_PER_CELL}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <span className="mood-axis-x" aria-hidden>
          <span>← düster</span>
          <span>heiter →</span>
        </span>
      </div>

      <div className="mood-side">
        {children}
        <div className="mood-info" id={infoId}>
          {shown ? (
            <>
              <p className="mood-info-title">
                <strong>{regionOf(shown.mood, shown.energy).name}</strong>
                <span className="mood-info-cell">{describeCell(shown)}</span>
              </p>
              {shownSongs.length === 0 ? (
                <p className="field-hint">Noch kein Song in diesem Kästchen.</p>
              ) : (
                <>
                  <ul className="mood-info-songs">
                    {shownSongs.slice(0, LISTED_SONGS).map((song) => (
                      <li key={song.id}>
                        <Artwork url={song.artworkUrl} size={22} />
                        <span className="mood-info-text">
                          <span className="mood-info-song">{song.title}</span>
                          <span className="mood-info-artist">{song.artist}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  {shownSongs.length > LISTED_SONGS && (
                    <p className="field-hint">und {shownSongs.length - LISTED_SONGS} weitere</p>
                  )}
                </>
              )}
            </>
          ) : (
            <p className="field-hint">
              Nach rechts heiterer, nach oben mehr Energie; ein Klick setzt beides.{' '}
              {cells.size === 0
                ? 'Mit jedem eingeordneten Song füllt sich das Feld, dann liegen hier ähnliche Songs zum Vergleich.'
                : 'Zeig auf ein Kästchen, um die Songs darin zu sehen.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
