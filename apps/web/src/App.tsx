import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Canvas } from './editor/Canvas';
import { CodePanel } from './editor/CodePanel';
import { Inspector } from './editor/Inspector';
import { Palette } from './editor/Palette';
import { Topbar } from './editor/Topbar';
import {
  DEFAULT_TITLE,
  downloadMermaid,
  loadBoardSettings,
  mermaidSource,
  saveBoardSettings,
  type BoardSettings,
  type Direction,
} from './editor/board';

type MobilePanel = 'palette' | 'inspector' | null;

export function App() {
  const [settings, setSettings] = useState<BoardSettings>(() => loadBoardSettings());
  const [saveFailed, setSaveFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [paletteCollapsed, setPaletteCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [codePanelExpanded, setCodePanelExpanded] = useState(false);
  const paletteButtonRef = useRef<HTMLButtonElement>(null);
  const inspectorButtonRef = useRef<HTMLButtonElement>(null);
  const lastPanelRef = useRef<Exclude<MobilePanel, null> | null>(null);

  useEffect(() => {
    setSaveFailed(!saveBoardSettings(settings));
  }, [settings]);

  useEffect(() => {
    if (!mobilePanel) {
      if (lastPanelRef.current) {
        const trigger =
          lastPanelRef.current === 'palette'
            ? paletteButtonRef.current
            : inspectorButtonRef.current;
        lastPanelRef.current = null;
        trigger?.focus();
      }
      return;
    }

    lastPanelRef.current = mobilePanel;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobilePanel(null);
      }
    }

    const desktop = window.matchMedia('(min-width: 1024px)');
    function handleViewportChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setMobilePanel(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    desktop.addEventListener('change', handleViewportChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      desktop.removeEventListener('change', handleViewportChange);
    };
  }, [mobilePanel]);

  function updateSettings(patch: Partial<BoardSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function handleTitleBlur() {
    setSettings((current) =>
      current.title.trim() === '' ? { ...current, title: DEFAULT_TITLE } : current,
    );
  }

  function toggleMobilePanel(panel: Exclude<MobilePanel, null>) {
    setMobilePanel((current) => (current === panel ? null : panel));
  }

  const source = mermaidSource(settings);

  const paletteDismissDesktop = {
    label: 'Collapse shape palette',
    icon: <PanelLeftClose size={16} aria-hidden="true" />,
    onClick: () => setPaletteCollapsed(true),
  };
  const paletteDismissDrawer = {
    label: 'Close shape palette',
    icon: <X size={16} aria-hidden="true" />,
    onClick: () => setMobilePanel(null),
    autoFocus: true,
  };
  const inspectorDismissDesktop = {
    label: 'Collapse inspector',
    icon: <PanelRightClose size={16} aria-hidden="true" />,
    onClick: () => setInspectorCollapsed(true),
  };
  const inspectorDismissDrawer = {
    label: 'Close inspector',
    icon: <X size={16} aria-hidden="true" />,
    onClick: () => setMobilePanel(null),
    autoFocus: true,
  };

  return (
    <div className="shell">
      <h1 className="sr-only">Podmesh diagram editor</h1>

      <div className="shell-surface" inert={mobilePanel !== null}>
        <Topbar
          title={settings.title}
          onTitleChange={(title) => updateSettings({ title })}
          onTitleBlur={handleTitleBlur}
          saveFailed={saveFailed}
          onExport={() => downloadMermaid(source)}
          onOpenPalette={() => toggleMobilePanel('palette')}
          onOpenInspector={() => toggleMobilePanel('inspector')}
          paletteOpen={mobilePanel === 'palette'}
          inspectorOpen={mobilePanel === 'inspector'}
          paletteButtonRef={paletteButtonRef}
          inspectorButtonRef={inspectorButtonRef}
        />

        <div
          className="workspace"
          data-palette={paletteCollapsed ? 'collapsed' : 'expanded'}
          data-inspector={inspectorCollapsed ? 'collapsed' : 'expanded'}
        >
          {paletteCollapsed ? (
            <aside className="panel-rail panel-rail-left" aria-label="Shape palette">
              <button
                type="button"
                className="icon-button"
                aria-label="Expand shape palette"
                title="Expand shape palette"
                onClick={() => setPaletteCollapsed(false)}
              >
                <PanelLeftOpen size={16} aria-hidden="true" />
              </button>
            </aside>
          ) : (
            <aside className="panel-slot palette-slot" aria-label="Shape palette">
              <Palette search={search} onSearchChange={setSearch} dismiss={paletteDismissDesktop} />
            </aside>
          )}

          <Canvas direction={settings.direction} showGrid={settings.showGrid} />

          {inspectorCollapsed ? (
            <aside className="panel-rail panel-rail-right" aria-label="Inspector">
              <button
                type="button"
                className="icon-button"
                aria-label="Expand inspector"
                title="Expand inspector"
                onClick={() => setInspectorCollapsed(false)}
              >
                <PanelRightOpen size={16} aria-hidden="true" />
              </button>
            </aside>
          ) : (
            <aside className="panel-slot inspector-slot" aria-label="Inspector">
              <Inspector
                direction={settings.direction}
                onDirectionChange={(direction: Direction) => updateSettings({ direction })}
                showGrid={settings.showGrid}
                onShowGridChange={(showGrid) => updateSettings({ showGrid })}
                dismiss={inspectorDismissDesktop}
              />
            </aside>
          )}
        </div>

        <CodePanel
          source={source}
          expanded={codePanelExpanded}
          onToggleExpanded={() => setCodePanelExpanded((current) => !current)}
          onDownload={() => downloadMermaid(source)}
        />

        <footer className="statusbar">
          <span>No selection</span>
          <span>Zoom 100%</span>
        </footer>
      </div>

      {mobilePanel && (
        <div className="drawer-layer">
          <button
            type="button"
            className="drawer-backdrop"
            aria-label="Close panel"
            onClick={() => setMobilePanel(null)}
          />
          <div
            className={`drawer ${mobilePanel === 'palette' ? 'drawer-left' : 'drawer-right'}`}
            role="dialog"
            aria-modal="true"
            aria-label={mobilePanel === 'palette' ? 'Shape palette' : 'Inspector'}
          >
            {mobilePanel === 'palette' ? (
              <Palette search={search} onSearchChange={setSearch} dismiss={paletteDismissDrawer} />
            ) : (
              <Inspector
                direction={settings.direction}
                onDirectionChange={(direction: Direction) => updateSettings({ direction })}
                showGrid={settings.showGrid}
                onShowGridChange={(showGrid) => updateSettings({ showGrid })}
                dismiss={inspectorDismissDrawer}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
