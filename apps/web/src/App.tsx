import { serializeMermaid } from '@podmesh/model';
import { Files, PanelLeftClose, PanelRightClose, PanelRightOpen, Shapes, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Doc } from 'yjs';
import { Canvas, type CanvasStatus, type PlacementState } from './editor/Canvas';
import { CodePanel } from './editor/CodePanel';
import { Inspector } from './editor/Inspector';
import { MoveToDialog } from './editor/MoveToDialog';
import { QuickSwitcher } from './editor/QuickSwitcher';
import { SessionTabs } from './editor/SessionTabs';
import { Toast, type ToastMessage } from './editor/Toast';
import { Topbar } from './editor/Topbar';
import { VaultSidebar } from './editor/VaultSidebar';
import { downloadMermaid, mermaidSource, type Direction } from './editor/board';
import {
  createBoardDoc,
  getBoardDirection,
  materializeModel,
  removeSelection,
  setBoardDirection,
} from './editor/document';
import { useBoardHistory } from './editor/history';
import type { PaletteShape } from './editor/shapes';
import { useBoardScene } from './editor/useBoardScene';
import {
  closeTab,
  createBoard,
  createFolder,
  createVault,
  deletePermanently,
  duplicateBoard,
  getActiveFile,
  getActiveVault,
  getFolderPath,
  getNode,
  goToVault,
  moveNode,
  openBoard,
  renameNode,
  restoreNode,
  revealNode,
  setSidebarTab,
  switchVault,
  trashNode,
  updateActiveVaultState,
  updateBoardSettings,
  type SidebarTab,
  type VaultState,
  type VaultWorkspace,
} from './editor/vault';
import { loadWorkspace, resetWorkspace, saveWorkspace } from './editor/vaultStorage';

type MobilePanel = 'sidebar' | 'inspector' | null;

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
}

