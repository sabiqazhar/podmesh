import { X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onAction: () => void;
  onDismiss: () => void;
}

export function Toast({ toast, onAction, onDismiss }: ToastProps) {
  return (
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
      {toast && (
        <div className="toast" key={toast.id}>
          <span className="toast-message">{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button type="button" className="toast-action" onClick={onAction}>
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            className="icon-button toast-close"
            aria-label="Dismiss notification"
            title="Dismiss"
            onClick={onDismiss}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
