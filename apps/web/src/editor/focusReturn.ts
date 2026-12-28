let pendingReturnTarget: HTMLElement | null = null;

/**
 * One-shot focus return handoff between a closing popover menu and a dialog
 * opened from one of its items. Menus cannot restore focus to their trigger
 * while the shell is inert behind the dialog, so the trigger is parked here
 * and the dialog restores to it when it closes.
 */
export function parkFocusReturnTarget(element: HTMLElement | null): void {
  pendingReturnTarget = element;
}

export function peekFocusReturnTarget(): HTMLElement | null {
  return pendingReturnTarget;
}

export function takeFocusReturnTarget(): HTMLElement | null {
  const target = pendingReturnTarget;
  pendingReturnTarget = null;
  return target;
}
