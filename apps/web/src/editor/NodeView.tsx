import { memo } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Shape } from '@podmesh/model';
import type { SceneGroup, SceneNode } from './document';
import { PORT_SIDES, type PortSide } from './edgeGeometry';

export function ShapeGeometry({
  shape,
  width,
  height,
  fill,
  stroke,
}: {
  shape: Shape;
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
}) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const shapeStyle = {
    ...(fill ? { fill } : {}),
    ...(stroke ? { stroke } : {}),
  };
  const dividerStyle = stroke ? { stroke } : undefined;
  switch (shape) {
    case 'rect':
      return (
        <rect
          className="node-shape"
          x="0"
          y="0"
          width={width}
          height={height}
          rx="6"
          style={shapeStyle}
        />
      );
    case 'round':
      return (
        <rect
          className="node-shape"
          x="0"
          y="0"
          width={width}
          height={height}
          rx="12"
          style={shapeStyle}
        />
      );
    case 'stadium':
      return (
        <rect
          className="node-shape"
          x="0"
          y="0"
          width={width}
          height={height}
          rx={Math.min(height / 2, width / 2)}
          style={shapeStyle}
        />
      );
    case 'subroutine':
      return (
        <>
          <rect
            className="node-shape"
            x="0"
            y="0"
            width={width}
            height={height}
            rx="4"
            style={shapeStyle}
          />
          <path
            className="node-shape-divider"
            d={`M 12 0 V ${height} M ${width - 12} 0 V ${height}`}
            style={dividerStyle}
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
            style={shapeStyle}
          />
          <path
            className="node-shape-divider"
            d={`M 0 ${ellipseHeight} A ${halfWidth} ${ellipseHeight} 0 0 0 ${width} ${ellipseHeight}`}
            style={dividerStyle}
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
          style={shapeStyle}
        />
      );
    case 'diamond':
      return (
        <polygon
          className="node-shape"
          points={`${halfWidth},0 ${width},${halfHeight} ${halfWidth},${height} 0,${halfHeight}`}
          style={shapeStyle}
        />
      );
    case 'hexagon':
      return (
        <polygon
          className="node-shape"
          points={`${width * 0.25},0 ${width * 0.75},0 ${width},${halfHeight} ${width * 0.75},${height} ${width * 0.25},${height} 0,${halfHeight}`}
          style={shapeStyle}
        />
      );
    case 'asymmetric':
      return (
        <path
          className="node-shape"
          d={`M 0 0 H ${width} L ${width - 16} ${halfHeight} L ${width} ${height} H 0 Z`}
          style={shapeStyle}
        />
      );
    case 'parallelogram':
      return (
        <path
          className="node-shape"
          d={`M 16 0 H ${width} L ${width - 16} ${height} H 0 Z`}
          style={shapeStyle}
        />
      );
    case 'trapezoid':
      return (
        <path
          className="node-shape"
          d={`M 16 0 H ${width - 16} L ${width} ${height} H 0 Z`}
          style={shapeStyle}
        />
      );
  }
}

function NodeLabel({ node }: { node: SceneNode }) {
  if (node.label.length === 0) return null;
  const lines = node.label.split('\n');
  const lineHeight = 18;
  const centerX = node.width / 2;
  const centerY = node.height / 2;
  const textStyle = node.styles.color ? { fill: node.styles.color } : undefined;
  if (lines.length === 1) {
    return (
      <text
        className="node-label"
        x={centerX}
        y={centerY}
        textAnchor="middle"
        dominantBaseline="central"
        style={textStyle}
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
      style={textStyle}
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
  connectSource: boolean;
  connectTarget: boolean;
  connectHover: boolean;
  onPointerDown: (event: ReactPointerEvent<SVGGElement>, id: string) => void;
  onPortPointerDown: (
    event: ReactPointerEvent<SVGCircleElement>,
    id: string,
    side: PortSide,
  ) => void;
  onDoubleClick: (id: string) => void;
  onPointerEnter: (id: string) => void;
  onPointerLeave: (id: string) => void;
}

export const NodeView = memo(function NodeView({
  node,
  selected,
  hovered,
  dragging,
  connectSource,
  connectTarget,
  connectHover,
  onPointerDown,
  onPortPointerDown,
  onDoubleClick,
  onPointerEnter,
  onPointerLeave,
}: NodeViewProps) {
  const className = [
    'scene-node',
    selected ? 'is-selected' : '',
    hovered ? 'is-hovered' : '',
    dragging ? 'is-dragging' : '',
    connectSource ? 'is-connect-source' : '',
    connectTarget ? 'is-connect-target' : '',
    connectHover ? 'is-connect-hover' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const portPoints: Record<PortSide, { x: number; y: number }> = {
    top: { x: node.width / 2, y: 0 },
    right: { x: node.width, y: node.height / 2 },
    bottom: { x: node.width / 2, y: node.height },
    left: { x: 0, y: node.height / 2 },
  };

  return (
    <g
      className={className}
      data-node-id={node.id}
      transform={`translate(${node.x} ${node.y})`}
      onPointerDown={(event) => onPointerDown(event, node.id)}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onDoubleClick(node.id);
      }}
      onPointerEnter={() => onPointerEnter(node.id)}
      onPointerLeave={() => onPointerLeave(node.id)}
    >
      <ShapeGeometry
        shape={node.shape}
        width={node.width}
        height={node.height}
        fill={node.styles.fill}
        stroke={node.styles.stroke}
      />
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
        {PORT_SIDES.map((side) => {
          const port = portPoints[side];
          return (
            <circle
              key={side}
              className="node-port"
              data-port-side={side}
              cx={port.x}
              cy={port.y}
              r="5"
              onPointerDown={(event) => {
                event.stopPropagation();
                onPortPointerDown(event, node.id, side);
              }}
            />
          );
        })}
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
