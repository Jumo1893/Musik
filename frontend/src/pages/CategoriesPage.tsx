import { useId, useMemo, useState } from 'react';
import { CircleAlert, Pencil, Plus, Shapes, Tags, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { errorMessage } from '../api.ts';
import { CategoryFormDialog, suggestCategoryColor } from '../components/CategoryFormDialog.tsx';
import { ConfirmDialog, Modal } from '../components/Modal.tsx';
import { CategoryChip, EmptyState, ErrorNote, Field, LoadingNote, PageHeader } from '../components/ui.tsx';
import {
  DEFAULT_MAX_FEATURES,
  describeShare,
  groupByKind,
  isCommon,
  KIND_LABELS,
  KIND_ORDER,
} from '../lib/categoryKinds.ts';
import { formatSongCount } from '../lib/format.ts';
import {
  useById,
  useCategories,
  useConvertCategoryToGenre,
  useDeleteCategory,
  useGenreIndex,
  useSetCategoryKinds,
  useSettings,
  useSongs,
  useUpdateSettings,
} from '../queries.ts';
import type { Category, CategoryKind, Song } from '../types.ts';

export function CategoriesPage() {
  const categories = useCategories();
  const songs = useSongs();
  const settings = useSettings();
  const deleteCategory = useDeleteCategory();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [converting, setConverting] = useState<Category | null>(null);
  const [convertedNote, setConvertedNote] = useState<string | null>(null);
  const songsById = useById(songs.data);

  const all = categories.data ?? [];
  const total = songs.data?.length ?? 0;

  return (
    <>
      <PageHeader
        title="Kategorien"
        subtitle="Merkmale und Anlässe, nach denen du Songs einordnest – die Grundlage für passende Playlists."
        actions={
          <button type="button" className="button button-primary" onClick={() => setEditing('new')}>
            <Plus size={16} aria-hidden />
            Neue Kategorie
          </button>
        }
      />

      {convertedNote && (
        <p className="form-success page-note" role="status">
          {convertedNote}
        </p>
      )}

      {categories.isPending ? (
        <LoadingNote label="Lade Kategorien …" />
      ) : categories.isError ? (
        <ErrorNote error={categories.error} onRetry={() => void categories.refetch()} />
      ) : all.length === 0 ? (
        <EmptyState icon={<Tags size={28} aria-hidden />} title="Noch keine Kategorien">
          <p>Leg zum Beispiel „groovy“, „episch“ oder „Roadtrip“ an und ordne deine Songs zu.</p>
          <button type="button" className="button button-primary" onClick={() => setEditing('new')}>
            <Plus size={16} aria-hidden />
            Erste Kategorie anlegen
          </button>
        </EmptyState>
      ) : (
        <>
          {settings.data && !settings.data.categoryKindsConfirmed && <ConfirmKinds categories={all} />}

          {groupByKind(all).map(({ kind, categories: members }) => (
            <section key={kind} className="kind-section" aria-labelledby={`kind-${kind}`}>
              <div className="kind-section-head">
                <div>
                  <h2 id={`kind-${kind}`}>{KIND_LABELS[kind].many}</h2>
                  <p className="kind-section-hint">{KIND_LABELS[kind].hint}</p>
                </div>
                {kind === 'feature' && (
                  <MaxFeaturesSetting value={settings.data?.maxFeaturesPerSong ?? DEFAULT_MAX_FEATURES} />
                )}
              </div>
              <ul className="category-grid">
                {members.map((category) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    total={total}
                    examples={category.exampleSongIds.map((id) => songsById.get(id)).filter((song) => song !== undefined)}
                    onEdit={() => setEditing(category)}
                    onDelete={() => setDeleting(category)}
                    onConvert={() => {
                      setConvertedNote(null);
                      setConverting(category);
                    }}
                  />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {editing && (
        <CategoryFormDialog
          category={editing === 'new' ? null : editing}
          suggestedColor={suggestCategoryColor(all)}
          onClose={() => setEditing(null)}
        />
      )}

      {converting && (
        <ConvertToGenreDialog
          category={converting}
          onClose={() => setConverting(null)}
          onConverted={(note) => {
            setConverting(null);
            setConvertedNote(note);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Kategorie löschen?"
          confirmLabel="Löschen"
          busy={deleteCategory.isPending}
          error={deleteCategory.isError ? errorMessage(deleteCategory.error) : null}
          onCancel={() => {
            deleteCategory.reset();
            setDeleting(null);
          }}
          onConfirm={() => deleteCategory.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        >
          {deleting.songCount > 0
            ? `„${deleting.name}“ wird bei ${formatSongCount(deleting.songCount)} entfernt. Die Songs selbst bleiben erhalten.`
            : `„${deleting.name}“ ist noch keinem Song zugeordnet.`}
        </ConfirmDialog>
      )}
    </>
  );
}

interface CategoryCardProps {
  category: Category;
  /** Songs der Bibliothek insgesamt */
  total: number;
  examples: Song[];
  onEdit: () => void;
  onDelete: () => void;
  onConvert: () => void;
}

function CategoryCard({ category, total, examples, onEdit, onDelete, onConvert }: CategoryCardProps) {
  const common = isCommon(category.songCount, total);
  return (
    <li className="card category-card">
      <div className="category-card-head">
        <CategoryChip category={category} />
        <span className="category-card-actions">
          <button type="button" className="icon-button" aria-label={`${category.name} bearbeiten`} title="Bearbeiten" onClick={onEdit}>
            <Pencil size={16} aria-hidden />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`${category.name} in ein Genre umwandeln`}
            title="In Genre umwandeln"
            onClick={onConvert}
          >
            <Shapes size={16} aria-hidden />
          </button>
          <button type="button" className="icon-button" aria-label={`${category.name} löschen`} title="Löschen" onClick={onDelete}>
            <Trash2 size={16} aria-hidden />
          </button>
        </span>
      </div>
      <p className="category-card-text">{category.description ?? <span className="muted">Ohne Beschreibung</span>}</p>
      {examples.length > 0 && (
        <p className="category-card-examples">z. B. {examples.map((song) => `„${song.title}“`).join(', ')}</p>
      )}
      {category.songCount > 0 ? (
        <Link className="category-card-count" to={`/songs?kategorie=${category.id}`}>
          {describeShare(category.songCount, total)}
        </Link>
      ) : (
        <span className="category-card-count muted">Noch kein Song</span>
      )}
      {common && (
        <p className="category-card-warning">
          <CircleAlert size={14} aria-hidden />
          Unterscheidet kaum: Ab 40 % der Songs hilft eine Kategorie beim Auswählen wenig.
        </p>
      )}
    </li>
  );
}

/** Einmal bestätigen, welche Art jede Kategorie hat; vorgeschlagen sind die Arten nach dem Namen. */
function ConfirmKinds({ categories }: { categories: Category[] }) {
  const setKinds = useSetCategoryKinds();
  const [draft, setDraft] = useState<Map<number, CategoryKind>>(() => new Map(categories.map((c) => [c.id, c.kind])));
  const sorted = useMemo(
    () =>
      [...categories].sort(
        (a, b) =>
          KIND_ORDER.indexOf(draft.get(a.id) ?? a.kind) - KIND_ORDER.indexOf(draft.get(b.id) ?? b.kind) ||
          a.name.localeCompare(b.name, 'de'),
      ),
    // Die Reihenfolge folgt dem Vorschlag, nicht jedem Klick – sonst springen die Zeilen.
    [categories],
  );

  return (
    <section className="card kinds-confirm" aria-labelledby="kinds-confirm-title">
      <h2 id="kinds-confirm-title">Arten prüfen</h2>
      <p>
        Kategorien haben jetzt eine Art: <strong>Merkmal</strong> (was einen Song ausmacht), <strong>Anlass</strong>{' '}
        (wofür du ihn hörst) oder <strong>Stimmung</strong> (bis das Stimmungsfeld sie ablöst). Je Song zählt die App die
        Merkmale mit. Die Arten sind nach dem Namen vorgeschlagen – passt das?
      </p>
      <ul className="kinds-confirm-list">
        {sorted.map((category) => (
          <li key={category.id}>
            <CategoryChip category={category} />
            <span className="segmented" role="group" aria-label={`Art von ${category.name}`}>
              {KIND_ORDER.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={(draft.get(category.id) ?? category.kind) === kind}
                  onClick={() => setDraft((current) => new Map(current).set(category.id, kind))}
                >
                  {KIND_LABELS[kind].one}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {setKinds.isError && (
        <p className="form-error" role="alert">
          {errorMessage(setKinds.error)}
        </p>
      )}
      <button
        type="button"
        className="button button-primary"
        disabled={setKinds.isPending}
        onClick={() =>
          setKinds.mutate(categories.map((category) => ({ categoryId: category.id, kind: draft.get(category.id) ?? category.kind })))
        }
      >
        Arten übernehmen
      </button>
    </section>
  );
}

/** Höchstzahl der Merkmale je Song */
function MaxFeaturesSetting({ value }: { value: number }) {
  const updateSettings = useUpdateSettings();
  const id = useId();
  return (
    <label className="max-features" htmlFor={id}>
      <span>Höchstens</span>
      <select
        id={id}
        className="input"
        value={value}
        disabled={updateSettings.isPending}
        onChange={(event) => updateSettings.mutate({ maxFeaturesPerSong: Number(event.target.value) })}
      >
        {Array.from({ length: 10 }, (_, index) => index + 1).map((count) => (
          <option key={count} value={count}>
            {count}
          </option>
        ))}
      </select>
      <span>{value === 1 ? 'Merkmal' : 'Merkmale'} je Song</span>
      {updateSettings.isError && (
        <span className="field-error" role="alert">
          {errorMessage(updateSettings.error)}
        </span>
      )}
    </label>
  );
}

interface ConvertToGenreDialogProps {
  category: Category;
  onClose: () => void;
  onConverted: (note: string) => void;
}

/** „In Genre umwandeln“: Alle Songs der Kategorie bekommen ein Genre, danach ist die Kategorie weg. */
function ConvertToGenreDialog({ category, onClose, onConverted }: ConvertToGenreDialogProps) {
  const genreIndex = useGenreIndex();
  const convert = useConvertCategoryToGenre();
  // „Filmmusik“ kennt die Genre-Liste als andere Schreibweise von „Soundtrack“. Der Vorschlag steht
  // im Feld, bis man selbst tippt – auch wenn die Genre-Liste erst nach dem Öffnen geladen ist.
  const [typed, setTyped] = useState<string | null>(null);
  const genre = typed ?? genreIndex.find(category.name)?.name ?? '';
  const [genreError, setGenreError] = useState<string | undefined>();
  const genreId = useId();
  const listId = useId();
  const known = genre.trim() === '' ? undefined : genreIndex.find(genre);

  function submit() {
    if (genre.trim() === '') {
      setGenreError('Bitte ein Genre angeben.');
      return;
    }
    setGenreError(undefined);
    convert.mutate(
      { id: category.id, genre: genre.trim() },
      {
        onSuccess: (result) => {
          const already = result.songCount - result.songsWithNewGenre;
          onConverted(
            `„${category.name}“ ist jetzt das Genre „${result.genre}“: ${formatSongCount(result.songsWithNewGenre)} neu` +
              (already > 0 ? `, ${formatSongCount(already)} ${already === 1 ? 'hatte' : 'hatten'} es schon.` : '.'),
          );
        },
      },
    );
  }

  return (
    <Modal
      title="In Genre umwandeln"
      onClose={onClose}
      onSubmit={submit}
      size="small"
      footer={
        <>
          {convert.isError && (
            <p className="form-error" role="alert">
              {errorMessage(convert.error)}
            </p>
          )}
          <button type="button" className="button" onClick={onClose} disabled={convert.isPending}>
            Abbrechen
          </button>
          <button type="submit" className="button button-primary" disabled={convert.isPending}>
            Umwandeln
          </button>
        </>
      }
    >
      <p className="modal-text">
        {category.songCount > 0
          ? `Alle ${formatSongCount(category.songCount)} mit „${category.name}“ bekommen das Genre, danach wird die Kategorie gelöscht.`
          : `„${category.name}“ trägt noch kein Song; die Kategorie wird nur gelöscht.`}
      </p>
      <Field
        label="Genre"
        htmlFor={genreId}
        error={genreError}
        hint={
          known
            ? known.name === genre.trim()
              ? 'Steht so in der Genre-Liste.'
              : `In der Genre-Liste heißt es „${known.name}“.`
            : 'Was die Genre-Liste nicht kennt, wird als eigenes Genre angelegt.'
        }
      >
        <input
          id={genreId}
          className="input"
          value={genre}
          maxLength={100}
          list={listId}
          data-autofocus
          placeholder="z. B. Soundtrack"
          onChange={(event) => setTyped(event.target.value)}
        />
      </Field>
      <datalist id={listId}>
        {genreIndex.search(genre, 30).map((option) => (
          <option key={option.name} value={option.name} />
        ))}
      </datalist>
    </Modal>
  );
}
