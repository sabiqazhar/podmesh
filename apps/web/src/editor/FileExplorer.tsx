import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  Copy,
  Download,
  FileCode,
  FilePlus,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  MoreHorizontal,
  Search,
  SquarePen,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent, MouseEvent } from 'react';
import { InlineRenameInput } from './InlineRenameInput';
import { PopoverMenu, type MenuItem } from './PopoverMenu';
import {
  canMoveNode,
  filterVault,
  getChildren,
  getFolderPath,
  getNode,
  type VaultFilter,
  type VaultNode,
  type VaultState,
} from './vault';

interface FileExplorerProps {
  vault: VaultState;
  selectedId: string | null;
  dirtyFileId: string | null;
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
  onTrashOpenChange: (open: boolean) => void;
  trashCount: number;
}

interface TreeRow {
  node: VaultNode;
  depth: number;
  hasChildren: boolean;
}

function buildRows(state: VaultState, filter: VaultFilter | null): TreeRow[] {
  const rows: TreeRow[] = [];
  const expanded = new Set(state.expandedFolderIds);
  if (filter) {
    for (const id of filter.expandedFolderIds) {
      expanded.add(id);
    }
  }

  function visit(parentId: string | null, depth: number) {
    const children = getChildren(state, parentId).filter(
      (node) => !filter || filter.visibleIds.has(node.id),
    );
    for (const node of children) {
      const visibleChildren = getChildren(state, node.id).filter(
        (child) => !filter || filter.visibleIds.has(child.id),
      );
      rows.push({ node, depth, hasChildren: visibleChildren.length > 0 });
      if (node.kind === 'folder' && expanded.has(node.id)) {
        visit(node.id, depth + 1);
      }
    }
  }

  visit(null, 0);
  return rows;
}