export function App() {
  const [initialLoad] = useState(() => loadWorkspace());
  const [workspace, setWorkspace] = useState<VaultWorkspace>(initialLoad.workspace);
  const [loadError, setLoadError] = useState<string | null>(initialLoad.error);
  const vault = getActiveVault(workspace).state;
  const vaultRef = useRef(vault);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    () => getActiveFile(getActiveVault(initialLoad.workspace).state)?.id ?? null,
  );
  const [saveFailed, setSaveFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [codePanelExpanded, setCodePanelExpanded] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false);
  const [moveTargetId, setMoveTargetId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [placement, setPlacement] = useState<PlacementState | null>(null);
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);
  const [canvasStatus, setCanvasStatus] = useState<CanvasStatus>({
    zoom: 1,
    selectionLabel: 'No selection',
    placementLabel: null,
    modeLabel: null,
  });
  const sidebarButtonRef = useRef<HTMLButtonElement>(null);
  const inspectorButtonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const titleFocusIdRef = useRef<string | null>(null);
  const lastPanelRef = useRef<Exclude<MobilePanel, null> | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastCounterRef = useRef(0);
  const placementTokenRef = useRef(0);
  const docsRef = useRef<Map<string, Doc>>(new Map());

  const activeFile = getActiveFile(vault);
  let activeDoc = activeFile ? (docsRef.current.get(activeFile.id) ?? null) : null;
  if (activeFile && !activeDoc) {
    activeDoc = createBoardDoc({ direction: activeFile.direction, title: activeFile.name });
    docsRef.current.set(activeFile.id, activeDoc);
  }
  const scene = useBoardScene(activeDoc);
  const history = useBoardHistory(activeDoc);
  const selectedNodes = selectedNodeIds.flatMap((id) => {
    const node = scene.nodes.find((candidate) => candidate.id === id);
    return node ? [node] : [];
  });
  const validSelectedNodeIds = selectedNodes.map((node) => node.id);
  const selectedEdges = selectedEdgeIds.flatMap((id) => {
    const edge = scene.model.edges.find((candidate) => candidate.id === id);
    return edge ? [edge] : [];
  });
  const validSelectedEdgeIds = selectedEdges.map((edge) => edge.id);

  useEffect(() => {
    setSelectedNodeIds([]);
    setSelectedEdgeIds([]);
  }, [activeDoc]);

  useEffect(() => {
    vaultRef.current = vault;
  }, [vault]);

  useEffect(() => {
    if (!activeDoc || !activeFile) return;
    if (getBoardDirection(activeDoc) !== activeFile.direction) {
      setBoardDirection(activeDoc, activeFile.direction);
    }
  }, [activeDoc, activeFile?.direction]);

  useEffect(() => {
    setPlacement(null);
  }, [activeFile?.id]);

  const handleCanvasStatus = useCallback((status: CanvasStatus) => {
    setCanvasStatus(status);
  }, []);

  useEffect(() => {
    if (loadError) {
      return;
    }
    setSaveFailed(!saveWorkspace(workspace));
  }, [workspace, loadError]);

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    function handleQuickSwitcherShortcut(event: KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'o'
      ) {
        event.preventDefault();
        setQuickSwitcherOpen(true);
      }
    }
    window.addEventListener('keydown', handleQuickSwitcherShortcut);
    return () => window.removeEventListener('keydown', handleQuickSwitcherShortcut);
  }, []);

  useEffect(() => {
    if (!mobilePanel) {
      if (lastPanelRef.current) {
        const trigger =
          lastPanelRef.current === 'sidebar'
            ? sidebarButtonRef.current
            : inspectorButtonRef.current;
        lastPanelRef.current = null;
        trigger?.focus();
      }
      return;
    }

    lastPanelRef.current = mobilePanel;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobilePanel(null);
      }
    }

    const desktop = window.matchMedia('(min-width: 1024px)');
    function handleViewportChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setMobilePanel(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    desktop.addEventListener('change', handleViewportChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      desktop.removeEventListener('change', handleViewportChange);
    };
  }, [mobilePanel]);

  function announce(message: string) {
    setAnnouncement(message);
  }

  function setVault(update: VaultState | ((current: VaultState) => VaultState)) {
    setWorkspace((current) => updateActiveVaultState(current, update));
  }

  function showToast(message: string, options?: { actionLabel?: string; onAction?: () => void }) {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastCounterRef.current += 1;
    const next: ToastMessage = { id: toastCounterRef.current, message, ...options };
    setToast(next);
    const duration = options?.actionLabel ? 7000 : 5000;
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast((current) => (current?.id === next.id ? null : current));
    }, duration);
  }

  function dismissToast() {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }

  function handleToastAction() {
    if (!toast) {
      return;
    }
    const action = toast.onAction;
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
    action?.();
  }

  function focusCanvas() {
    window.requestAnimationFrame(() => canvasRef.current?.focus());
  }

  function focusExplorer() {
    if (isMobileViewport()) {
      setMobilePanel('sidebar');
      setSidebarCollapsed(false);
    } else if (sidebarCollapsed) {
      setSidebarCollapsed(false);
    }
    window.requestAnimationFrame(() => {
      const tab = document.getElementById('sidebar-tab-files');
      if (tab instanceof HTMLElement) {
        tab.focus();
        return;
      }
      document.getElementById('file-tree')?.focus();
    });
  }

  function expandSidebarTo(tab: SidebarTab) {
    setSidebarCollapsed(false);
    if (tab === 'files') {
      setTrashOpen(false);
    }
    setVault((current) => setSidebarTab(current, tab));
    window.requestAnimationFrame(() => {
      document.getElementById(`sidebar-tab-${tab}`)?.focus();
    });
  }

  function handleOpenFile(id: string) {
    const next = openBoard(vaultRef.current, id);
    if (next !== vaultRef.current) {
      setVault(next);
      setSelectedNodeId(id);
    }
  }

  function handleToggleFolder(id: string) {
    setVault((current) => {
      const node = getNode(current, id);
      if (!node || node.kind !== 'folder' || node.trashedAt !== null) {
        return current;
      }
      const expandedFolderIds = current.expandedFolderIds.includes(id)
        ? current.expandedFolderIds.filter((folderId) => folderId !== id)
        : [...current.expandedFolderIds, id];
      return { ...current, expandedFolderIds };
    });
  }

  function handleCollapseAll() {
    setVault((current) => ({ ...current, expandedFolderIds: [] }));
  }

  function handleCreateBoard(parentId: string | null, focusTitle = true): string | null {
    const result = createBoard(vaultRef.current, parentId);
    if (!result.id) {
      if (result.error) {
        showToast(result.error);
      }
      return null;
    }
    if (focusTitle) {
      titleFocusIdRef.current = result.id;
    }
    setVault(result.state);
    setSelectedNodeId(result.id);
    return result.id;
  }

  function handleNewBoardInActiveFolder(): string | null {
    const active = getActiveFile(vaultRef.current);
    return handleCreateBoard(active?.parentId ?? null, false);
  }

  function handleSwitchVault(id: string) {
    const next = switchVault(workspace, id);
    if (next === workspace) {
      return;
    }
    setWorkspace(next);
    setSelectedNodeId(getActiveFile(getActiveVault(next).state)?.id ?? null);
    setSearch('');
    setTrashOpen(false);
    announce(`Switched to vault "${getActiveVault(next).name}"`);
  }

  function handleCreateVault() {
    const result = createVault(workspace);
    if (!result.id) {
      showToast(result.error ?? 'Could not create vault.');
      return;
    }
    setWorkspace(result.workspace);
    setSelectedNodeId(null);
    setSearch('');
    setTrashOpen(false);
    announce(`Created vault "${getActiveVault(result.workspace).name}"`);
  }

  function handleRetryLoad() {
    const result = loadWorkspace();
    setWorkspace(result.workspace);
    setLoadError(result.error);
    setSelectedNodeId(getActiveFile(getActiveVault(result.workspace).state)?.id ?? null);
  }

  function handleResetVault() {
    const result = resetWorkspace();
    setWorkspace(result.workspace);
    setLoadError(result.error);
    setSaveFailed(false);
    setSelectedNodeId(null);
    setSearch('');
    setTrashOpen(false);
  }

  function handleCreateFolder(parentId: string | null): string | null {
    const result = createFolder(vaultRef.current, parentId);
    if (!result.id) {
      if (result.error) {
        showToast(result.error);
      }
      return null;
    }
    setVault(result.state);
    setSelectedNodeId(result.id);
    return result.id;
  }

  function handleRenameNode(id: string, name: string): string | null {
    const result = renameNode(vaultRef.current, id, name);
    if (result.error) {
      return result.error;
    }
    setVault(result.state);
    announce(`Renamed to "${name.trim()}"`);
    return null;
  }

  function handleRenameActive(name: string): string | null {
    const active = getActiveFile(vaultRef.current);
    if (!active) {
      return 'Board not found.';
    }
    return handleRenameNode(active.id, name);
  }

  function handleDuplicateBoard(id: string) {
    const result = duplicateBoard(vaultRef.current, id);
    if (!result.id) {
      if (result.error) {
        showToast(result.error);
      }
      return;
    }
    setVault(result.state);
    setSelectedNodeId(result.id);
    const copy = getNode(result.state, result.id);
    showToast(`Duplicated as "${copy?.name ?? 'board'}"`);
  }

  function handleMoveNode(id: string, targetParentId: string | null) {
    const current = vaultRef.current;
    const node = getNode(current, id);
    const result = moveNode(current, id, targetParentId);
    if (result.error) {
      showToast(result.error);
      return;
    }
    setVault(result.state);
    const destination =
      targetParentId === null ? 'Vault root' : getFolderPath(result.state, targetParentId);
    showToast(`Moved "${node?.name ?? 'Item'}" to ${destination}`);
  }

  function handleExportBoard(id: string) {
    const node = getNode(vaultRef.current, id);
    if (!node || node.kind !== 'file' || node.trashedAt !== null) {
      return;
    }
    const boardDoc = docsRef.current.get(id);
    const text = boardDoc ? serializeMermaid(materializeModel(boardDoc)).text : mermaidSource(node);
    downloadMermaid(text);
    showToast('Exported diagram.mmd');
  }

  function handleRestoreNode(rootId: string, knownName?: string) {
    const current = vaultRef.current;
    const node = getNode(current, rootId);
    const result = restoreNode(current, rootId);
    if (result.error) {
      showToast(result.error);
      return;
    }
    setVault(result.state);
    setSelectedNodeId(rootId);
    const restored = getNode(result.state, rootId);
    showToast(`Restored "${restored?.name ?? knownName ?? node?.name ?? 'Item'}"`);
  }

  function handleDeleteSelection() {
    if (!activeDoc || (validSelectedNodeIds.length === 0 && validSelectedEdgeIds.length === 0)) {
      return;
    }
    removeSelection(activeDoc, validSelectedNodeIds, validSelectedEdgeIds);
    setSelectedNodeIds([]);
    setSelectedEdgeIds([]);
  }

  function handleNodeSelectionChange(ids: string[]) {
    setSelectedNodeIds(ids);
    setSelectedEdgeIds([]);
  }

  function handleDeleteNode(id: string) {
    const current = vaultRef.current;
    const node = getNode(current, id);
    if (!node || node.trashedAt !== null) {
      return;
    }
    const result = trashNode(current, id);
    if (result.error || !result.rootId) {
      if (result.error) {
        showToast(result.error);
      }
      return;
    }
    setVault(result.state);
    const stillSelected = selectedNodeId ? getNode(result.state, selectedNodeId) : undefined;
    setSelectedNodeId(
      stillSelected && stillSelected.trashedAt === null
        ? selectedNodeId
        : result.state.activeFileId,
    );
    const rootId = result.rootId;
    showToast('Moved to Trash', {
      actionLabel: 'Undo',
      onAction: () => handleRestoreNode(rootId, node.name),
    });
  }

  function handleDeletePermanently(id: string) {
    const current = vaultRef.current;
    const node = getNode(current, id);
    const result = deletePermanently(current, id);
    if (result.error) {
      showToast(result.error);
      return;
    }
    setVault(result.state);
    showToast(`Deleted "${node?.name ?? 'Item'}" permanently`);
  }

  function handleShowInFiles(id: string) {
    setVault((current) => revealNode(current, id));
    setSelectedNodeId(id);
    setTrashOpen(false);
    setSidebarCollapsed(false);
    if (isMobileViewport()) {
      setMobilePanel('sidebar');
    }
    window.requestAnimationFrame(() => {
      const row = document.getElementById(`tree-row-${id}`);
      if (row instanceof HTMLElement) {
        row.focus();
        return;
      }
      const tab = document.getElementById('sidebar-tab-files');
      if (tab instanceof HTMLElement) {
        tab.focus();
      }
    });
  }

  function handleBackToVault() {
    setVault(goToVault(vaultRef.current));
    setSelectedNodeId(null);
    setTrashOpen(false);
    focusExplorer();
  }

  function handleActivateTab(id: string) {
    setVault((current) => openBoard(current, id));
    setSelectedNodeId(id);
  }

  function handleCloseTab(id: string) {
    const current = vaultRef.current;
    const wasActive = current.activeFileId === id;
    const wasLast = current.openTabs.length === 1 && current.openTabs[0] === id;
    const next = closeTab(current, id);
    setVault(next);
    if (selectedNodeId === id) {
      setSelectedNodeId(next.activeFileId);
    }
    if (wasLast) {
      setTrashOpen(false);
      focusExplorer();
      return;
    }
    const focusTarget = wasActive ? next.activeFileId : (next.activeFileId ?? next.openTabs[0]);
    if (focusTarget) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[data-tab-button="${focusTarget}"]`)?.focus();
      });
    }
  }

  function handleQuickOpenBoard(id: string) {
    setVault((current) => openBoard(current, id));
    setSelectedNodeId(id);
    focusCanvas();
  }

  function handleQuickCreateBoard(name: string, parentId: string | null): string | null {
    const result = createBoard(vaultRef.current, parentId, name);
    if (!result.id) {
      return result.error ?? 'Could not create board.';
    }
    setVault(result.state);
    setSelectedNodeId(result.id);
    focusCanvas();
    return null;
  }

  function handleDirectionChange(direction: Direction) {
    const active = getActiveFile(vaultRef.current);
    if (active) {
      const boardDoc = docsRef.current.get(active.id);
      if (boardDoc) setBoardDirection(boardDoc, direction);
    }
    setVault((current) => {
      const currentActive = getActiveFile(current);
      return currentActive
        ? updateBoardSettings(current, currentActive.id, { direction })
        : current;
    });
  }

  function handleShowGridChange(showGrid: boolean) {
    setVault((current) => {
      const active = getActiveFile(current);
      return active ? updateBoardSettings(current, active.id, { showGrid }) : current;
    });
  }

  function toggleMobilePanel(panel: Exclude<MobilePanel, null>) {
    setMobilePanel((current) => (current === panel ? null : panel));
  }

  function handleShapeClick(shape: PaletteShape) {
    if (!activeFile) return;
    placementTokenRef.current += 1;
    setPlacement({ shapeId: shape.id, token: placementTokenRef.current });
  }

  function handleShapeDragStart(shape: PaletteShape) {
    if (!activeFile) return;
    setPlacement({ shapeId: shape.id, token: 0 });
  }

  function handleShapeDragEnd() {
    setPlacement((current) => (current && current.token === 0 ? null : current));
  }

  function handlePlacementComplete() {
    setPlacement(null);
  }

  const dirtyFileId = saveFailed ? (vault.activeFileId ?? null) : null;

  useEffect(() => {
    const pendingId = titleFocusIdRef.current;
    if (!pendingId || activeFile?.id !== pendingId) {
      return;
    }
    titleFocusIdRef.current = null;
    const input = titleInputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, [activeFile?.id]);
  const source = activeFile ? serializeMermaid(scene.model).text : '';
  const folderPath = activeFile ? getFolderPath(vault, activeFile.parentId) : 'Vault root';
  const selectedNode = selectedNodeId ? getNode(vault, selectedNodeId) : undefined;
  const selectedId = selectedNode && selectedNode.trashedAt === null ? selectedNode.id : null;
  const shellInert = mobilePanel !== null || quickSwitcherOpen || moveTargetId !== null;

  const sidebarDismissDesktop = {
    label: 'Collapse sidebar',
    icon: <PanelLeftClose size={16} aria-hidden="true" />,
    onClick: () => setSidebarCollapsed(true),
  };
  const sidebarDismissDrawer = {
    label: 'Close sidebar',
    icon: <X size={16} aria-hidden="true" />,
    onClick: () => setMobilePanel(null),
    autoFocus: true,
  };
  const inspectorDismissDesktop = {
    label: 'Collapse inspector',
    icon: <PanelRightClose size={16} aria-hidden="true" />,
    onClick: () => setInspectorCollapsed(true),
  };
  const inspectorDismissDrawer = {
    label: 'Close inspector',
    icon: <X size={16} aria-hidden="true" />,
    onClick: () => setMobilePanel(null),
    autoFocus: true,
  };

  function renderSidebar(dismiss: typeof sidebarDismissDesktop) {
    return (
      <VaultSidebar
        vault={vault}
        sidebarTab={vault.sidebarTab}
        trashOpen={trashOpen}
        selectedId={selectedId}
        dirtyFileId={dirtyFileId}
        search={search}
        onSearchChange={setSearch}
        activeShapeId={placement?.shapeId ?? null}
        hasBoard={Boolean(activeFile)}
        boardScene={scene}
        boardDoc={activeDoc}
        selectedNodeIds={validSelectedNodeIds}
        onNodeSelectionChange={handleNodeSelectionChange}
        onShapeClick={handleShapeClick}
        onShapeDragStart={handleShapeDragStart}
        onShapeDragEnd={handleShapeDragEnd}
        onSidebarTabChange={(tab) => setVault((current) => setSidebarTab(current, tab))}
        onTrashOpenChange={setTrashOpen}
        onSelect={setSelectedNodeId}
        onOpenFile={handleOpenFile}
        onToggleFolder={handleToggleFolder}
        onCreateBoard={handleCreateBoard}
        onCreateFolder={handleCreateFolder}
        onCollapseAll={handleCollapseAll}
        onRename={handleRenameNode}
        onDuplicate={handleDuplicateBoard}
        onMoveRequest={setMoveTargetId}
        onMoveNode={handleMoveNode}
        onExport={handleExportBoard}
        onDelete={handleDeleteNode}
        onRestore={(id) => handleRestoreNode(id)}
        onDeletePermanently={handleDeletePermanently}
        loadError={loadError}
        onRetryLoad={handleRetryLoad}
        onResetVault={handleResetVault}
        dismiss={dismiss}
      />
    );
  }

  function renderInspector(dismiss: typeof inspectorDismissDesktop) {
    return (
      <Inspector
        activeFile={activeFile}
        folderPath={folderPath}
        selectedNodes={selectedNodes}
        selectedEdges={selectedEdges}
        doc={activeDoc}
        onDirectionChange={handleDirectionChange}
        onShowGridChange={handleShowGridChange}
        onShowInFiles={() => {
          if (activeFile) {
            handleShowInFiles(activeFile.id);
          }
        }}
        onDeleteSelection={handleDeleteSelection}
        dismiss={dismiss}
      />
    );
  }

  return (
    <div className="shell">
      <h1 className="sr-only">Podmesh diagram editor</h1>

      <div className="shell-surface" inert={shellInert}>
        <Topbar
          vaults={workspace.vaults}
          activeVaultId={workspace.activeVaultId}
          onSwitchVault={handleSwitchVault}
          onCreateVault={handleCreateVault}
          activeFile={activeFile}
          saveFailed={saveFailed}
          onBackToVault={handleBackToVault}
          onRenameActive={handleRenameActive}
          onExport={() => {
            if (activeFile) {
              handleExportBoard(activeFile.id);
            }
          }}
          onOpenQuickSwitcher={() => setQuickSwitcherOpen(true)}
          onOpenSidebar={() => toggleMobilePanel('sidebar')}
          onOpenInspector={() => toggleMobilePanel('inspector')}
          sidebarOpen={mobilePanel === 'sidebar'}
          inspectorOpen={mobilePanel === 'inspector'}
          sidebarButtonRef={sidebarButtonRef}
          inspectorButtonRef={inspectorButtonRef}
          titleInputRef={titleInputRef}
          onDuplicateActive={() => {
            if (activeFile) {
              handleDuplicateBoard(activeFile.id);
            }
          }}
          onMoveActive={() => {
            if (activeFile) {
              setMoveTargetId(activeFile.id);
            }
          }}
          onShowActiveInFiles={() => {
            if (activeFile) {
              handleShowInFiles(activeFile.id);
            }
          }}
          onDeleteActive={() => {
            if (activeFile) {
              handleDeleteNode(activeFile.id);
            }
          }}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          onUndo={history.undo}
          onRedo={history.redo}
        />

        {vault.openTabs.length > 0 && (
          <SessionTabs
            vault={vault}
            dirtyFileId={dirtyFileId}
            onActivate={handleActivateTab}
            onClose={handleCloseTab}
            onRename={handleRenameNode}
            onNewBoard={handleNewBoardInActiveFolder}
          />
        )}

        <div
          className="workspace"
          data-sidebar={sidebarCollapsed ? 'collapsed' : 'expanded'}
          data-inspector={inspectorCollapsed ? 'collapsed' : 'expanded'}
        >
          {sidebarCollapsed ? (
            <aside className="panel-rail panel-rail-left" aria-label="Files and shapes sidebar">
              <button
                type="button"
                className="icon-button"
                aria-label="Expand files"
                title="Files"
                onClick={() => expandSidebarTo('files')}
              >
                <Files size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Expand shapes"
                title="Shapes"
                onClick={() => expandSidebarTo('shapes')}
              >
                <Shapes size={16} aria-hidden="true" />
              </button>
            </aside>
          ) : mobilePanel === 'sidebar' ? null : (
            <aside className="panel-slot sidebar-slot" aria-label="Files and shapes">
              {renderSidebar(sidebarDismissDesktop)}
            </aside>
          )}

          <Canvas
            hasBoard={Boolean(activeFile)}
            scene={scene}
            doc={activeDoc}
            direction={activeFile?.direction ?? 'TD'}
            showGrid={activeFile?.showGrid ?? true}
            canvasRef={canvasRef}
            placement={placement}
            selectedIds={validSelectedNodeIds}
            selectedEdgeIds={validSelectedEdgeIds}
            onSelectionChange={setSelectedNodeIds}
            onEdgeSelectionChange={setSelectedEdgeIds}
            onPlacementComplete={handlePlacementComplete}
            onStatusChange={handleCanvasStatus}
            onUndo={history.undo}
            onRedo={history.redo}
          />

          {inspectorCollapsed ? (
            <aside className="panel-rail panel-rail-right" aria-label="Inspector">
              <button
                type="button"
                className="icon-button"
                aria-label="Expand inspector"
                title="Expand inspector"
                onClick={() => setInspectorCollapsed(false)}
              >
                <PanelRightOpen size={16} aria-hidden="true" />
              </button>
            </aside>
          ) : mobilePanel === 'inspector' ? null : (
            <aside className="panel-slot inspector-slot" aria-label="Inspector">
              {renderInspector(inspectorDismissDesktop)}
            </aside>
          )}
        </div>

        <CodePanel
          source={source}
          hasBoard={Boolean(activeFile)}
          expanded={codePanelExpanded}
          onToggleExpanded={() => setCodePanelExpanded((current) => !current)}
          onDownload={() => {
            if (activeFile) {
              handleExportBoard(activeFile.id);
            }
          }}
        />

        <footer className="statusbar">
          <div className="statusbar-group">
            <span>{activeFile ? canvasStatus.selectionLabel : 'No board open'}</span>
            {activeFile && (canvasStatus.placementLabel ?? canvasStatus.modeLabel) && (
              <span className="statusbar-mode">
                {canvasStatus.placementLabel ?? canvasStatus.modeLabel}
              </span>
            )}
          </div>
          <span>Zoom {Math.round(canvasStatus.zoom * 100)}%</span>
        </footer>
      </div>

      {mobilePanel && (
        <div className="drawer-layer">
          <button
            type="button"
            className="drawer-backdrop"
            aria-label="Close panel"
            onClick={() => setMobilePanel(null)}
          />
          <div
            className={`drawer ${mobilePanel === 'sidebar' ? 'drawer-left' : 'drawer-right'}`}
            role="dialog"
            aria-modal="true"
            aria-label={mobilePanel === 'sidebar' ? 'Files and shapes' : 'Inspector'}
          >
            {mobilePanel === 'sidebar'
              ? renderSidebar(sidebarDismissDrawer)
              : renderInspector(inspectorDismissDrawer)}
          </div>
        </div>
      )}

      {quickSwitcherOpen && (
        <QuickSwitcher
          vault={vault}
          onClose={() => setQuickSwitcherOpen(false)}
          onOpenBoard={handleQuickOpenBoard}
          onCreateBoard={handleQuickCreateBoard}
        />
      )}

      {moveTargetId && (
        <MoveToDialog
          vault={vault}
          nodeId={moveTargetId}
          onClose={() => setMoveTargetId(null)}
          onMove={handleMoveNode}
        />
      )}

      <Toast toast={toast} onAction={handleToastAction} onDismiss={dismissToast} />
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
