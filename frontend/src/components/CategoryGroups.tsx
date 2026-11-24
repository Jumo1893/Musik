// Kategorien nach Art getrennt (Merkmale, Anlässe, Stimmungen), jede Art mit kleiner Überschrift.
// Song-Dialog, Filter der Songliste und Generator zeigen ihre Chips damit gleich.

import { useId, type ReactNode } from 'react';
import { groupByKind, KIND_LABELS } from '../lib/categoryKinds.ts';
import type { Category, CategoryKind } from '../types.ts';

interface CategoryGroupsProps {
  categories: readonly Category[];
  renderChip: (category: Category) => ReactNode;
  /** Beschriftung der ganzen Auswahl für Screenreader */
  label: string;
  /** Ergänzung zur Überschrift einer Art, etwa „2 von 3“ bei den Merkmalen */
  headingNote?: (kind: CategoryKind) => ReactNode;
  /** Steht unter den Gruppen, etwa „ohne Kategorie“ oder „Neue Kategorie“ */
  children?: ReactNode;
}

export function CategoryGroups({ categories, renderChip, label, headingNote, children }: CategoryGroupsProps) {
  const id = useId();
  return (
    <div className="kind-groups" role="group" aria-label={label}>
      {groupByKind(categories).map(({ kind, categories: members }) => (
        <div key={kind} className="kind-group" role="group" aria-labelledby={`${id}-${kind}`}>
          <span className="kind-heading" id={`${id}-${kind}`} title={KIND_LABELS[kind].hint}>
            {KIND_LABELS[kind].many}
            {headingNote?.(kind)}
          </span>
          <div className="chip-list">{members.map(renderChip)}</div>
        </div>
      ))}
      {children}
    </div>
  );
}
