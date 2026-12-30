import { memo } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type { BoardEdge } from '@podmesh/model';
import type { EdgeGeometry } from './edgeGeometry';
import { arrowheadPoints } from './edgeGeometry';

interface EdgeViewProps {
  edge: BoardEdge;
  geometry: EdgeGeometry;
  selected: boolean;
  onPointerDown: (event: ReactPointerEvent<SVGGElement>, edge: BoardEdge) => void;
  onDoubleClick: (edgeId: string) => void;
}

function EdgeLabelText({ label, geometry }: { label: string; geometry: EdgeGeometry }) {
  if (label.length === 0) return null;
  const lines = label.split('\n');
  const lineHeight = 16;
  const { x, y } = geometry.midpoint;
  const startY = lines.length === 1 ? y : y - ((lines.length - 1) * lineHeight) / 2;
  const renderText = (className: string) =>
    lines.length === 1 ? (
      <text
        key={className}
        className={className}
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {label}
      </text>
    ) : (
      <text
        key={className}
        className={className}
        x={x}
        y={startY}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {lines.map((line, index) => (
          <tspan key={index} x={x} dy={index === 0 ? 0 : lineHeight}>
            {line}
          </tspan>
        ))}
      </text>
    );
  return (
    <>
      {renderText('edge-label-halo')}
      {renderText('edge-label')}
    </>
  );
}

export const EdgeView = memo(function EdgeView({
  edge,
  geometry,
  selected,
  onPointerDown,
  onDoubleClick,
}: EdgeViewProps) {
  const className = ['scene-edge', selected ? 'is-selected' : '', `stroke-${edge.stroke}`]
    .filter(Boolean)
    .join(' ');
  const style = edge.styles?.stroke
    ? ({ '--edge-color': edge.styles.stroke } as CSSProperties)
    : undefined;
  const hasEndArrow = edge.arrow === 'arrow_point' || edge.arrow === 'double_arrow_point';
  const hasStartArrow = edge.arrow === 'double_arrow_point';
  const endArrow = hasEndArrow ? arrowheadPoints(geometry.end, geometry.endTangent) : null;
  const startArrow = hasStartArrow
    ? arrowheadPoints(geometry.start, {
        x: -geometry.startTangent.x,
        y: -geometry.startTangent.y,
      })
    : null;

  return (
    <g
      className={className}
      data-edge-id={edge.id}
      data-arrow={edge.arrow}
      data-stroke={edge.stroke}
      style={style}
      onPointerDown={(event) => onPointerDown(event, edge)}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onDoubleClick(edge.id);
      }}
    >
      <path className="edge-hit" d={geometry.path} />
      <path className="edge-path" d={geometry.path} />
      {startArrow && <polygon className="edge-arrowhead" data-end="start" points={startArrow} />}
      {endArrow && <polygon className="edge-arrowhead" data-end="end" points={endArrow} />}
      <EdgeLabelText label={edge.label} geometry={geometry} />
    </g>
  );
});

export function EdgeEndpointHandles({
  edgeId,
  geometry,
}: {
  edgeId: string;
  geometry: EdgeGeometry;
}) {
  return (
    <g className="edge-endpoints" data-edge-endpoints={edgeId} aria-hidden="true">
      <circle
        className="edge-endpoint-handle"
        cx={geometry.start.x}
        cy={geometry.start.y}
        r="4.5"
      />
      <circle className="edge-endpoint-handle" cx={geometry.end.x} cy={geometry.end.y} r="4.5" />
    </g>
  );
}

export function ConnectionPreview({ geometry }: { geometry: EdgeGeometry }) {
  const arrow = arrowheadPoints(geometry.end, geometry.endTangent);
  return (
    <g className="connection-preview" aria-hidden="true">
      <path className="connection-preview-path" d={geometry.path} />
      <polygon className="connection-preview-arrow" points={arrow} />
    </g>
  );
}
