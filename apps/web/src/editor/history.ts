import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import { LOCAL_ORIGIN } from './document';

export interface BoardHistory {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

export function createBoardUndoManager(doc: Y.Doc): Y.UndoManager {
  const manager = new Y.UndoManager(doc, {
    trackedOrigins: new Set([LOCAL_ORIGIN]),
    captureTimeout: 500,
  });
  // Start a fresh undo step for every local transaction. This keeps quick
  // successive edits (for example multi-node paste) deterministic.
  manager.on('stack-item-added', () => manager.stopCapturing());
  return manager;
}

export function useBoardHistory(doc: Y.Doc | null): BoardHistory {
  const [, setRevision] = useState(0);
  const [entry, setEntry] = useState<{ doc: Y.Doc; manager: Y.UndoManager } | null>(null);

  useEffect(() => {
    if (!doc) return;
    const manager = createBoardUndoManager(doc);
    const bump = () => setRevision((revision) => revision + 1);
    manager.on('stack-item-added', bump);
    manager.on('stack-item-updated', bump);
    manager.on('stack-item-popped', bump);
    manager.on('stack-cleared', bump);
    setEntry({ doc, manager });
    return () => {
      manager.destroy();
    };
  }, [doc]);

  const active = entry && entry.doc === doc ? entry.manager : null;

  return {
    canUndo: active?.canUndo() ?? false,
    canRedo: active?.canRedo() ?? false,
    undo: () => {
      active?.undo();
    },
    redo: () => {
      active?.redo();
    },
  };
}
