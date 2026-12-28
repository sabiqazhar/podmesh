import { Check, ChevronDown, FileCode, Plus, SquarePen, TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import { InlineRenameInput } from './InlineRenameInput';
import { PopoverMenu, MENU_WIDTH } from './PopoverMenu';
import { nextTablistIndex } from './tablistKeys';
import { getFolderPath, getNode, type VaultState } from './vault';

interface SessionTabsProps {
  vault: VaultState;
  dirtyFileId: string | null;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onRename: (id: string, name: string) => string | null;
  onNewBoard: () => string | null;
}

interface TabMenuState {
  id: string;
  x: number;
  y: number;
}

interface RenameErrorState {
  id: string;
  message: string;
  left: number;
}

export function SessionTabs({
  vault,
  dirtyFileId,
  onActivate,
  onClose,
  onRename,
  onNewBoard,
}: SessionTabsProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  const tabWrapperRefs = useRef(new Map<string, HTMLDivElement>());
  const [overflowing, setOverflowing] = useState(false);
  const [overflowMenu, setOverflowMenu] = useState<{
    x: number;
    y: number;
    hiddenIds: string[];
  } | null>(null);
  const [tabMenu, setTabMenu] = useState<TabMenuState | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameError, setRenameError] = useState<RenameErrorState | null>(null);
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) {
      return;
    }
    function updateOverflow() {
      if (!strip) {
        return;
      }
      setOverflowing(strip.scrollWidth > strip.clientWidth + 1);
    }
    updateOverflow();
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [vault.openTabs, vault.nodes]);

  useEffect(() => {
    if (!vault.activeFileId) {
      return;
    }
    const tab = tabRefs.current.get(vault.activeFileId);
    tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [vault.activeFileId, vault.openTabs]);

  useEffect(() => {
    if (!pendingFocusId) {
      return;
    }
    const tab = tabRefs.current.get(pendingFocusId);
    if (tab) {
      tab.focus();
      setPendingFocusId(null);
    }
  }, [pendingFocusId, vault.openTabs]);

  const focusableTabId =
    vault.activeFileId && vault.openTabs.includes(vault.activeFileId)
      ? vault.activeFileId
      : vault.openTabs[0];

  function errorLeftFor(id: string): number {
    const wrapper = tabWrapperRefs.current.get(id);
    const bar = stripRef.current;
    if (!wrapper || !bar) {
      return 0;
    }
    const wrapperRect = wrapper.getBoundingClientRect();
    const barRect = bar.getBoundingClientRect();
    return wrapperRect.left - barRect.left + wrapperRect.width / 2;
  }

  function setTabRenameError(id: string, message: string | null) {
    if (!message) {
      setRenameError(null);
      return;
    }
    setRenameError({ id, message, left: errorLeftFor(id) });
  }

  function startRename(id: string) {
    setRenameError(null);
    setRenamingId(id);
  }

  function finishRename(id: string) {
    setRenamingId(null);
    setRenameError(null);
    setPendingFocusId(id);
  }

  function commitRename(id: string, name: string): string | null {
    const error = onRename(id, name);
    if (error) {
      setTabRenameError(id, error);
      return error;
    }
    finishRename(id);
    return null;
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, id: string, index: number) {
    const nextIndex = nextTablistIndex(event.key, index, vault.openTabs.length);
    if (nextIndex === null) {
      if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
        event.preventDefault();
        const rect = tabRefs.current.get(id)?.getBoundingClientRect();
        if (rect) {
          setTabMenu({ id, x: rect.left, y: rect.bottom + 4 });
        }
      }
      return;
    }
    event.preventDefault();
    const nextId = vault.openTabs[nextIndex];
    if (!nextId) {
      return;
    }
    onActivate(nextId);
    requestAnimationFrame(() => tabRefs.current.get(nextId)?.focus());
  }

  function handleNewBoard() {
    const id = onNewBoard();
    if (id) {
      setPendingFocusId(id);
    }
  }

  function openOverflowMenu(event: ReactMouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const strip = stripRef.current;
    const hiddenIds = strip
      ? vault.openTabs.filter((id) => {
          const tab = tabRefs.current.get(id);
          if (!tab) {
            return false;
          }
          const tabRect = tab.getBoundingClientRect();
          const stripRect = strip.getBoundingClientRect();
          return tabRect.left < stripRect.left - 1 || tabRect.right > stripRect.right + 1;
        })
      : [];
    setOverflowMenu({
      x: rect.right - MENU_WIDTH,
      y: rect.bottom + 4,
      hiddenIds: hiddenIds.length > 0 ? hiddenIds : vault.openTabs,
    });
  }

  const menuNode = tabMenu ? getNode(vault, tabMenu.id) : undefined;

  return (
    <div className="session-tabs-bar">
      <div ref={stripRef} className="session-tabs" role="tablist" aria-label="Open boards">
        {vault.openTabs.map((id, index) => {
          const node = getNode(vault, id);
          if (!node || node.kind !== 'file' || node.trashedAt !== null) {
            return null;
          }
          const active = vault.activeFileId === id;
          const path = getFolderPath(vault, node.parentId);
          const dirty = dirtyFileId === id;
          const isRenaming = renamingId === id;
          return (
            <div
              key={id}
              ref={(element) => {
                if (element) {
                  tabWrapperRefs.current.set(id, element);
                } else {
                  tabWrapperRefs.current.delete(id);
                }
              }}
              className={`session-tab${active ? ' is-active' : ''}`}
              onAuxClick={(event) => {
                if (event.button === 1) {
                  event.preventDefault();
                  onClose(id);
                }
              }}
              onMouseDown={(event) => {
                if (event.button === 1) {
                  event.preventDefault();
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                setTabMenu({ id, x: event.clientX, y: event.clientY });
              }}
            >
              {isRenaming ? (
                <InlineRenameInput
                  initialName={node.name}
                  ariaLabel={`Rename ${node.name}`}
                  className="text-input session-tab-rename-input"
                  error={renameError?.id === id ? renameError.message : null}
                  errorId={`session-tab-rename-error-${id}`}
                  onErrorChange={(message) => setTabRenameError(id, message)}
                  onCommit={(name) => commitRename(id, name)}
                  onCancel={() => finishRename(id)}
                />
              ) : (
                <button
                  ref={(element) => {
                    if (element) {
                      tabRefs.current.set(id, element);
                    } else {
                      tabRefs.current.delete(id);
                    }
                  }}
                  type="button"
                  role="tab"
                  className="session-tab-button"
                  data-tab-button={id}
                  aria-selected={active}
                  tabIndex={id === focusableTabId ? 0 : -1}
                  title={`${node.name} · ${path}`}
                  onClick={() => onActivate(id)}
                  onDoubleClick={() => startRename(id)}
                  onKeyDown={(event) => handleTabKeyDown(event, id, index)}
                >
                  <FileCode size={14} aria-hidden="true" />
                  <span className="session-tab-title">{node.name}</span>
                  {dirty && (
                    <span className="session-tab-dirty" title="Unsaved changes">
                      <TriangleAlert size={13} aria-hidden="true" />
                      <span className="sr-only">Unsaved changes</span>
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                className="icon-button session-tab-close"
                aria-label={`Close ${node.name}`}
                title={`Close ${node.name}`}
                onClick={() => onClose(id)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="icon-button session-tab-add"
          aria-label="New board"
          title="New board"
          onClick={handleNewBoard}
        >
          <Plus size={15} aria-hidden="true" />
        </button>
      </div>
      {renameError && (
        <div
          id={`session-tab-rename-error-${renameError.id}`}
          className="session-tab-error"
          role="alert"
          style={{ left: renameError.left }}
        >
          <TriangleAlert size={12} aria-hidden="true" />
          {renameError.message}
        </div>
      )}
      {overflowing && (
        <div className="session-tabs-overflow">
          <button
            type="button"
            className="icon-button"
            aria-label="All open boards"
            title="All open boards"
            aria-haspopup="menu"
            aria-expanded={overflowMenu !== null}
            onClick={openOverflowMenu}
          >
            <ChevronDown size={15} aria-hidden="true" />
          </button>
          {overflowMenu && (
            <PopoverMenu
              label="Hidden open boards"
              position={{ x: overflowMenu.x, y: overflowMenu.y }}
              onClose={() => setOverflowMenu(null)}
              items={overflowMenu.hiddenIds.flatMap((id) => {
                const node = getNode(vault, id);
                if (!node || node.kind !== 'file' || node.trashedAt !== null) {
                  return [];
                }
                const active = vault.activeFileId === id;
                return [
                  {
                    id,
                    label: node.name,
                    icon: active ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <FileCode size={14} aria-hidden="true" />
                    ),
                    onSelect: () => onActivate(id),
                  },
                ];
              })}
            />
          )}
        </div>
      )}
      {tabMenu && menuNode && menuNode.kind === 'file' && menuNode.trashedAt === null && (
        <PopoverMenu
          label={`Actions for ${menuNode.name}`}
          position={{ x: tabMenu.x, y: tabMenu.y }}
          onClose={() => setTabMenu(null)}
          items={[
            {
              id: 'rename',
              label: 'Rename',
              icon: <SquarePen size={14} aria-hidden="true" />,
              onSelect: () => startRename(tabMenu.id),
            },
            {
              id: 'close',
              label: 'Close',
              icon: <X size={14} aria-hidden="true" />,
              onSelect: () => onClose(tabMenu.id),
            },
          ]}
        />
      )}
    </div>
  );
}
