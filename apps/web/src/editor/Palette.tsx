import { useId } from 'react';
import { PALETTE_GROUPS, PALETTE_SHAPES, ShapePreview } from './shapes';
import type { PanelDismiss } from './types';

interface PaletteProps {
  search: string;
  onSearchChange: (value: string) => void;
  dismiss: PanelDismiss;
}

export function Palette({ search, onSearchChange, dismiss }: PaletteProps) {
  const searchId = useId();
  const query = search.trim().toLowerCase();
  const matches = PALETTE_SHAPES.filter((shape) => {
    if (query === '') {
      return true;
    }
    return (
      shape.label.toLowerCase().includes(query) ||
      shape.keywords.some((keyword) => keyword.includes(query))
    );
  });

  return (
    <div className="panel palette-panel">
      <div className="panel-header">
        <h2 className="panel-title">Shapes</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={dismiss.label}
          title={dismiss.label}
          onClick={dismiss.onClick}
          autoFocus={dismiss.autoFocus}
        >
          {dismiss.icon}
        </button>
      </div>

      <div className="palette-search">
        <label htmlFor={searchId} className="field-label">
          Search shapes
        </label>
        <input
          id={searchId}
          className="text-input"
          type="search"
          placeholder="Process, decision, database"
          autoComplete="off"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <div className="palette-list">
        {matches.length === 0 ? (
          <p className="palette-empty">
            No shapes match "{search.trim()}". Clear the search to see all shapes.
          </p>
        ) : (
          PALETTE_GROUPS.map((group) => {
            const shapes = matches.filter((shape) => shape.group === group);
            if (shapes.length === 0) {
              return null;
            }
            return (
              <section key={group} className="palette-group">
                <h3 className="palette-group-title">{group}</h3>
                <ul className="shape-list">
                  {shapes.map((shape) => (
                    <li key={shape.id} className="shape-row">
                      <ShapePreview shape={shape.id} />
                      <span>{shape.label}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </div>

      {/* TODO(ticket 04): make shape rows draggable/clickable to place nodes on the canvas. */}
      <p className="palette-note">Shape placement on the canvas is coming soon.</p>
    </div>
  );
}
