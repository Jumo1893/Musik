import type { LevelFilter, LevelOption } from '../lib/levels.ts';

interface LevelChipsProps {
  /** Wofür die Auswahl steht, für Screenreader */
  label: string;
  options: readonly LevelOption[];
  isChosen: (filter: LevelFilter) => boolean;
  onChoose: (filter: LevelFilter) => void;
}

/** Sternstufen als Knöpfe, jeweils mit der Zahl der Songs. Ob eine oder mehrere gewählt sein können, entscheidet die Seite. */
export function LevelChips({ label, options, isChosen, onChoose }: LevelChipsProps) {
  return (
    <div className="chip-list level-chips" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.filter}
          type="button"
          className="chip chip-toggle chip-plain"
          aria-pressed={isChosen(option.filter)}
          onClick={() => onChoose(option.filter)}
        >
          {option.label}
          <span className="chip-count">{option.count}</span>
        </button>
      ))}
    </div>
  );
}
