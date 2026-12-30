import { BRAND_NAME } from '@podmesh/ui';
import {
  Check,
  Copy,
  Download,
  FolderInput,
  FolderOpen,
  House,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  Redo2,
  Search,
  Trash2,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { RefObject } from 'react';
import { PopoverMenu, MENU_WIDTH } from './PopoverMenu';
import { VaultSwitcher } from './VaultSwitcher';
import type { BoardFileNode, VaultMeta } from './vault';

interface TopbarProps {
  vaults: VaultMeta[];
  activeVaultId: string;
  onSwitchVault: (id: string) => void;
  onCreateVault: () => void;
  activeFile: BoardFileNode | undefined;
  saveFailed: boolean;
  onBackToVault: () => void;
  onRenameActive: (name: string) => string | null;
  onExport: () => void;
  onOpenQuickSwitcher: () => void;
  onOpenSidebar: () => void;
  onOpenInspector: () => void;
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  sidebarButtonRef: RefObject<HTMLButtonElement | null>;
  inspectorButtonRef: RefObject<HTMLButtonElement | null>;
  titleInputRef: RefObject<HTMLInputElement | null>;
  onDuplicateActive: () => void;
  onMoveActive: () => void;
  onShowActiveInFiles: () => void;
  onDeleteActive: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export function Topbar({
  vaults,
  activeVaultId,
  onSwitchVault,
  onCreateVault,
  activeFile,
  saveFailed,
  onBackToVault,
  onRenameActive,
  onExport,
  onOpenQuickSwitcher,
  onOpenSidebar,
  onOpenInspector,
  sidebarOpen,
  inspectorOpen,
  sidebarButtonRef,
  inspectorButtonRef,
  titleInputRef,
  onDuplicateActive,
  onMoveActive,
  onShowActiveInFiles,
  onDeleteActive,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: TopbarProps) {
  const overflowButtonRef = useRef<HTMLButtonElement>(null);
  const [titleDraft, setTitleDraft] = useState(activeFile?.name ?? '');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [overflowMenu, setOverflowMenu] = useState<{ x: number; y: number } | null>(null);
  const activeId = activeFile?.id;
  const activeName = activeFile?.name;
  const [syncedTitle, setSyncedTitle] = useState({ id: activeId, name: activeName });

  if (syncedTitle.id !== activeId || syncedTitle.name !== activeName) {
    setSyncedTitle({ id: activeId, name: activeName });
    setTitleDraft(activeName ?? '');
    setTitleError(null);
  }

  function commitTitle() {
    if (!activeFile) {
      return;
    }
    const trimmed = titleDraft.trim();
    if (trimmed === activeFile.name) {
      setTitleDraft(activeFile.name);
      setTitleError(null);
      return;
    }
    const error = onRenameActive(trimmed);
    if (error) {
      setTitleError(error);
      return;
    }
    setTitleError(null);
  }

  function openOverflowMenu() {
    const rect = overflowButtonRef.current?.getBoundingClientRect();
    if (rect) {
      setOverflowMenu({ x: rect.right - MENU_WIDTH, y: rect.bottom + 4 });
    }
  }

  return (
    <header className="topbar">
      <button
        ref={sidebarButtonRef}
        type="button"
        className="icon-button mobile-only"
        aria-label="Files and shapes"
        title="Files and shapes"
        aria-expanded={sidebarOpen}
        onClick={onOpenSidebar}
      >
        <PanelLeft size={16} aria-hidden="true" />
      </button>

      <span className="wordmark">{BRAND_NAME}</span>
      <VaultSwitcher
        vaults={vaults}
        activeVaultId={activeVaultId}
        onSwitch={onSwitchVault}
        onCreate={onCreateVault}
      />
      <button
        type="button"
        className="icon-button topbar-back"
        aria-label="Back to vault"
        title="Back to vault"
        disabled={!activeFile}
        onClick={onBackToVault}
      >
        <House size={16} aria-hidden="true" />
      </button>
      <span className="topbar-divider" aria-hidden="true" />

      <div className="board-identity">
        <label htmlFor="board-title" className="board-label">
          Board
        </label>
        {activeFile ? (
          <div className="title-field">
            <input
              ref={titleInputRef}
              id="board-title"
              className="board-title"
              type="text"
              value={titleDraft}
              maxLength={80}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={titleError ? true : undefined}
              aria-describedby={titleError ? 'title-error' : undefined}
              onChange={(event) => {
                setTitleDraft(event.target.value);
                if (titleError) {
                  setTitleError(null);
                }
              }}
              onBlur={commitTitle}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitTitle();
                }
                if (event.key === 'Escape') {
                  event.preventDefault();
                  setTitleDraft(activeFile.name);
                  setTitleError(null);
                }
              }}
            />
            {titleError && (
              <div id="title-error" className="title-error" role="alert">
                <TriangleAlert size={12} aria-hidden="true" />
                <span>{titleError}</span>
              </div>
            )}
          </div>
        ) : (
          <span className="board-title-empty">No board open</span>
        )}
      </div>

      {activeFile && (
        <span
          className={`save-state${saveFailed ? ' is-error' : ''}`}
          role="status"
          title={
            saveFailed
              ? 'Changes are not saved in this browser'
              : 'Board changes are saved in this browser'
          }
        >
          {saveFailed ? (
            <TriangleAlert size={14} aria-hidden="true" />
          ) : (
            <Check size={14} aria-hidden="true" />
          )}
          <span className="save-state-text">
            {saveFailed ? 'Unsaved changes' : 'Saved locally'}
          </span>
        </span>
      )}

      <div className="topbar-actions">
        <div className="topbar-undo-redo">
          <button
            type="button"
            className="icon-button"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            disabled={!canUndo}
            onClick={onUndo}
          >
            <Undo2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            disabled={!canRedo}
            onClick={onRedo}
          >
            <Redo2 size={16} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Quick switcher"
          title="Quick switcher (Ctrl/Cmd+O)"
          onClick={onOpenQuickSwitcher}
        >
          <Search size={16} aria-hidden="true" />
        </button>

        <button
          ref={inspectorButtonRef}
          type="button"
          className="icon-button mobile-only"
          aria-label="Inspector"
          title="Inspector"
          aria-expanded={inspectorOpen}
          onClick={onOpenInspector}
        >
          <PanelRight size={16} aria-hidden="true" />
        </button>

        {activeFile && (
          <>
            <button
              ref={overflowButtonRef}
              type="button"
              className="icon-button topbar-overflow"
              aria-label="Board actions"
              title="Board actions"
              aria-haspopup="menu"
              aria-expanded={overflowMenu !== null}
              onClick={openOverflowMenu}
            >
              <MoreHorizontal size={16} aria-hidden="true" />
            </button>
            {overflowMenu && (
              <PopoverMenu
                label="Board actions"
                position={overflowMenu}
                onClose={() => setOverflowMenu(null)}
                items={[
                  {
                    id: 'duplicate',
                    label: 'Duplicate board',
                    icon: <Copy size={14} aria-hidden="true" />,
                    onSelect: onDuplicateActive,
                  },
                  {
                    id: 'move',
                    label: 'Move to…',
                    icon: <FolderInput size={14} aria-hidden="true" />,
                    onSelect: onMoveActive,
                  },
                  {
                    id: 'show-in-files',
                    label: 'Show in Files',
                    icon: <FolderOpen size={14} aria-hidden="true" />,
                    onSelect: onShowActiveInFiles,
                  },
                  {
                    id: 'delete',
                    label: 'Delete board',
                    icon: <Trash2 size={14} aria-hidden="true" />,
                    danger: true,
                    separatorBefore: true,
                    onSelect: onDeleteActive,
                  },
                ]}
              />
            )}
          </>
        )}

        <button
          type="button"
          className="button-primary"
          title="Download Mermaid source (.mmd)"
          disabled={!activeFile}
          onClick={onExport}
        >
          <Download size={14} aria-hidden="true" />
          Export
        </button>
      </div>
    </header>
  );
}
