import { RotateCcw, TriangleAlert } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import type { Doc } from 'yjs';
import type { BoardScene } from './document';
import { FileExplorer } from './FileExplorer';
import { Outline } from './Outline';
import { Palette } from './Palette';
import { TrashView } from './TrashView';
import { nextTablistIndex } from './tablistKeys';
import type { PaletteShape, ShapeId } from './shapes';
import type { PanelDismiss } from './types';
import { getTrashItems, type SidebarTab, type VaultState } from './vault';

const SIDEBAR_TABS: ReadonlyArray<{ id: SidebarTab; label: string }> = [
  { id: 'files', label: 'Files' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'outline', label: 'Outline' },
];

interface VaultSidebarProps {
  vault: VaultState;
  sidebarTab: SidebarTab;
  trashOpen: boolean;
  selectedId: string | null;
  dirtyFileId: string | null;
  search: string;
  onSearchChange: (value: string) => void;
  activeShapeId: ShapeId | null;
  hasBoard: boolean;
  boardScene: BoardScene;
  boardDoc: Doc | null;
  selectedNodeIds: string[];
  onNodeSelectionChange: (ids: string[]) => void;
  onShapeClick: (shape: PaletteShape) => void;
  onShapeDragStart: (shape: PaletteShape) => void;
  onShapeDragEnd: () => void;
  onSidebarTabChange: (tab: SidebarTab) => void;
  onTrashOpenChange: (open: boolean) => void;
  onSelect: (id: string | null) => void;
  onOpenFile: (id: string) => void;
  onToggleFolder: (id: string) => void;
  onCreateBoard: (parentId: string | null) => string | null;
  onCreateFolder: (parentId: string | null) => string | null;
  onCollapseAll: () => void;
  onRename: (id: string, name: string) => string | null;
  onDuplicate: (id: string) => void;
  onMoveRequest: (id: string) => void;
  onMoveNode: (id: string, targetParentId: string | null) => void;
  onExport: (id: string) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onDeletePermanently: (id: string) => void;
  loadError: string | null;
  onRetryLoad: () => void;
  onResetVault: () => void;
  dismiss: PanelDismiss;
}

function VaultLoadError({
  message,
  onRetry,
  onReset,
}: {
  message: string;
  onRetry: () => void;
  onReset: () => void;
}) {
  return (
    <div className="vault-load-error">
      <TriangleAlert size={16} aria-hidden="true" />
      <p role="alert">{message}</p>
      <div className="vault-load-error-actions">
        <button type="button" className="button-secondary" onClick={onRetry}>
          <RotateCcw size={14} aria-hidden="true" />
          Retry
        </button>
        <button type="button" className="button-danger" onClick={onReset}>
          Reset vault
        </button>
      </div>
    </div>
  );
}

export function VaultSidebar({
  vault,
  sidebarTab,
  trashOpen,
  selectedId,
  dirtyFileId,
  search,
  onSearchChange,
  activeShapeId,
  hasBoard,
  boardScene,
  boardDoc,
  selectedNodeIds,
  onNodeSelectionChange,
  onShapeClick,
  onShapeDragStart,
  onShapeDragEnd,
  onSidebarTabChange,
  onTrashOpenChange,
  onSelect,
  onOpenFile,
  onToggleFolder,
  onCreateBoard,
  onCreateFolder,
  onCollapseAll,
  onRename,
  onDuplicate,
  onMoveRequest,
  onMoveNode,
  onExport,
  onDelete,
  onRestore,
  onDeletePermanently,
  loadError,
  onRetryLoad,
  onResetVault,
  dismiss,
}: VaultSidebarProps) {
  function selectTab(tab: SidebarTab) {
    if (tab === 'files' && trashOpen) {
      onTrashOpenChange(false);
    }
    onSidebarTabChange(tab);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const nextIndex = nextTablistIndex(event.key, index, SIDEBAR_TABS.length);
    if (nextIndex === null) {
      return;
    }
    event.preventDefault();
    const nextTab = SIDEBAR_TABS[nextIndex];
    if (!nextTab) {
      return;
    }
    selectTab(nextTab.id);
    document.getElementById(`sidebar-tab-${nextTab.id}`)?.focus();
  }

  const trashItems = getTrashItems(vault);

  return (
    <div className="panel vault-sidebar">
      <div className="sidebar-header">
        <div className="sidebar-tabs" role="tablist" aria-label="Sidebar views">
          {SIDEBAR_TABS.map((tab, index) => {
            const selected = sidebarTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`sidebar-tab-${tab.id}`}
                type="button"
                role="tab"
                className="sidebar-tab"
                aria-selected={selected}
                aria-controls="sidebar-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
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

      <div
        id="sidebar-panel"
        className="sidebar-content"
        role="tabpanel"
        aria-labelledby={`sidebar-tab-${sidebarTab}`}
      >
        {loadError ? (
          <VaultLoadError message={loadError} onRetry={onRetryLoad} onReset={onResetVault} />
        ) : sidebarTab === 'files' ? (
          trashOpen ? (
            <TrashView
              items={trashItems}
              onBack={() => onTrashOpenChange(false)}
              onRestore={onRestore}
              onDeletePermanently={onDeletePermanently}
            />
          ) : (
            <FileExplorer
              vault={vault}
              selectedId={selectedId}
              dirtyFileId={dirtyFileId}
              onSelect={onSelect}
              onOpenFile={onOpenFile}
              onToggleFolder={onToggleFolder}
              onCreateBoard={onCreateBoard}
              onCreateFolder={onCreateFolder}
              onCollapseAll={onCollapseAll}
              onRename={onRename}
              onDuplicate={onDuplicate}
              onMoveRequest={onMoveRequest}
              onMoveNode={onMoveNode}
              onExport={onExport}
              onDelete={onDelete}
              onTrashOpenChange={onTrashOpenChange}
              trashCount={trashItems.length}
            />
          )
        ) : sidebarTab === 'shapes' ? (
          <Palette
            search={search}
            onSearchChange={onSearchChange}
            activeShapeId={activeShapeId}
            hasBoard={hasBoard}
            onShapeClick={onShapeClick}
            onShapeDragStart={onShapeDragStart}
            onShapeDragEnd={onShapeDragEnd}
          />
        ) : (
          <Outline
            hasBoard={hasBoard}
            scene={boardScene}
            doc={boardDoc}
            selectedIds={selectedNodeIds}
            onSelectionChange={onNodeSelectionChange}
          />
        )}
      </div>
    </div>
  );
}
