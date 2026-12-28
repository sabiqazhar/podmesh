import { ArrowLeft, FileCode, Folder, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from './Dialog';
import type { TrashItem } from './vault';

interface TrashViewProps {
  items: TrashItem[];
  onBack: () => void;
  onRestore: (id: string) => void;
  onDeletePermanently: (id: string) => void;
}

function formatDeletedDate(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(timestamp);
}

export function TrashView({ items, onBack, onRestore, onDeletePermanently }: TrashViewProps) {
  const [confirming, setConfirming] = useState<TrashItem | null>(null);

  function confirmDelete() {
    if (!confirming) {
      return;
    }
    const id = confirming.id;
    setConfirming(null);
    onDeletePermanently(id);
  }

  return (
    <div className="trash-view">
      <div className="trash-header">
        <button
          type="button"
          className="icon-button"
          aria-label="Back to files"
          title="Back to files"
          onClick={onBack}
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <h2 className="trash-title">Trash</h2>
      </div>

      {items.length === 0 ? (
        <p className="trash-empty">Trash is empty.</p>
      ) : (
        <ul className="trash-list">
          {items.map((item) => (
            <li key={item.id} className="trash-row">
              <div className="trash-row-main">
                <span className="trash-row-name">
                  {item.kind === 'folder' ? (
                    <Folder size={14} aria-hidden="true" />
                  ) : (
                    <FileCode size={14} aria-hidden="true" />
                  )}
                  <span>{item.name}</span>
                </span>
                <span className="trash-row-meta">
                  {item.kind === 'folder' && item.childCount > 0
                    ? `${item.childCount} ${item.childCount === 1 ? 'item' : 'items'} · `
                    : ''}
                  {item.originalPath} · Deleted {formatDeletedDate(item.deletedAt)}
                </span>
              </div>
              <div className="trash-row-actions">
                <button
                  type="button"
                  className="button-secondary"
                  aria-label={`Restore ${item.name}`}
                  onClick={() => onRestore(item.id)}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Restore
                </button>
                <button
                  type="button"
                  className="button-secondary trash-delete"
                  aria-label={`Delete ${item.name} permanently`}
                  onClick={() => setConfirming(item)}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {confirming && (
        <Dialog
          title="Delete permanently?"
          description={
            confirming.kind === 'folder' && confirming.childCount > 0
              ? `"${confirming.name}" and its ${confirming.childCount} ${
                  confirming.childCount === 1 ? 'item' : 'items'
                } will be permanently deleted. This cannot be undone.`
              : `"${confirming.name}" will be permanently deleted. This cannot be undone.`
          }
          onClose={() => setConfirming(null)}
          footer={
            <>
              <button
                type="button"
                className="button-secondary"
                data-autofocus
                onClick={() => setConfirming(null)}
              >
                Cancel
              </button>
              <button type="button" className="button-danger" onClick={confirmDelete}>
                Delete permanently
              </button>
            </>
          }
        />
      )}
    </div>
  );
}
