// Zwischenstand auf der Seite „Vergleichen“: wo die Songs nach den bisherigen Vergleichen stehen.
// Was dabei gruppiert, gezählt und in Worte gefasst wird, steht in lib/standings.ts.

import { useMemo } from 'react';
import { ListOrdered } from 'lucide-react';
import { Link } from 'react-router';
import { stopPreview } from '../lib/preview.ts';
import { formatPlaces } from '../lib/ranking.ts';
import {
  describeProgress,
  describeRecord,
  describeWaiting,
  filterEntries,
  filterOptions,
  filterTitle,
  standingEntries,
  standingsOf,
  type StandingEntry,
  type StandingsFilter,
} from '../lib/standings.ts';
import { useRanking, useSongs } from '../queries.ts';
import type { Song, SongRanking } from '../types.ts';
import { SongPreviewButton, SongPreviewVideo } from './PreviewPlayer.tsx';
import { Artwork, EmptyState, ErrorNote, LoadingNote, Stars } from './ui.tsx';

/** So viele noch nicht verglichene Songs auf denselben Plätzen stehen gleich da, mehr sind eingeklappt. */
const WAITING_SHOWN = 3;

interface StandingsViewProps {
  /** Gewählte Sternstufe; die Seite merkt sie sich, während man weiter vergleicht. */
  filter: StandingsFilter;
  onFilter: (filter: StandingsFilter) => void;
  onOpen: (song: Song) => void;
  /** Zeigt die einzelnen Vergleiche eines Songs. */
  onHistory: (song: Song) => void;
}

export function StandingsView({ filter, onFilter, onOpen, onHistory }: StandingsViewProps) {
  const songs = useSongs();
  const ranking = useRanking();
  const entries = useMemo(
    () => standingEntries(songs.data ?? [], ranking.data?.songs ?? []),
    [songs.data, ranking.data],
  );

  if (!songs.data || !ranking.data) {
    const error = songs.error ?? ranking.error;
    if (!error) return <LoadingNote label="Lade den Zwischenstand …" />;
    return (
      <ErrorNote
        error={error}
        onRetry={() => {
          void songs.refetch();
          void ranking.refetch();
        }}
      />
    );
  }
  if (ranking.data.comparisonCount === 0) {
    return (
      <EmptyState icon={<ListOrdered size={28} aria-hidden />} title="Noch kein Zwischenstand">
        <p>Sobald du Songs verglichen hast, siehst du hier, wo sie nach deinen Antworten stehen.</p>
        <Link to="/vergleichen">Songs vergleichen</Link>
      </EmptyState>
    );
  }

  const options = filterOptions(entries);
  // Die gewählte Stufe kann inzwischen leer sein, etwa wenn ihr letzter Song andere Sterne bekommen hat.
  const current = options.some((option) => option.filter === filter) ? filter : 'all';
  const shown = filterEntries(entries, current);
  const { groups, unplaced } = standingsOf(shown);
  return (
    <div className="standings">
      <div className="chip-list" role="group" aria-label="Welche Songs?">
        {options.map((option) => (
          <button
            key={option.filter}
            type="button"
            className="chip chip-toggle chip-plain"
            aria-pressed={option.filter === current}
            onClick={() => {
              // Die Zeile, in der gerade etwas läuft, kann verschwinden.
              stopPreview();
              onFilter(option.filter);
            }}
          >
            {option.label}
            <span className="chip-count">{option.count}</span>
          </button>
        ))}
      </div>
      <section className="card standings-card" aria-labelledby="standings-title">
        <h2 id="standings-title">{filterTitle(current)}</h2>
        <p className="field-hint">{describeProgress(shown)}</p>
        <details className="standings-help">
          <summary>So entsteht die Reihenfolge</summary>
          <ul>
            <li>Ein Sieg gegen einen starken Song zählt mehr als einer gegen einen schwachen, ein neuer mehr als ein alter.</li>
            <li>Songs mit demselben Stand teilen sich die Plätze.</li>
            <li>Ein Klick auf die Bilanz („2 gewonnen“) zeigt die einzelnen Vergleiche; dort lässt sich jede Antwort ändern.</li>
            <li>Noch nicht verglichene Songs stehen da, wo ihre Sterne sie hinsetzen.</li>
            <li>Der Generator und die Songliste („Beste Bewertung“) nutzen die Reihenfolge innerhalb jeder Sternstufe.</li>
          </ul>
        </details>
        <ol className="standing-groups">
          {groups.map((group) => (
            <StandingRow
              key={group.strength}
              place={formatPlaces(group.from, group.to)}
              compared={group.compared}
              waiting={group.waiting}
              onOpen={onOpen}
              onHistory={onHistory}
            />
          ))}
          {unplaced.length > 0 && (
            <StandingRow place={null} compared={[]} waiting={unplaced} onOpen={onOpen} onHistory={onHistory} />
          )}
        </ol>
      </section>
    </div>
  );
}

