import { useId, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ApiError, errorMessage } from '../api.ts';
import { KIND_LABELS, KIND_ORDER } from '../lib/categoryKinds.ts';
import { filterSongs } from '../lib/songs.ts';
import { useById, useSaveCategory, useSongs } from '../queries.ts';
import type { Category, CategoryKind } from '../types.ts';
import { Modal } from './Modal.tsx';
import { Artwork, CategoryChip, Field } from './ui.tsx';

/** Die acht Farben der Startkategorien; untereinander gut unterscheidbar. */
export const CATEGORY_COLORS = [
  { value: '#2a78d6', name: 'Blau' },
  { value: '#eb6834', name: 'Orange' },
  { value: '#1baf7a', name: 'Türkis' },
  { value: '#eda100', name: 'Gelb' },
  { value: '#e87ba4', name: 'Rosa' },
  { value: '#008300', name: 'Grün' },
  { value: '#6250d6', name: 'Violett' },
  { value: '#e34948', name: 'Rot' },
] as const;

/** Höchstens so viele Beispielsongs hat eine Kategorie (wie im Backend). */
const MAX_EXAMPLES = 3;
/** So viele Songs bietet die Auswahl der Beispielsongs auf einmal an; die Suche grenzt ein. */
const CANDIDATE_LIMIT = 6;

/** Schlägt für eine neue Kategorie die Standardfarbe vor, die bisher am seltensten vergeben ist. */
export function suggestCategoryColor(existing: Array<Pick<Category, 'color'>>): string {
  const usage = new Map<string, number>(CATEGORY_COLORS.map((color) => [color.value, 0]));
  for (const category of existing) {
    const count = usage.get(category.color.toLowerCase());
    if (count !== undefined) usage.set(category.color.toLowerCase(), count + 1);
  }
  let best: string = CATEGORY_COLORS[0].value;
  for (const [color, count] of usage) {
    if (count < usage.get(best)!) best = color;
  }
  return best;
}

/** Hinweis unter der Beschreibung: ein Satz, passend zur Art */
function descriptionHint(kind: CategoryKind, name: string): string {
  const label = name.trim() === '' ? 'die Kategorie' : `„${name.trim()}“`;
  if (kind === 'occasion') return `Ein Satz: Wofür hörst du Songs für ${label}?`;
  if (kind === 'mood') return `Ein Satz: Wie fühlt sich ${label} an?`;
  return `Ein Satz: Was macht einen Song ${label}? Zeigt man im Song-Dialog darauf, erscheint er.`;
}

interface CategoryFormDialogProps {
  /** null legt eine neue Kategorie an */
  category: Category | null;
  /** Vorschlag für die Farbe einer neuen Kategorie */
  suggestedColor?: string;
  onClose: () => void;
  onSaved?: (category: Category) => void;
}

