import { useId } from 'react';
import type { DragEvent as ReactDragEvent } from 'react';
import {
  PALETTE_GROUPS,
  PALETTE_SHAPES,
  SHAPE_DRAG_MIME,
  ShapePreview,
  type PaletteShape,
  type ShapeId,
} from './shapes';

interface PaletteProps {
  search: string;
  onSearchChange: (value: string) => void;
  activeShapeId?: ShapeId | null;
  hasBoard?: boolean;
  onShapeClick?: (shape: PaletteShape) => void;
  onShapeDragStart?: (shape: PaletteShape) => void;
  onShapeDragEnd?: () => void;
}

export function Palette({
  search,
  onSearchChange,
  activeShapeId = null,
  hasBoard = true,
  onShapeClick,
  onShapeDragStart,
  onShapeDragEnd,
}: PaletteProps) {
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

  function handleDragStart(event: ReactDragEvent<HTMLButtonElement>, shape: PaletteShape) {
    event.dataTransfer.setData(SHAPE_DRAG_MIME, shape.id);
    event.dataTransfer.setData('text/plain', shape.id);
    event.dataTransfer.effectAllowed = 'copy';
    onShapeDragStart?.(shape);
  }

  return (
    <div className="palette-content">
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
                  {shapes.map((shape) => {
                    const active = activeShapeId === shape.id;
                    return (
                      <li key={shape.id}>
                        <button
                          type="button"
                          className={`shape-row${active ? ' is-active' : ''}`}
                          aria-pressed={active}
                          disabled={!hasBoard}
                          draggable={hasBoard}
                          onClick={() => onShapeClick?.(shape)}
                          onDragStart={(event) => handleDragStart(event, shape)}
                          onDragEnd={() => onShapeDragEnd?.()}
                        >
                          <ShapePreview shape={shape.id} />
                          <span>{shape.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        )}
      </div>

      <p className="palette-note">
        Drag a shape onto the canvas, or click a shape to place it at the center of the viewport.
      </p>
    </div>
  );
}
