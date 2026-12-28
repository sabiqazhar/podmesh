import { BRAND_NAME } from '@podmesh/ui';
import { Check, Download, PanelLeft, PanelRight, Redo2, TriangleAlert, Undo2 } from 'lucide-react';
import type { RefObject } from 'react';

interface TopbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  onTitleBlur: () => void;
  saveFailed: boolean;
  onExport: () => void;
  onOpenPalette: () => void;
  onOpenInspector: () => void;
  paletteOpen: boolean;
  inspectorOpen: boolean;
  paletteButtonRef: RefObject<HTMLButtonElement | null>;
  inspectorButtonRef: RefObject<HTMLButtonElement | null>;
}

export function Topbar({
  title,
  onTitleChange,
  onTitleBlur,
  saveFailed,
  onExport,
  onOpenPalette,
  onOpenInspector,
  paletteOpen,
  inspectorOpen,
  paletteButtonRef,
  inspectorButtonRef,
}: TopbarProps) {
  return (
    <header className="topbar">
      <button
        ref={paletteButtonRef}
        type="button"
        className="icon-button mobile-only"
        aria-label="Shape palette"
        aria-expanded={paletteOpen}
        onClick={onOpenPalette}
      >
        <PanelLeft size={16} aria-hidden="true" />
      </button>

      <span className="wordmark">{BRAND_NAME}</span>
      <span className="topbar-divider" aria-hidden="true" />

      <div className="board-identity">
        <label htmlFor="board-title" className="board-label">
          Board
        </label>
        <input
          id="board-title"
          className="board-title"
          type="text"
          value={title}
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onTitleChange(event.target.value)}
          onBlur={onTitleBlur}
        />
      </div>

      <span
        className={`save-state${saveFailed ? ' is-error' : ''}`}
        role="status"
        title={
          saveFailed
            ? 'Changes are not saved in this browser'
            : 'Board settings are saved in this browser'
        }
      >
        {saveFailed ? (
          <TriangleAlert size={14} aria-hidden="true" />
        ) : (
          <Check size={14} aria-hidden="true" />
        )}
        <span className="save-state-text">
          {saveFailed ? 'Not saved locally' : 'Saved locally'}
        </span>
      </span>

      <div className="topbar-actions">
        {/* TODO(ticket 05): wire undo and redo once the document history exists. */}
        <div className="topbar-undo-redo">
          <button
            type="button"
            className="icon-button"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            disabled
          >
            <Undo2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            disabled
          >
            <Redo2 size={16} aria-hidden="true" />
          </button>
        </div>

        <button
          ref={inspectorButtonRef}
          type="button"
          className="icon-button mobile-only"
          aria-label="Inspector"
          aria-expanded={inspectorOpen}
          onClick={onOpenInspector}
        >
          <PanelRight size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="button-primary"
          title="Download Mermaid source (.mmd)"
          onClick={onExport}
        >
          <Download size={14} aria-hidden="true" />
          Export
        </button>
      </div>
    </header>
  );
}
