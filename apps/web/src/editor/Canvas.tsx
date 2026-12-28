import type { RefObject } from 'react';
import type { Direction } from './board';

interface CanvasProps {
  hasBoard: boolean;
  direction: Direction;
  showGrid: boolean;
  canvasRef: RefObject<HTMLElement | null>;
}

function DiagramMotif({ direction }: { direction: Direction }) {
  if (direction === 'LR' || direction === 'RL') {
    return (
      <svg
        className="canvas-motif"
        viewBox="0 0 208 96"
        width="208"
        height="96"
        aria-hidden="true"
        focusable="false"
      >
        <g transform={direction === 'RL' ? 'rotate(180 104 48)' : undefined}>
          <g className="motif-edge">
            <path d="M60 48h14" />
            <path d="m73.5 43.5 4.5 4.5-4.5 4.5" />
            <path d="M130 48h20" />
            <path d="m149.5 43.5 4.5 4.5-4.5 4.5" />
          </g>
          <g className="motif-node">
            <rect x="4" y="36" width="56" height="24" rx="12" />
            <rect x="82" y="35" width="48" height="26" rx="2" />
            <path d="M176 32 192 48 176 64 160 48Z" />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="canvas-motif"
      viewBox="0 0 160 132"
      width="160"
      height="132"
      aria-hidden="true"
      focusable="false"
    >
      <g transform={direction === 'BT' ? 'rotate(180 80 66)' : undefined}>
        <g className="motif-edge">
          <path d="M80 30v16" />
          <path d="m75.5 45.5 4.5 4.5 4.5-4.5" />
          <path d="M80 78v12" />
          <path d="m75.5 89.5 4.5 4.5 4.5-4.5" />
        </g>
        <g className="motif-node">
          <rect x="48" y="6" width="64" height="24" rx="12" />
          <rect x="44" y="52" width="72" height="26" rx="2" />
          <path d="M80 96 96 112 80 128 64 112Z" />
        </g>
      </g>
    </svg>
  );
}

export function Canvas({ hasBoard, direction, showGrid, canvasRef }: CanvasProps) {
  return (
    <main
      ref={canvasRef}
      id="board-canvas"
      className="canvas"
      aria-label="Diagram canvas"
      tabIndex={-1}
      data-grid={hasBoard && showGrid ? 'on' : 'off'}
    >
      {hasBoard ? (
        // TODO(ticket 04): replace the empty state with the interactive SVG canvas once it lands.
        <div className="canvas-empty">
          <DiagramMotif direction={direction} />
          <h2 className="canvas-empty-title">This board is empty</h2>
          <p className="canvas-empty-body">
            Shape placement and connectors are coming soon. Set the diagram direction in the Board
            panel to prepare the layout.
          </p>
        </div>
      ) : (
        <div className="canvas-empty">
          <h2 className="canvas-empty-title">Select a board or create one.</h2>
          <p className="canvas-empty-body">
            Open a board from the Files tab or create a new one to start a session.
          </p>
        </div>
      )}
    </main>
  );
}
