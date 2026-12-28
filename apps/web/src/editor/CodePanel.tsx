import { Check, ChevronDown, ChevronUp, Copy, Download, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';

const TABS = [
  { id: 'mermaid', label: 'Mermaid' },
  { id: 'prompt', label: 'Agent prompt' },
  { id: 'validation', label: 'Validation' },
] as const;

type TabId = (typeof TABS)[number]['id'];
type CopyStatus = 'idle' | 'copied' | 'failed';

interface CodePanelProps {
  source: string;
  hasBoard: boolean;
  expanded: boolean;
  onToggleExpanded: () => void;
  onDownload: () => void;
}

export function CodePanel({
  source,
  hasBoard,
  expanded,
  onToggleExpanded,
  onDownload,
}: CodePanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>('mermaid');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle');

  useEffect(() => {
    if (copyStatus === 'idle') {
      return;
    }
    const timer = window.setTimeout(() => setCopyStatus('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(source);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TABS.length;
    }
    if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    }
    if (event.key === 'Home') {
      nextIndex = 0;
    }
    if (event.key === 'End') {
      nextIndex = TABS.length - 1;
    }
    const nextTab = TABS[nextIndex];
    if (!nextTab) {
      return;
    }
    setActiveTab(nextTab.id);
    document.getElementById(`code-tab-${nextTab.id}`)?.focus();
  }

  const copyLabel =
    copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy failed' : 'Copy';
  const isExpanded = expanded && hasBoard;

  if (!hasBoard) {
    return (
      <section className="code-panel" aria-label="Code and agent panel" data-expanded="false">
        <div className="code-panel-header">
          <span className="code-toggle code-toggle-disabled" aria-disabled="true">
            Mermaid source
          </span>
          <span className="code-summary">No board open</span>
        </div>
      </section>
    );
  }

  return (
    <section className="code-panel" aria-label="Code and agent panel" data-expanded={isExpanded}>
      <div className="code-panel-header">
        {isExpanded ? (
          <>
            <div className="code-tabs" role="tablist" aria-label="Board source views">
              {TABS.map((tab, index) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`code-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    className="code-tab"
                    aria-selected={selected}
                    aria-controls={`code-panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="code-actions">
              {activeTab === 'mermaid' && (
                <>
                  <button type="button" className="button-secondary" onClick={handleCopy}>
                    {copyStatus === 'copied' ? (
                      <Check size={14} aria-hidden="true" />
                    ) : copyStatus === 'failed' ? (
                      <TriangleAlert size={14} aria-hidden="true" />
                    ) : (
                      <Copy size={14} aria-hidden="true" />
                    )}
                    {copyLabel}
                  </button>
                  <button type="button" className="button-secondary" onClick={onDownload}>
                    <Download size={14} aria-hidden="true" />
                    Download .mmd
                  </button>
                </>
              )}
              <button
                type="button"
                className="icon-button"
                aria-label="Collapse code panel"
                title="Collapse code panel"
                onClick={onToggleExpanded}
              >
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              className="code-toggle"
              aria-expanded={false}
              onClick={onToggleExpanded}
            >
              <ChevronUp size={14} aria-hidden="true" />
              Mermaid source
            </button>
            <span className="code-summary">{source}</span>
          </>
        )}
      </div>

      {isExpanded && (
        <div className="code-body">
          {activeTab === 'mermaid' && (
            <div
              id="code-panel-mermaid"
              className="code-content"
              role="tabpanel"
              aria-labelledby="code-tab-mermaid"
              tabIndex={0}
            >
              <pre className="code-block">
                <code>{source}</code>
              </pre>
            </div>
          )}
          {/* TODO(ticket 09): render the generated agent prompt from the board. */}
          {activeTab === 'prompt' && (
            <div
              id="code-panel-prompt"
              className="code-content"
              role="tabpanel"
              aria-labelledby="code-tab-prompt"
              tabIndex={0}
            >
              <p className="code-empty">
                No prompt yet. The agent prompt is generated from the board once shapes are on the
                canvas.
              </p>
            </div>
          )}
          {/* TODO(ticket 08): render parser and serializer validation messages. */}
          {activeTab === 'validation' && (
            <div
              id="code-panel-validation"
              className="code-content"
              role="tabpanel"
              aria-labelledby="code-tab-validation"
              tabIndex={0}
            >
              <p className="code-empty">
                No validation issues. There is nothing on the board to check yet.
              </p>
            </div>
          )}
        </div>
      )}

      <span className="sr-only" role="status">
        {copyStatus === 'copied' ? 'Mermaid copied' : copyStatus === 'failed' ? 'Copy failed' : ''}
      </span>
    </section>
  );
}
