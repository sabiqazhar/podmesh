import { FolderOpen, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import type { Shape } from '@podmesh/model';
import type { Doc } from 'yjs';
import { DIRECTION_OPTIONS, type Direction } from './board';
import type { SceneNode } from './document';
import { setNodeStyle, updateNodeClasses, updateNodeLabel, updateNodeShape } from './document';
import { PALETTE_SHAPES } from './shapes';
import type { PanelDismiss } from './types';
import type { BoardFileNode } from './vault';

const SHAPE_OPTIONS = PALETTE_SHAPES.filter(
  (shape): shape is typeof shape & { id: Shape } => shape.id !== 'group',
);

interface InspectorProps {
  activeFile: BoardFileNode | undefined;
  folderPath: string;
  selectedNodes: SceneNode[];
  doc: Doc | null;
  onDirectionChange: (direction: Direction) => void;
  onShowGridChange: (showGrid: boolean) => void;
  onShowInFiles: () => void;
  onDeleteSelection: () => void;
  dismiss: PanelDismiss;
}

function DraftInput({
  label,
  value,
  placeholder,
  onCommit,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onCommit: (value: string) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);

  if (synced !== value) {
    setSynced(value);
    setDraft(value);
  }

  function commit() {
    if (draft !== value) {
      onCommit(draft);
    }
  }

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        className="text-input"
        type="text"
        value={draft}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            setDraft(value);
          }
        }}
      />
    </div>
  );
}

function NodePanel({
  node,
  doc,
  onDeleteSelection,
}: {
  node: SceneNode;
  doc: Doc;
  onDeleteSelection: () => void;
}) {
  const shapeId = useId();

  return (
    <>
      <DraftInput
        label="Label"
        value={node.label}
        onCommit={(value) => updateNodeLabel(doc, node.id, value)}
      />

      <div className="field">
        <label htmlFor={shapeId} className="field-label">
          Shape
        </label>
        <select
          id={shapeId}
          className="select-input"
          value={node.shape}
          onChange={(event) => updateNodeShape(doc, node.id, event.target.value as Shape)}
        >
          {SHAPE_OPTIONS.map((shape) => (
            <option key={shape.id} value={shape.id}>
              {shape.label}
            </option>
          ))}
        </select>
      </div>

      <DraftInput
        label="Classes"
        value={node.classes.join(', ')}
        placeholder="primary, danger"
        onCommit={(value) => updateNodeClasses(doc, node.id, value.split(','))}
      />

      <details className="inspector-advanced">
        <summary>Advanced styles</summary>
        <div className="inspector-advanced-body">
          <DraftInput
            label="Fill"
            value={node.styles.fill ?? ''}
            placeholder="Default"
            onCommit={(value) => setNodeStyle(doc, node.id, 'fill', value)}
          />
          <DraftInput
            label="Border"
            value={node.styles.stroke ?? ''}
            placeholder="Default"
            onCommit={(value) => setNodeStyle(doc, node.id, 'stroke', value)}
          />
          <DraftInput
            label="Text"
            value={node.styles.color ?? ''}
            placeholder="Default"
            onCommit={(value) => setNodeStyle(doc, node.id, 'color', value)}
          />
        </div>
      </details>

      <div className="inspector-danger">
        <button type="button" className="button-danger" onClick={onDeleteSelection}>
          <Trash2 size={14} aria-hidden="true" />
          Delete node
        </button>
      </div>
    </>
  );
}

export function Inspector({
  activeFile,
  folderPath,
  selectedNodes,
  doc,
  onDirectionChange,
  onShowGridChange,
  onShowInFiles,
  onDeleteSelection,
  dismiss,
}: InspectorProps) {
  const selectedNode = selectedNodes.length === 1 ? selectedNodes[0] : undefined;
  const title = !activeFile
    ? 'Board'
    : selectedNode
      ? 'Node'
      : selectedNodes.length > 1
        ? 'Selection'
        : 'Board';

  return (
    <div className="panel inspector-panel">
      <div className="panel-header">
        <h2 className="panel-title">{title}</h2>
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
        {!activeFile ? (
          <p className="inspector-hint">
            No board open. Select a board or create one in the Files tab.
          </p>
        ) : selectedNode && doc ? (
          <NodePanel
            key={selectedNode.id}
            node={selectedNode}
            doc={doc}
            onDeleteSelection={onDeleteSelection}
          />
        ) : selectedNodes.length > 1 ? (
          <>
            <p className="inspector-selection-summary">
              {selectedNodes.length} nodes selected. Drag any selected node to move the selection
              together.
            </p>
            <div className="inspector-danger">
              <button type="button" className="button-danger" onClick={onDeleteSelection}>
                <Trash2 size={14} aria-hidden="true" />
                Delete selection
              </button>
            </div>
          </>
        ) : (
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

            <p className="inspector-hint">
              Select a node to edit its label, shape, and styles. Double-click the canvas or press N
              to add a node.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
