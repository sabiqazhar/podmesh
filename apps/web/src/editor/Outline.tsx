import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import type { Doc } from 'yjs';
import type { BoardScene } from './document';
import { removeNodes, updateNodeLabel } from './document';
import { InlineRenameInput } from './InlineRenameInput';

interface OutlineProps {
  hasBoard: boolean;
  scene: BoardScene;
  doc: Doc | null;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
}

export function Outline({ hasBoard, scene, doc, selectedIds, onSelectionChange }: OutlineProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ id: string | null } | null>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const rows = hasBoard ? scene.model.nodes : [];
  const selectedSet = new Set(selectedIds);

  const tabbableId = rows.some((node) => selectedSet.has(node.id))
    ? (selectedIds.find((id) => rows.some((node) => node.id === id)) ?? rows[0]?.id)
    : rows[0]?.id;

  useEffect(() => {
    if (!focusRequest) return;
    const target = focusRequest.id ? rowRefs.current.get(focusRequest.id) : treeRef.current;
    (target ?? treeRef.current)?.focus();
    setFocusRequest(null);
  }, [focusRequest, rows]);

  useEffect(() => {
    if (editingId && !rows.some((node) => node.id === editingId)) {
      setEditingId(null);
    }
  }, [editingId, rows]);

  function focusRowAt(index: number) {
    const target = rows[index];
    if (!target) return;
    rowRefs.current.get(target.id)?.focus();
  }

  function handleRowKeyDown(event: KeyboardEvent<HTMLDivElement>, id: string, index: number) {
    if (event.target !== event.currentTarget) return;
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
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      onSelectionChange([id]);
      setEditingId(id);
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      event.stopPropagation();
      if (!doc) return;
      const deletedIds = selectedSet.has(id) && selectedIds.length > 0 ? selectedIds : [id];
      const deletedSet = new Set(deletedIds);
      let nextFocusId: string | null = null;
      for (let cursor = index + 1; cursor < rows.length; cursor += 1) {
        const candidate = rows[cursor];
        if (candidate && !deletedSet.has(candidate.id)) {
          nextFocusId = candidate.id;
          break;
        }
      }
      if (!nextFocusId) {
        for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
          const candidate = rows[cursor];
          if (candidate && !deletedSet.has(candidate.id)) {
            nextFocusId = candidate.id;
            break;
          }
        }
      }
      removeNodes(doc, deletedIds);
      onSelectionChange(selectedIds.filter((selected) => !deletedIds.includes(selected)));
      setEditingId((current) => (current && deletedIds.includes(current) ? null : current));
      setFocusRequest({ id: nextFocusId });
    }
  }

  function handleRowClick(event: MouseEvent<HTMLDivElement>, id: string) {
    if (editingId === id) return;
    if (event.shiftKey || event.metaKey || event.ctrlKey) {
      const next = selectedSet.has(id)
        ? selectedIds.filter((selected) => selected !== id)
        : [...selectedIds, id];
      onSelectionChange(next);
      return;
    }
    onSelectionChange([id]);
  }

  function finishEdit(id: string) {
    setEditingId(null);
    setFocusRequest({ id });
  }

  if (!hasBoard) {
    return (
      <div className="outline-panel">
        <p className="tree-empty">No board open. Select a board or create one in the Files tab.</p>
      </div>
    );
  }

  return (
    <div
      ref={treeRef}
      id="outline-tree"
      className="file-tree outline-tree"
      role="tree"
      aria-label="Diagram outline"
      tabIndex={-1}
    >
      {rows.length === 0 ? (
        <div className="tree-empty">
          <p>No nodes on this board. Double-click the canvas or press N to add one.</p>
        </div>
      ) : (
        rows.map((node, index) => {
          const isEditing = editingId === node.id;
          const isSelected = selectedSet.has(node.id);
          const label = node.label || 'Untitled node';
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
                id={`outline-row-${node.id}`}
                role="treeitem"
                className={`tree-row${isSelected ? ' is-selected' : ''}${
                  isEditing ? ' is-renaming' : ''
                }`}
                aria-level={1}
                aria-selected={isSelected}
                aria-label={isEditing ? undefined : `Node ${node.id}: ${label}`}
                tabIndex={node.id === tabbableId ? 0 : -1}
                onClick={(event) => handleRowClick(event, node.id)}
                onKeyDown={(event) => handleRowKeyDown(event, node.id, index)}
              >
                {isEditing ? (
                  <InlineRenameInput
                    initialName={node.label}
                    ariaLabel={`Edit label for ${label}`}
                    className="text-input tree-rename-input"
                    error={null}
                    onErrorChange={() => {}}
                    onCommit={(value) => {
                      if (doc) updateNodeLabel(doc, node.id, value);
                      onSelectionChange([node.id]);
                      finishEdit(node.id);
                      return null;
                    }}
                    onCancel={() => finishEdit(node.id)}
                  />
                ) : (
                  <span className="tree-name outline-node-name">{label}</span>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
