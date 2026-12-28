import { BRAND_NAME } from '@podmesh/ui';
import { Network } from 'lucide-react';

export function App() {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Network size={16} strokeWidth={2} />
          </span>
          <span className="brand-name">{BRAND_NAME}</span>
          <span className="badge">Walking skeleton</span>
        </div>
        <div className="topbar-meta">Web + server + SQLite</div>
      </header>

      <div className="workspace">
        <aside className="palette" aria-label="Shape palette placeholder">
          <div className="panel-title">Palette</div>
          <div className="palette-item">Process</div>
          <div className="palette-item">Decision</div>
          <div className="palette-item">Group</div>
        </aside>

        <main className="canvas" aria-label="Canvas placeholder">
          <div className="canvas-hint">
            <div className="canvas-hint-title">Canvas ready</div>
            <div className="canvas-hint-body">The editor shell arrives in ticket 04.</div>
          </div>
        </main>

        <aside className="inspector" aria-label="Inspector placeholder">
          <div className="panel-title">Inspector</div>
          <p className="muted">Board settings will appear here.</p>
        </aside>
      </div>

      <footer className="statusbar">
        <span className="status-left">
          <span className="status-dot" aria-hidden="true" />
          <span>Ready</span>
        </span>
        <span>Single node · SQLite</span>
      </footer>
    </div>
  );
}