export function CategoryFormDialog({ category, suggestedColor, onClose, onSaved }: CategoryFormDialogProps) {
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [color, setColor] = useState(category?.color ?? suggestedColor ?? CATEGORY_COLORS[0].value);
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? 'feature');
  const [exampleIds, setExampleIds] = useState<number[]>(category?.exampleSongIds ?? []);
  const [exampleQuery, setExampleQuery] = useState('');
  const [nameError, setNameError] = useState<string | undefined>();
  const [examplesError, setExamplesError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const saveCategory = useSaveCategory();
  const songs = useSongs();
  const songsById = useById(songs.data);
  const nameId = useId();
  const descriptionId = useId();
  const colorId = useId();
  const kindId = useId();
  const examplesId = useId();

  // Als Beispiel taugen nur Songs mit dieser Kategorie; die am besten bewerteten zuerst.
  const candidates = useMemo(() => {
    if (!category) return [];
    const withCategory = (songs.data ?? []).filter(
      (song) => song.categoryIds.includes(category.id) && !exampleIds.includes(song.id),
    );
    return filterSongs(withCategory, { text: exampleQuery, categoryIds: [], onlyUncategorized: false }).sort(
      (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.title.localeCompare(b.title, 'de'),
    );
  }, [songs.data, category, exampleIds, exampleQuery]);
  const examples = exampleIds.map((id) => songsById.get(id)).filter((song) => song !== undefined);

  function submit() {
    if (name.trim() === '') {
      setNameError('Bitte einen Namen angeben.');
      return;
    }
    setNameError(undefined);
    setExamplesError(undefined);
    setError(null);
    saveCategory.mutate(
      {
        id: category?.id ?? null,
        input: { name, color, description: description.trim() || null, kind, exampleSongIds: exampleIds },
      },
      {
        onSuccess: (saved) => {
          onSaved?.(saved);
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError && err.fields.name) setNameError(err.fields.name);
          else if (err instanceof ApiError && err.fields.exampleSongIds) setExamplesError(err.fields.exampleSongIds);
          else setError(errorMessage(err));
        },
      },
    );
  }

  return (
    <Modal
      title={category ? 'Kategorie bearbeiten' : 'Neue Kategorie'}
      onClose={onClose}
      onSubmit={submit}
      size="medium"
      footer={
        <>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="button" onClick={onClose} disabled={saveCategory.isPending}>
            Abbrechen
          </button>
          <button type="submit" className="button button-primary" disabled={saveCategory.isPending}>
            Speichern
          </button>
        </>
      }
    >
      <Field label="Name" htmlFor={nameId} error={nameError}>
        <input
          id={nameId}
          className="input"
          value={name}
          maxLength={60}
          data-autofocus
          placeholder="z. B. Roadtrip"
          onChange={(event) => setName(event.target.value)}
        />
      </Field>

      <div className="field">
        <span className="field-label" id={kindId}>
          Art
        </span>
        <div className="segmented" role="group" aria-labelledby={kindId}>
          {KIND_ORDER.map((option) => (
            <button key={option} type="button" aria-pressed={kind === option} onClick={() => setKind(option)}>
              {KIND_LABELS[option].one}
            </button>
          ))}
        </div>
        <p className="field-hint">{KIND_LABELS[kind].hint}</p>
      </div>

      <Field label="Beschreibung" htmlFor={descriptionId} hint={descriptionHint(kind, name)}>
        <input
          id={descriptionId}
          className="input"
          value={description}
          maxLength={500}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>

      <div className={`field ${examplesError ? 'field-invalid' : ''}`}>
        <span className="field-label" id={examplesId}>
          Beispielsongs <span className="field-label-note">bis zu {MAX_EXAMPLES}</span>
        </span>
        {examples.length > 0 && (
          <ol className="example-list" aria-labelledby={examplesId}>
            {examples.map((song) => (
              <li key={song.id}>
                <Artwork url={song.artworkUrl} size={28} />
                <span className="example-text">
                  <span className="example-title">{song.title}</span>
                  <span className="example-artist">{song.artist}</span>
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${song.title} als Beispiel entfernen`}
                  title="Als Beispiel entfernen"
                  onClick={() => setExampleIds((current) => current.filter((id) => id !== song.id))}
                >
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ol>
        )}
        {category === null ? (
          <p className="field-hint">Beispielsongs wählst du, sobald Songs die Kategorie tragen.</p>
        ) : examples.length < MAX_EXAMPLES &&
          (candidates.length > 0 || exampleQuery.trim() !== '') ? (
          <>
            <input
              className="input"
              type="search"
              value={exampleQuery}
              placeholder="Song mit dieser Kategorie suchen"
              aria-label="Beispielsong suchen"
              onChange={(event) => setExampleQuery(event.target.value)}
            />
            {candidates.length === 0 ? (
              <p className="field-hint">Kein passender Song mit dieser Kategorie.</p>
            ) : (
              <ul className="example-candidates" aria-label="Songs mit dieser Kategorie">
                {candidates.slice(0, CANDIDATE_LIMIT).map((song) => (
                  <li key={song.id}>
                    <button
                      type="button"
                      className="example-candidate"
                      onClick={() => {
                        setExampleIds((current) => [...current, song.id].slice(0, MAX_EXAMPLES));
                        setExampleQuery('');
                      }}
                    >
                      <Artwork url={song.artworkUrl} size={24} />
                      <span className="example-title">{song.title}</span>
                      <span className="example-artist">{song.artist}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : examples.length === 0 ? (
          <p className="field-hint">Noch trägt kein Song diese Kategorie.</p>
        ) : null}
        {examplesError ? (
          <p className="field-error" role="alert">
            {examplesError}
          </p>
        ) : (
          <p className="field-hint">Typische Songs machen klar, was gemeint ist; der Song-Dialog nennt sie beim Zeigen.</p>
        )}
      </div>

      <div className="field">
        <span className="field-label" id={colorId}>
          Farbe
        </span>
        <div className="swatches" role="group" aria-labelledby={colorId}>
          {CATEGORY_COLORS.map((swatch) => (
            <button
              key={swatch.value}
              type="button"
              className="swatch"
              style={{ background: swatch.value }}
              aria-label={swatch.name}
              title={swatch.name}
              aria-pressed={color === swatch.value}
              onClick={() => setColor(swatch.value)}
            />
          ))}
          <label className="swatch-custom" title="Eigene Farbe wählen">
            <input type="color" value={color} onChange={(event) => setColor(event.target.value.toLowerCase())} />
            <span>Eigene</span>
          </label>
        </div>
      </div>

      <div className="field">
        <span className="field-label">Vorschau</span>
        <div>
          <CategoryChip category={{ name: name.trim() || 'Kategorie', color }} />
        </div>
      </div>
    </Modal>
  );
}
