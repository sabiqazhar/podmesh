import type { ReactNode } from 'react';

export interface PanelDismiss {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  autoFocus?: boolean;
}