export function FileExplorer({
  vault,
  selectedId,
  dirtyFileId,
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
  onTrashOpenChange,
  trashCount,
}: FileExplorerProps) {
  const filterId = useId();
  const [query, setQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    nodeId: string;
    x: number;
    y: number;
  } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | 'root' | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ id: string | null } | null>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const dragGhostRef = useRef<HTMLElement | null>(null);
  const expandTimerRef = useRef<number | null>(null);
  const expandTargetRef = useRef<string | null>(null);

  const filter = useMemo(() => filterVault(vault, query), [vault, query]);
  const rows = useMemo(() => buildRows(vault, filter), [vault, filter]);
  const expandedSet = useMemo(
    () => new Set([...vault.expandedFolderIds, ...(filter?.expandedFolderIds ?? [])]),
    [vault.expandedFolderIds, filter],
  );

  const tabbableId = rows.some((row) => row.node.id === selectedId) ? selectedId : rows[0]?.node.id;
  const selectedRow = rows.find((row) => row.node.id === selectedId);
  const createParentId = selectedRow?.node.kind === 'folder' ? selectedRow.node.id : null;

  useEffect(() => {
    if (!focusRequest) {
      return;
    }
    const target = focusRequest.id ? rowRefs.current.get(focusRequest.id) : treeRef.current;
    (target ?? treeRef.current)?.focus();
    setFocusRequest(null);
  }, [focusRequest, rows]);

  useEffect(
    () => () => {
      dragGhostRef.current?.remove();
      if (expandTimerRef.current !== null) {
        window.clearTimeout(expandTimerRef.current);
      }
    },
    [],
  );

  function clearExpandTimer() {
    if (expandTimerRef.current !== null) {
      window.clearTimeout(expandTimerRef.current);
      expandTimerRef.current = null;
    }
    expandTargetRef.current = null;
  }

  function scheduleExpand(folderId: string) {
    if (expandTargetRef.current === folderId) {
      return;
    }
    clearExpandTimer();
    expandTargetRef.current = folderId;
    expandTimerRef.current = window.setTimeout(() => {
      expandTimerRef.current = null;
      expandTargetRef.current = null;
      onToggleFolder(folderId);
    }, 600);
  }

  function cleanupDrag() {
    dragGhostRef.current?.remove();
    dragGhostRef.current = null;
    clearExpandTimer();
    setDraggingId(null);
    setDropTargetId(null);
  }

  function startRename(id: string) {
    setRenameError(null);
    setRenamingId(id);
  }

  function handleRenameCommit(id: string, name: string, focusRow: boolean): string | null {
    const error = onRename(id, name);
    if (error) {
      return error;
    }
    setRenamingId(null);
    setRenameError(null);
    if (focusRow) {
      setFocusRequest({ id });
    }
    return null;
  }

  function handleRenameCancel(id: string) {
    setRenamingId(null);
    setRenameError(null);
    setFocusRequest({ id });
  }

  function deleteNodeWithFocus(nodeId: string) {
    const index = rows.findIndex((row) => row.node.id === nodeId);
    let nextId: string | null = null;
    if (index !== -1) {
      const deletedDepth = rows[index]?.depth ?? 0;
      for (let cursor = index + 1; cursor < rows.length; cursor += 1) {
        const candidate = rows[cursor];
        if (candidate && candidate.depth <= deletedDepth) {
          nextId = candidate.node.id;
          break;
        }
      }
      if (!nextId) {
        for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
          const candidate = rows[cursor];
          if (candidate) {
            nextId = candidate.node.id;
            break;
          }
        }
      }
    }
    if (renamingId === nodeId) {
      setRenamingId(null);
      setRenameError(null);
    }
    setContextMenu(null);
    onDelete(nodeId);
    setFocusRequest({ id: nextId });
  }

  function handleRowClick(node: VaultNode) {
    if (renamingId === node.id) {
      return;
    }
    onSelect(node.id);
    if (node.kind === 'folder') {
      onToggleFolder(node.id);
    } else {
      onOpenFile(node.id);
    }
  }

  function handleRowContextMenu(event: MouseEvent<HTMLDivElement>, node: VaultNode) {
    if (renamingId === node.id) {
      return;
    }
    event.preventDefault();
    onSelect(node.id);
    event.currentTarget.focus();
    setContextMenu({ nodeId: node.id, x: event.clientX, y: event.clientY });
  }

  function focusRowAt(targetIndex: number) {
    const target = rows[targetIndex];
    if (!target) {
      return;
    }
    onSelect(target.node.id);
    rowRefs.current.get(target.node.id)?.focus();
  }

  function handleRowKeyDown(event: KeyboardEvent<HTMLDivElement>, row: TreeRow, index: number) {
    if (event.target !== event.currentTarget) {
      return;
    }
    const node = row.node;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusRowAt(Math.min(index + 1, rows.length - 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusRowAt(Math.max(index - 1, 0));
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      focusRowAt(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      focusRowAt(rows.length - 1);
      return;
    }
    if (event.key === 'ArrowRight') {
      if (node.kind !== 'folder') {
        return;
      }
      event.preventDefault();
      if (!expandedSet.has(node.id)) {
        onToggleFolder(node.id);
      } else if (row.hasChildren) {
        focusRowAt(index + 1);
      }
      return;
    }
    if (event.key === 'ArrowLeft') {
      const autoExpanded = filter?.expandedFolderIds.includes(node.id) ?? false;
      if (node.kind === 'folder' && expandedSet.has(node.id) && !autoExpanded) {
        event.preventDefault();
        onToggleFolder(node.id);
        return;
      }
      if (node.parentId) {
        const parentIndex = rows.findIndex((candidate) => candidate.node.id === node.parentId);
        if (parentIndex !== -1) {
          event.preventDefault();
          focusRowAt(parentIndex);
        }
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      onSelect(node.id);
      if (node.kind === 'folder') {
        onToggleFolder(node.id);
      } else {
        onOpenFile(node.id);
      }
      return;
    }
    if (event.key === 'F2') {
      event.preventDefault();
      startRename(node.id);
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      deleteNodeWithFocus(node.id);
      return;
    }
    if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      onSelect(node.id);
      setContextMenu({ nodeId: node.id, x: rect.left + 24, y: rect.bottom + 2 });
    }
  }

  function handleDragStart(event: DragEvent<HTMLDivElement>, node: VaultNode) {
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('button, input')) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', node.id);
    const rowElement = event.currentTarget;
    const ghost = rowElement.cloneNode(true) as HTMLElement;
    ghost.classList.add('drag-ghost');
    ghost.removeAttribute('role');
    ghost.style.position = 'fixed';
    ghost.style.top = '-1000px';
    ghost.style.left = '-1000px';
    ghost.style.width = `${rowElement.getBoundingClientRect().width}px`;
    document.body.appendChild(ghost);
    event.dataTransfer.setDragImage(ghost, 16, 14);
    dragGhostRef.current = ghost;
    setDraggingId(node.id);
    onSelect(node.id);
  }

  function handleRowDragOver(event: DragEvent<HTMLDivElement>, node: VaultNode) {
    if (!draggingId) {
      return;
    }
    event.stopPropagation();
    if (node.kind !== 'folder') {
      event.dataTransfer.dropEffect = 'none';
      return;
    }
    const valid = canMoveNode(vault, draggingId, node.id);
    setDropTargetId(node.id);
    if (valid) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (!expandedSet.has(node.id)) {
        scheduleExpand(node.id);
      } else {
        clearExpandTimer();
      }
    } else {
      event.dataTransfer.dropEffect = 'none';
      clearExpandTimer();
    }
  }

  function handleRowDragLeave(event: DragEvent<HTMLDivElement>, node: VaultNode) {
    if (!draggingId) {
      return;
    }
    const related = event.relatedTarget;
    if (related instanceof Node && event.currentTarget.contains(related)) {
      return;
    }
    if (dropTargetId === node.id) {
      setDropTargetId(null);
    }
    if (expandTargetRef.current === node.id) {
      clearExpandTimer();
    }
  }

  function handleRowDrop(event: DragEvent<HTMLDivElement>, node: VaultNode) {
    if (!draggingId) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const draggedId = draggingId;
    const valid = node.kind === 'folder' && canMoveNode(vault, draggedId, node.id);
    cleanupDrag();
    if (valid) {
      onMoveNode(draggedId, node.id);
    }
  }

  function handleTreeDragOver(event: DragEvent<HTMLDivElement>) {
    if (!draggingId) {
      return;
    }
    const valid = canMoveNode(vault, draggingId, null);
    if (valid) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setDropTargetId('root');
    } else {
      event.dataTransfer.dropEffect = 'none';
      if (dropTargetId === 'root') {
        setDropTargetId(null);
      }
    }
  }

  function handleTreeDragLeave(event: DragEvent<HTMLDivElement>) {
    if (!draggingId) {
      return;
    }
    const related = event.relatedTarget;
    if (related instanceof Node && event.currentTarget.contains(related)) {
      return;
    }
    if (dropTargetId === 'root') {
      setDropTargetId(null);
    }
  }

  function handleTreeDrop(event: DragEvent<HTMLDivElement>) {
    if (!draggingId) {
      return;
    }
    event.preventDefault();
    const draggedId = draggingId;
    const valid = canMoveNode(vault, draggedId, null);
    cleanupDrag();
    if (valid) {
      onMoveNode(draggedId, null);
    }
  }

  const contextNode = contextMenu ? getNode(vault, contextMenu.nodeId) : undefined;
  let menuItems: MenuItem[] = [];
  if (contextMenu && contextNode && contextNode.trashedAt === null) {
    if (contextNode.kind === 'file') {
      menuItems = [
        {
          id: 'open',
          label: 'Open',
          icon: <FileCode size={14} aria-hidden="true" />,
          onSelect: () => onOpenFile(contextNode.id),
        },
        {
          id: 'rename',
          label: 'Rename',
          icon: <SquarePen size={14} aria-hidden="true" />,
          onSelect: () => startRename(contextNode.id),
        },
        {
          id: 'duplicate',
          label: 'Duplicate',
          icon: <Copy size={14} aria-hidden="true" />,
          onSelect: () => onDuplicate(contextNode.id),
        },
        {
          id: 'move',
          label: 'Move to…',
          icon: <FolderInput size={14} aria-hidden="true" />,
          onSelect: () => onMoveRequest(contextNode.id),
        },
        {
          id: 'export',
          label: 'Export .mmd',
          icon: <Download size={14} aria-hidden="true" />,
          onSelect: () => onExport(contextNode.id),
        },
        {
          id: 'delete',
          label: 'Delete',
          icon: <Trash2 size={14} aria-hidden="true" />,
          danger: true,
          separatorBefore: true,
          onSelect: () => deleteNodeWithFocus(contextNode.id),
        },
      ];
    } else {
      menuItems = [
        {
          id: 'new-board',
          label: 'New board here',
          icon: <FilePlus size={14} aria-hidden="true" />,
          onSelect: () => {
            onCreateBoard(contextNode.id);
          },
        },
        {
          id: 'new-folder',
          label: 'New folder here',
          icon: <FolderPlus size={14} aria-hidden="true" />,
          onSelect: () => {
            const newId = onCreateFolder(contextNode.id);
            if (newId) {
              startRename(newId);
            }
          },
        },
        {
          id: 'rename',
          label: 'Rename',
          icon: <SquarePen size={14} aria-hidden="true" />,
          onSelect: () => startRename(contextNode.id),
        },
        {
          id: 'move',
          label: 'Move to…',
          icon: <FolderInput size={14} aria-hidden="true" />,
          onSelect: () => onMoveRequest(contextNode.id),
        },
        {
          id: 'delete',
          label: 'Delete',
          icon: <Trash2 size={14} aria-hidden="true" />,
          danger: true,
          separatorBefore: true,
          onSelect: () => deleteNodeWithFocus(contextNode.id),
        },
      ];
    }
  }

  function handleNewBoard() {
    onCreateBoard(createParentId);
  }

  function handleNewFolder() {
    const newId = onCreateFolder(createParentId);
    if (newId) {
      startRename(newId);
    }
  }

  return (
    <div className="file-explorer">
      <div className="explorer-toolbar" role="toolbar" aria-label="File actions">
        <button
          type="button"
          className="icon-button"
          aria-label="New board"
          title="New board"
          onClick={handleNewBoard}
        >
          <FilePlus size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="New folder"
          title="New folder"
          onClick={handleNewFolder}
        >
          <FolderPlus size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Collapse all"
          title="Collapse all"
          disabled={vault.expandedFolderIds.length === 0}
          onClick={onCollapseAll}
        >
          <ChevronsDownUp size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="explorer-filter">
        <label htmlFor={filterId} className="field-label">
          Filter files
        </label>
        <div className="filter-field">
          <Search size={14} aria-hidden="true" className="filter-icon" />
          <input
            id={filterId}
            className="text-input filter-input"
            type="search"
            placeholder="Name or folder"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <div
        ref={treeRef}
        id="file-tree"
        className={`file-tree${dropTargetId === 'root' && draggingId ? ' is-drop-root' : ''}`}
        role="tree"
        aria-label="Vault files"
        tabIndex={-1}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onSelect(null);
          }
        }}
        onDragOver={handleTreeDragOver}
        onDragLeave={handleTreeDragLeave}
        onDrop={handleTreeDrop}
      >
        {filter && filter.visibleIds.size === 0 ? (
          <div className="tree-empty">
            <p>No boards match "{query.trim()}"</p>
            <button type="button" className="button-secondary" onClick={() => setQuery('')}>
              Clear
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="tree-empty">
            <p>No boards yet. Create a board to start a session.</p>
            <button type="button" className="button-primary" onClick={() => onCreateBoard(null)}>
              <FilePlus size={14} aria-hidden="true" />
              New board
            </button>
          </div>
        ) : (
          rows.map((row, index) => {
            const node = row.node;
            const isRenaming = renamingId === node.id;
            const isExpanded = expandedSet.has(node.id);
            const isSelected = selectedId === node.id;
            const isActive = node.kind === 'file' && vault.activeFileId === node.id;
            const isOpen =
              node.kind === 'file' &&
              vault.openTabs.includes(node.id) &&
              vault.activeFileId !== node.id;
            const isDirty = node.kind === 'file' && dirtyFileId === node.id;
            const folderPath = getFolderPath(vault, node.parentId);
            const dropValid =
              draggingId !== null &&
              dropTargetId === node.id &&
              node.kind === 'folder' &&
              canMoveNode(vault, draggingId, node.id);
            const dropInvalid =
              draggingId !== null &&
              dropTargetId === node.id &&
              node.kind === 'folder' &&
              !dropValid;
            const rowClasses = ['tree-row'];
            if (node.kind === 'folder') rowClasses.push('is-folder');
            if (isSelected) rowClasses.push('is-selected');
            if (isActive) rowClasses.push('is-active');
            if (isOpen) rowClasses.push('is-open');
            if (isRenaming) rowClasses.push('is-renaming');
            if (draggingId === node.id) rowClasses.push('is-dragging');
            if (dropValid) rowClasses.push('is-drop-target');
            if (dropInvalid) rowClasses.push('is-drop-invalid');
            const errorId = `rename-error-${node.id}`;

            return (
              <div key={node.id} role="none" className="tree-item">
                <div
                  ref={(element) => {
                    if (element) {
                      rowRefs.current.set(node.id, element);
                    } else {
                      rowRefs.current.delete(node.id);
                    }
                  }}
                  id={`tree-row-${node.id}`}
                  role="treeitem"
                  className={rowClasses.join(' ')}
                  aria-level={row.depth + 1}
                  aria-selected={isSelected}
                  aria-expanded={node.kind === 'folder' ? isExpanded : undefined}
                  aria-label={isRenaming ? undefined : `${node.name}, ${folderPath}`}
                  title={`${folderPath} / ${node.name}`}
                  tabIndex={node.id === tabbableId ? 0 : -1}
                  draggable={!isRenaming}
                  style={{ paddingLeft: `${8 + row.depth * 12}px` }}
                  onClick={() => handleRowClick(node)}
                  onContextMenu={(event) => handleRowContextMenu(event, node)}
                  onKeyDown={(event) => handleRowKeyDown(event, row, index)}
                  onDragStart={(event) => handleDragStart(event, node)}
                  onDragEnd={cleanupDrag}
                  onDragOver={(event) => handleRowDragOver(event, node)}
                  onDragLeave={(event) => handleRowDragLeave(event, node)}
                  onDrop={(event) => handleRowDrop(event, node)}
                >
                  <span className="tree-chevron" aria-hidden="true">
                    {node.kind === 'folder' ? (
                      isExpanded ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )
                    ) : null}
                  </span>
                  <span className="tree-kind-icon" aria-hidden="true">
                    {node.kind === 'folder' ? (
                      isExpanded ? (
                        <FolderOpen size={15} />
                      ) : (
                        <Folder size={15} />
                      )
                    ) : (
                      <FileCode size={15} />
                    )}
                  </span>
                  {isRenaming ? (
                    <InlineRenameInput
                      initialName={node.name}
                      ariaLabel={`Rename ${node.name}`}
                      className="text-input tree-rename-input"
                      error={renameError}
                      errorId={errorId}
                      onErrorChange={setRenameError}
                      onCommit={(name, source) =>
                        handleRenameCommit(node.id, name, source === 'enter')
                      }
                      onCancel={() => handleRenameCancel(node.id)}
                    />
                  ) : (
                    <>
                      <span className="tree-name">{node.name}</span>
                      {isDirty && (
                        <span className="tree-status" title="Unsaved changes">
                          <TriangleAlert size={13} aria-hidden="true" />
                          <span className="sr-only">Unsaved changes</span>
                        </span>
                      )}
                      <button
                        type="button"
                        className="icon-button tree-overflow"
                        aria-label={`More actions for ${node.name}`}
                        title="More actions"
                        tabIndex={-1}
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelect(node.id);
                          const rect = event.currentTarget.getBoundingClientRect();
                          setContextMenu({
                            nodeId: node.id,
                            x: rect.right - 8,
                            y: rect.bottom + 4,
                          });
                        }}
                      >
                        <MoreHorizontal size={14} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
                {isRenaming && renameError && (
                  <div
                    id={errorId}
                    className="tree-rename-error"
                    role="alert"
                    style={{ paddingLeft: `${8 + row.depth * 12 + 39}px` }}
                  >
                    <TriangleAlert size={12} aria-hidden="true" />
                    <span>{renameError}</span>
                  </div>
                )}
                {node.kind === 'folder' && isExpanded && !row.hasChildren && !isRenaming && (
                  <div
                    className="tree-empty-folder"
                    style={{ paddingLeft: `${8 + (row.depth + 1) * 12 + 16}px` }}
                  >
                    <p>This folder is empty.</p>
                    <button
                      type="button"
                      className="button-secondary tree-empty-action"
                      onClick={() => onCreateBoard(node.id)}
                    >
                      <FilePlus size={13} aria-hidden="true" />
                      New board
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="explorer-footer">
        <button
          type="button"
          className="trash-button"
          aria-label={
            trashCount > 0
              ? `Trash, ${trashCount} deleted ${trashCount === 1 ? 'item' : 'items'}`
              : 'Trash'
          }
          onClick={() => onTrashOpenChange(true)}
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>Trash</span>
          {trashCount > 0 && (
            <span className="trash-count" aria-hidden="true">
              {trashCount}
            </span>
          )}
        </button>
      </div>

      {contextMenu && contextNode && (
        <PopoverMenu
          label={`Actions for ${contextNode.name}`}
          position={{ x: contextMenu.x, y: contextMenu.y }}
          onClose={() => setContextMenu(null)}
          items={menuItems}
        />
      )}
    </div>
  );
}
