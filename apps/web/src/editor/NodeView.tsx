import { memo } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Shape } from '@podmesh/model';
import type { SceneGroup, SceneNode } from './document';

export function ShapeGeometry({
  shape,
  width,
  height,
}: {
  shape: Shape;
  width: number;
  height: number;
}) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  switch (shape) {
    case 'rect':
      return <rect className="node-shape" x="0" y="0" width={width} height={height} rx="6" />;
    case 'round':
      return <rect className="node-shape" x="0" y="0" width={width} height={height} rx="12" />;
    case 'stadium':
      return (
        <rect
          className="node-shape"
          x="0"
          y="0"
          width={width}
          height={height}
          rx={Math.min(height / 2, width / 2)}
        />
      );
    case 'subroutine':
      return (
        <>
          <rect className="node-shape" x="0" y="0" width={width} height={height} rx="4" />
          <path
            className="node-shape-divider"
            d={`M 12 0 V ${height} M ${width - 12} 0 V ${height}`}
          />
        </>
      );
    case 'cylinder': {
      const ellipseHeight = Math.min(14, height / 4);
      return (
        <>
          <path
            className="node-shape"
            d={`M 0 ${ellipseHeight} A ${halfWidth} ${ellipseHeight} 0 0 1 ${width} ${ellipseHeight} V ${height - ellipseHeight} A ${halfWidth} ${ellipseHeight} 0 0 1 0 ${height - ellipseHeight} Z`}
          />
          <path
            className="node-shape-divider"
            d={`M 0 ${ellipseHeight} A ${halfWidth} ${ellipseHeight} 0 0 0 ${width} ${ellipseHeight}`}
          />
        </>
      );
    }
    case 'circle':
      return (
        <ellipse
          className="node-shape"
          cx={halfWidth}
          cy={halfHeight}
          rx={halfWidth}
          ry={halfHeight}
        />
      );
    case 'diamond':
      return (
        <polygon
          className="node-shape"
          points={`${halfWidth},0 ${width},${halfHeight} ${halfWidth},${height} 0,${halfHeight}`}
        />
      );
    case 'hexagon':
      return (
        <polygon
          className="node-shape"
          points={`${width * 0.25},0 ${width * 0.75},0 ${width},${halfHeight} ${width * 0.75},${height} ${width * 0.25},${height} 0,${halfHeight}`}
        />
      );
    case 'asymmetric':
      return (
        <path
          className="node-shape"
          d={`M 0 0 H ${width} L ${width - 16} ${halfHeight} L ${width} ${height} H 0 Z`}
        />
      );
    case 'parallelogram':
      return (
        <path className="node-shape" d={`M 16 0 H ${width} L ${width - 16} ${height} H 0 Z`} />
      );
    case 'trapezoid':
      return (
        <path className="node-shape" d={`M 16 0 H ${width - 16} L ${width} ${height} H 0 Z`} />
      );
  }
}

function NodeLabel({ node }: { node: SceneNode }) {
  if (node.label.length === 0) return null;
  const lines = node.label.split('\n');
  const lineHeight = 18;
  const centerX = node.width / 2;
  const centerY = node.height / 2;
  if (lines.length === 1) {
    return (
      <text
        className="node-label"
        x={centerX}
        y={centerY}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {node.label}
      </text>
    );
  }
  const offset = -((lines.length - 1) * lineHeight) / 2;
  return (
    <text
      className="node-label"
      x={centerX}
      y={centerY}
      textAnchor="middle"
      dominantBaseline="central"
    >
      {lines.map((line, index) => (
        <tspan key={index} x={centerX} dy={index === 0 ? offset : lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

interface NodeViewProps {
  node: SceneNode;
  selected: boolean;
  hovered: boolean;
  dragging: boolean;
  onPointerDown: (event: ReactPointerEvent<SVGGElement>, id: string) => void;
  onPointerEnter: (id: string) => void;
  onPointerLeave: (id: string) => void;
}

export const NodeView = memo(function NodeView({
  node,
  selected,
  hovered,
  dragging,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
}: NodeViewProps) {
  const className = [
    'scene-node',
    selected ? 'is-selected' : '',
    hovered ? 'is-hovered' : '',
    dragging ? 'is-dragging' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const ports = [
    { x: node.width / 2, y: 0 },
    { x: node.width, y: node.height / 2 },
    { x: node.width / 2, y: node.height },
    { x: 0, y: node.height / 2 },
  ];

  return (
    <g
      className={className}
      data-node-id={node.id}
      transform={`translate(${node.x} ${node.y})`}
      onPointerDown={(event) => onPointerDown(event, node.id)}
      onPointerEnter={() => onPointerEnter(node.id)}
      onPointerLeave={() => onPointerLeave(node.id)}
    >
      <ShapeGeometry shape={node.shape} width={node.width} height={node.height} />
      <NodeLabel node={node} />
      {selected && (
        <rect
          className="node-selection-ring"
          x="-5"
          y="-5"
          width={node.width + 10}
          height={node.height + 10}
          rx="10"
          aria-hidden="true"
        />
      )}
      <g aria-hidden="true">
        {ports.map((port, index) => (
          <circle key={index} className="node-port" cx={port.x} cy={port.y} r="4" />
        ))}
      </g>
    </g>
  );
});

interface GroupViewProps {
  group: SceneGroup;
}

export const GroupView = memo(function GroupView({ group }: GroupViewProps) {
  return (
    <g
      className="scene-group"
      data-group-id={group.id}
      transform={`translate(${group.x} ${group.y})`}
    >
      <rect x="0" y="0" width={group.w} height={group.h} rx="8" />
      <text className="scene-group-title" x="12" y="20">
        {group.title}
      </text>
    </g>
  );
});
