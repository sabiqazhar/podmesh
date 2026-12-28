import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { parkFocusReturnTarget } from './focusReturn';

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  onSelect: () => void;
}

interface PopoverMenuProps {
  label: string;
  items: MenuItem[];
  position: { x: number; y: number };
  onClose: () => void;
  note?: string;
}

export const MENU_WIDTH = 224;
const MENU_MAX_HEIGHT = 300;

export function PopoverMenu({ label, items, position, onClose, note }: PopoverMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const skipRestoreRef = useRef(false);
  const selectedRef = useRef(false);
  const [previousFocus] = useState<HTMLElement | null>(() =>
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  onCloseRef.current = onClose;

  useEffect(() => {
    const menu = menuRef.current;
    // Drop any focus-return target parked by an earlier menu/dialog chain.
    parkFocusReturnTarget(null);
    const enabled = menu
      ? Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)'))
      : [];
    (enabled[0] ?? menu)?.focus();

    function handlePointerDown(event: PointerEvent) {
      if (
        menuRef.current &&
        event.target instanceof Node &&
        !menuRef.current.contains(event.target)
      ) {
        onCloseRef.current();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      if (skipRestoreRef.current) {
        return;
      }
      if (selectedRef.current) {
        // An item opened a dialog: it owns focus now and restores the trigger
        // on close, because the shell is inert while the dialog is open.
        parkFocusReturnTarget(previousFocus);
        return;
      }
      const active = document.activeElement;
      const menuStillFocused = menuRef.current?.contains(active) ?? false;
      if (
        previousFocus?.isConnected &&
        (active === document.body || active === null || menuStillFocused)
      ) {
        previousFocus.focus();
      }
    };
  }, [previousFocus]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const menu = menuRef.current;
    if (!menu) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onCloseRef.current();
      return;
    }
    if (event.key === 'Tab') {
      skipRestoreRef.current = true;
      onCloseRef.current();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const enabled = Array.from(
      menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)'),
    );
    if (enabled.length === 0) {
      return;
    }
    const currentIndex = enabled.indexOf(document.activeElement as HTMLElement);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1 + enabled.length) % enabled.length;
    }
    if (event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + enabled.length) % enabled.length;
    }
    if (event.key === 'Home') {
      nextIndex = 0;
    }
    if (event.key === 'End') {
      nextIndex = enabled.length - 1;
    }
    enabled[nextIndex]?.focus();
  }

  const viewportWidth = typeof window === 'undefined' ? undefined : window.innerWidth;
  const viewportHeight = typeof window === 'undefined' ? undefined : window.innerHeight;
  const left = viewportWidth
    ? Math.max(8, Math.min(position.x, viewportWidth - MENU_WIDTH - 8))
    : position.x;
  const top = viewportHeight
    ? Math.max(8, Math.min(position.y, viewportHeight - MENU_MAX_HEIGHT))
    : position.y;

  return (
    <div
      ref={menuRef}
      className="menu"
      role="menu"
      aria-label={label}
      tabIndex={-1}
      style={{ left, top }}
      onKeyDown={handleKeyDown}
    >
      {items.map((item) => (
        <div key={item.id} role="none">
          {item.separatorBefore && <div role="separator" className="menu-separator" />}
          <button
            type="button"
            role="menuitem"
            className={`menu-item${item.danger ? ' is-danger' : ''}`}
            disabled={item.disabled}
            onClick={() => {
              selectedRef.current = true;
              item.onSelect();
              onCloseRef.current();
            }}
          >
            {item.icon && (
              <span className="menu-item-icon" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span className="menu-item-label">{item.label}</span>
          </button>
        </div>
      ))}
      {note && <p className="menu-note">{note}</p>}
    </div>
  );
}