interface StandingRowProps {
  /** „7“, „3–7“; null: noch ohne Platz */
  place: string | null;
  compared: StandingEntry[];
  waiting: StandingEntry[];
  onOpen: (song: Song) => void;
  onHistory: (song: Song) => void;
}

/** Ein Platz der Rangliste oder mehrere, die sich Songs mit demselben Stand teilen */
function StandingRow({ place, compared, waiting, onOpen, onHistory }: StandingRowProps) {
  const folded = waiting.length > WAITING_SHOWN;
  const listed = folded ? compared : [...compared, ...waiting];
  return (
    <li className="standing-group">
      <span className="standing-place">
        <span className="visually-hidden">{place === null ? 'Ohne Platz' : 'Platz '}</span>
        {place ?? <span aria-hidden>–</span>}
      </span>
      <div className="standing-songs">
        {listed.length > 0 && <SongList entries={listed} onOpen={onOpen} onHistory={onHistory} />}
        {folded && (
          <details>
            <summary>{describeWaiting(waiting)}</summary>
            <SongList entries={waiting} onOpen={onOpen} onHistory={onHistory} />
          </details>
        )}
      </div>
    </li>
  );
}

interface SongListProps {
  entries: StandingEntry[];
  onOpen: (song: Song) => void;
  onHistory: (song: Song) => void;
}

function SongList({ entries, onOpen, onHistory }: SongListProps) {
  return (
    <ul>
      {entries.map(({ song, ranking }) => (
        <li key={song.id} className="standing-song">
          <Artwork url={song.artworkUrl} />
          <div className="standing-text">
            <button type="button" className="song-title" title={`${song.title} – bearbeiten`} onClick={() => onOpen(song)}>
              {song.title}
            </button>
            <span className="song-sub">{song.artist}</span>
          </div>
          <div className="standing-state">
            <StandingStars ranking={ranking} />
            {ranking.comparisons > 0 ? (
              <button
                type="button"
                className="link-button standing-record"
                title="Vergleiche ansehen und ändern"
                onClick={() => onHistory(song)}
              >
                {describeRecord(ranking)}
                <span className="visually-hidden"> – Vergleiche von „{song.title}“</span>
              </button>
            ) : (
              <span>{describeRecord(ranking)}</span>
            )}
          </div>
          <SongPreviewButton song={song} />
          <SongPreviewVideo song={song} />
        </li>
      ))}
    </ul>
  );
}

/** Die Sterne des Songs; ohne Sterne oder wenn die Vergleiche für andere sprechen, dazu „eher 4 ★“ */
function StandingStars({ ranking }: { ranking: SongRanking }) {
  const fitting = ranking.suggestion?.rating ?? ranking.estimatedRating;
  if (ranking.rating === null && fitting === null) return null;
  return (
    <span className="standing-stars">
      {ranking.rating !== null && <Stars value={ranking.rating} />}
      {fitting !== null && <span>eher {fitting} ★</span>}
    </span>
  );
}
