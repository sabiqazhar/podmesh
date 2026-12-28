import { DIRECTION_OPTIONS, type Direction } from './board';
import type { PanelDismiss } from './types';

interface InspectorProps {
  direction: Direction;
  onDirectionChange: (direction: Direction) => void;
  showGrid: boolean;
  onShowGridChange: (showGrid: boolean) => void;
  dismiss: PanelDismiss;
}

export function Inspector({
  direction,
  onDirectionChange,
  showGrid,
  onShowGridChange,
  dismiss,
}: InspectorProps) {
  return (
    <div className="panel inspector-panel">
      <div className="panel-header">
        <h2 className="panel-title">Board</h2>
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

      <div className="panel-body">
        <fieldset className="field">
          <legend className="field-label">Diagram direction</legend>
          <div className="direction-options">
            {DIRECTION_OPTIONS.map((option) => (
              <label key={option.value} className="direction-option">
                <input
                  type="radio"
                  name="diagram-direction"
                  value={option.value}
                  checked={direction === option.value}
                  onChange={() => onDirectionChange(option.value)}
                />
                <span className="direction-option-face">{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="field">
          <span className="field-label">Canvas</span>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(event) => onShowGridChange(event.target.checked)}
            />
            <span>Show dot grid</span>
          </label>
        </div>

        {/* TODO(ticket 05): replace the hint with node and edge property fields once selection exists. */}
        <p className="inspector-hint">
          Select a node or edge to edit its properties. Selection is coming soon with the canvas
          editor.
        </p>
      </div>
    </div>
  );
}
