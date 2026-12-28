import { FolderOpen } from 'lucide-react';
import { DIRECTION_OPTIONS, type Direction } from './board';
import type { PanelDismiss } from './types';
import type { BoardFileNode } from './vault';

interface InspectorProps {
  activeFile: BoardFileNode | undefined;
  folderPath: string;
  onDirectionChange: (direction: Direction) => void;
  onShowGridChange: (showGrid: boolean) => void;
  onShowInFiles: () => void;
  dismiss: PanelDismiss;
}

export function Inspector({
  activeFile,
  folderPath,
  onDirectionChange,
  onShowGridChange,
  onShowInFiles,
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
        {activeFile ? (
          <>
            <fieldset className="field">
              <legend className="field-label">Diagram direction</legend>
              <div className="direction-options">
                {DIRECTION_OPTIONS.map((option) => (
                  <label key={option.value} className="direction-option">
                    <input
                      type="radio"
                      name="diagram-direction"
                      value={option.value}
                      checked={activeFile.direction === option.value}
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
                  checked={activeFile.showGrid}
                  onChange={(event) => onShowGridChange(event.target.checked)}
                />
                <span>Show dot grid</span>
              </label>
            </div>

            <div className="field">
              <span className="field-label">File location</span>
              <p className="file-location-path">{folderPath}</p>
              <button type="button" className="button-secondary" onClick={onShowInFiles}>
                <FolderOpen size={14} aria-hidden="true" />
                Show in Files
              </button>
            </div>

            {/* TODO(ticket 05): replace the hint with node and edge property fields once selection exists. */}
            <p className="inspector-hint">
              Select a node or edge to edit its properties. Selection is coming soon with the canvas
              editor.
            </p>
          </>
        ) : (
          <p className="inspector-hint">
            No board open. Select a board or create one in the Files tab.
          </p>
        )}
      </div>
    </div>
  );
}
