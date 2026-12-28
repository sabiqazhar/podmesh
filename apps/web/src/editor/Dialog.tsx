import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { takeFocusReturnTarget } from './focusReturn';

const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

interface DialogProps {
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  shouldRestoreFocus?: () => boolean;
  className?: string;
}

export function Dialog({
  title,
  description,
  children,
  footer,
  onClose,
  shouldRestoreFocus,
  className,
}: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const shouldRestoreRef = useRef(shouldRestoreFocus);
  const parkedFocusRef = useRef<HTMLElement | null>(null);
  const [previousFocus] = useState<HTMLElement | null>(() =>
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  onCloseRef.current = onClose;
  shouldRestoreRef.current = shouldRestoreFocus;

  useEffect(() => {
    const dialog = dialogRef.current;
    // A popover menu that opened this dialog cannot restore focus to its
    // trigger while the shell is inert behind the dialog, so it parks the
    // trigger in focusReturn and this dialog restores to it on close.
    const parked = takeFocusReturnTarget();
    if (parked) {
      parkedFocusRef.current = parked;
    }

    function getFocusable(): HTMLElement[] {
      if (!dialog) {
        return [];
      }
      return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.tabIndex !== -1 && !element.hasAttribute('disabled'),
      );
    }

    const initial =
      dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? getFocusable()[0] ?? dialog;
    initial?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        return;
      }
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === dialog || !dialog?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const shouldRestore = shouldRestoreRef.current ? shouldRestoreRef.current() : true;
      if (!shouldRestore) {
        return;
      }
      const target = previousFocus?.isConnected ? previousFocus : parkedFocusRef.current;
      if (target?.isConnected) {
        target.focus();
      }
    };
  }, []);

  return (
    <div className="dialog-layer">
      <button
        type="button"
        className="dialog-backdrop"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={() => onCloseRef.current()}
      />
      <div
        ref={dialogRef}
        className={`dialog${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <div className="dialog-header">
          <div className="dialog-heading">
            <h2 id={titleId} className="dialog-title">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="dialog-description">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            title="Close dialog"
            onClick={() => onCloseRef.current()}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children !== undefined && children !== null && (
          <div className="dialog-body">{children}</div>
        )}
        {footer && <div className="dialog-footer">{footer}</div>}
      </div>
    </div>
  );
}
