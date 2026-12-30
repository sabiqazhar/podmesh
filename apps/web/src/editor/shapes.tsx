import type { ReactNode } from 'react';

export const SHAPE_DRAG_MIME = 'application/x-podmesh-shape';

export type ShapeId =
  | 'rect'
  | 'round'
  | 'stadium'
  | 'subroutine'
  | 'cylinder'
  | 'circle'
  | 'diamond'
  | 'hexagon'
  | 'asymmetric'
  | 'parallelogram'
  | 'trapezoid'
  | 'group';

export type PaletteGroup = 'Flowchart' | 'Containers';

export interface PaletteShape {
  id: ShapeId;
  label: string;
  group: PaletteGroup;
  keywords: readonly string[];
}

export const PALETTE_GROUPS: readonly PaletteGroup[] = ['Flowchart', 'Containers'];

export const PALETTE_SHAPES: readonly PaletteShape[] = [
  {
    id: 'rect',
    label: 'Process',
    group: 'Flowchart',
    keywords: ['rect', 'rectangle', 'process', 'step', 'box'],
  },
  {
    id: 'round',
    label: 'Rounded',
    group: 'Flowchart',
    keywords: ['round', 'rounded', 'rect', 'rectangle'],
  },
  {
    id: 'stadium',
    label: 'Start / End',
    group: 'Flowchart',
    keywords: ['stadium', 'start', 'end', 'terminator', 'pill'],
  },
  {
    id: 'subroutine',
    label: 'Subroutine',
    group: 'Flowchart',
    keywords: ['subroutine', 'subprocess', 'predefined'],
  },
  {
    id: 'cylinder',
    label: 'Database',
    group: 'Flowchart',
    keywords: ['cylinder', 'database', 'storage', 'db'],
  },
  {
    id: 'circle',
    label: 'Circle',
    group: 'Flowchart',
    keywords: ['circle', 'connector', 'junction'],
  },
  {
    id: 'diamond',
    label: 'Decision',
    group: 'Flowchart',
    keywords: ['diamond', 'decision', 'branch', 'condition'],
  },
  {
    id: 'hexagon',
    label: 'Hexagon',
    group: 'Flowchart',
    keywords: ['hexagon', 'preparation'],
  },
  {
    id: 'asymmetric',
    label: 'Asymmetric',
    group: 'Flowchart',
    keywords: ['asymmetric', 'flag', 'banner'],
  },
  {
    id: 'parallelogram',
    label: 'Parallelogram',
    group: 'Flowchart',
    keywords: ['parallelogram', 'input', 'output', 'data'],
  },
  {
    id: 'trapezoid',
    label: 'Trapezoid',
    group: 'Flowchart',
    keywords: ['trapezoid', 'manual', 'operation'],
  },
  {
    id: 'group',
    label: 'Group',
    group: 'Containers',
    keywords: ['group', 'container', 'subgraph', 'cluster'],
  },
];

function previewGeometry(shape: ShapeId): ReactNode {
  switch (shape) {
    case 'rect':
      return <rect x="2.5" y="6.5" width="19" height="11" rx="1" />;
    case 'round':
      return <rect x="2.5" y="6.5" width="19" height="11" rx="4.5" />;
    case 'stadium':
      return <rect x="2" y="6.5" width="20" height="11" rx="5.5" />;
    case 'subroutine':
      return (
        <>
          <rect x="2.5" y="6.5" width="19" height="11" rx="1" />
          <path d="M6.5 6.5v11M17.5 6.5v11" />
        </>
      );
    case 'cylinder':
      return (
        <>
          <ellipse cx="12" cy="7.5" rx="7.5" ry="2.75" />
          <path d="M4.5 7.5v9c0 1.52 3.36 2.75 7.5 2.75s7.5-1.23 7.5-2.75v-9" />
        </>
      );
    case 'circle':
      return <circle cx="12" cy="12" r="8" />;
    case 'diamond':
      return <path d="M12 3.5 20.5 12 12 20.5 3.5 12Z" />;
    case 'hexagon':
      return <path d="M7.5 5.5h9L21 12l-4.5 6.5h-9L3 12Z" />;
    case 'asymmetric':
      return <path d="M3 6.5h18l-4 5.5 4 5.5H3Z" />;
    case 'parallelogram':
      return <path d="M6 6.5h16l-4 11H2Z" />;
    case 'trapezoid':
      return <path d="M6.5 6.5h11l4 11h-19Z" />;
    case 'group':
      return <rect x="2.5" y="4.5" width="19" height="15" rx="2" strokeDasharray="3 2.5" />;
  }
}

export function ShapePreview({ shape }: { shape: ShapeId }) {
  return (
    <svg
      className="shape-preview"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {previewGeometry(shape)}
      </g>
    </svg>
  );
}
