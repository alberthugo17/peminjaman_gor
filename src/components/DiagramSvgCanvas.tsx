import React, { useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { DiagramEdge, DiagramNode, DiagramPage, EdgeMarker, Point } from '../diagrams/types';

interface DiagramSvgCanvasProps {
  page: DiagramPage;
  selectedNodeId: string | null;
  onSelectNode: (node: DiagramNode | null) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

function getAnchor(node: DiagramNode, rx = 0.5, ry = 0.5): Point {
  return { x: node.x + node.width * rx, y: node.y + node.height * ry };
}

function buildEdgePath(edge: DiagramEdge, nodeMap: Map<string, DiagramNode>): Point[] {
  const src = nodeMap.get(edge.source);
  const tgt = nodeMap.get(edge.target);
  if (!src || !tgt) return [];
  const start = getAnchor(src, edge.exitX ?? 0.5, edge.exitY ?? 0.5);
  const end = getAnchor(tgt, edge.entryX ?? 0.5, edge.entryY ?? 0.5);
  const pts: Point[] = [start];
  if (edge.waypoints && edge.waypoints.length > 0) {
    pts.push(...edge.waypoints);
  }
  pts.push(end);
  return pts;
}

function getLabelPoint(pts: Point[]): Point {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 2) {
    return { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
  }
  let total = 0;
  const segs: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segs.push(len);
    total += len;
  }
  let target = total * 0.5;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i]) {
      const t = segs[i] === 0 ? 0 : target / segs[i];
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
      };
    }
    target -= segs[i];
  }
  return pts[Math.floor(pts.length / 2)];
}

function getEndPointAlong(pts: Point[], fromStart: boolean, dist: number): Point {
  if (pts.length < 2) return pts[0] ?? { x: 0, y: 0 };
  const a = fromStart ? pts[0] : pts[pts.length - 1];
  const b = fromStart ? pts[1] : pts[pts.length - 2];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: a.x + (dx / len) * dist, y: a.y + (dy / len) * dist };
}

function renderMarkerShape(
  edgeId: string,
  marker: EdgeMarker | undefined,
  pts: Point[],
  fromStart: boolean,
  stroke: string
) {
  if (!marker || marker === 'none' || pts.length < 2) return null;
  const tip = fromStart ? pts[0] : pts[pts.length - 1];
  const next = fromStart ? pts[1] : pts[pts.length - 2];
  const angle = Math.atan2(tip.y - next.y, tip.x - next.x); // points toward tip
  const deg = (angle * 180) / Math.PI;
  const transform = `translate(${tip.x},${tip.y}) rotate(${deg})`;

  switch (marker) {
    case 'arrow':
      return <polygon key={`${edgeId}-${fromStart}-a`} transform={transform} points="0,0 -10,-4.5 -10,4.5" fill={stroke} />;
    case 'openArrow':
      return (
        <polyline
          key={`${edgeId}-${fromStart}-oa`}
          transform={transform}
          points="-9,-4.5 0,0 -9,4.5"
          fill="none"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'hollowTriangle':
      return (
        <polygon
          key={`${edgeId}-${fromStart}-ht`}
          transform={transform}
          points="0,0 -12,-6 -12,6"
          fill="#ffffff"
          stroke={stroke}
          strokeWidth={1.6}
        />
      );
    case 'diamond':
      return (
        <polygon
          key={`${edgeId}-${fromStart}-dm`}
          transform={transform}
          points="0,0 -8,-4.5 -16,0 -8,4.5"
          fill={stroke}
          stroke={stroke}
          strokeWidth={1}
        />
      );
    case 'erOne':
      return (
        <g key={`${edgeId}-${fromStart}-e1`} transform={transform} stroke={stroke} strokeWidth={1.6}>
          <line x1={-6} y1={-6} x2={-6} y2={6} />
          <line x1={-10} y1={-6} x2={-10} y2={6} />
        </g>
      );
    case 'erMany':
    case 'erOneToMany':
      return (
        <g key={`${edgeId}-${fromStart}-em`} transform={transform} stroke={stroke} strokeWidth={1.6} fill="none">
          <polyline points="0,-6 -10,0 0,6" />
          <line x1={-10} y1={0} x2={0} y2={0} />
          <line x1={-13} y1={-6} x2={-13} y2={6} />
        </g>
      );
    case 'erZeroToOne':
      return (
        <g key={`${edgeId}-${fromStart}-e01`} transform={transform} stroke={stroke} strokeWidth={1.6} fill="#ffffff">
          <circle cx={-12} cy={0} r={3.5} />
          <line x1={-5} y1={-6} x2={-5} y2={6} />
        </g>
      );
    case 'erZeroToMany':
      return (
        <g key={`${edgeId}-${fromStart}-e0m`} transform={transform} stroke={stroke} strokeWidth={1.6} fill="none">
          <polyline points="0,-6 -10,0 0,6" />
          <line x1={-10} y1={0} x2={0} y2={0} />
          <circle cx={-15} cy={0} r={3.5} fill="#ffffff" />
        </g>
      );
  }
}

function renderMultiline(text: string, x: number, y: number, lineHeight: number, className?: string, fill?: string) {
  const lines = text.split('\n');
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  return lines.map((ln, idx) => (
    <tspan key={idx} x={x} y={startY + idx * lineHeight} className={className} fill={fill}>
      {ln}
    </tspan>
  ));
}

export const DiagramSvgCanvas: React.FC<DiagramSvgCanvasProps> = ({
  page,
  selectedNodeId,
  onSelectNode,
  svgRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.84);
  const [pan, setPan] = useState<Point>({ x: 16, y: 12 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<Point>({ x: 0, y: 0 });
  const panStart = useRef<Point>({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);

  const nodeMap = useMemo(() => new Map(page.nodes.map((n) => [n.id, n])), [page.nodes]);
  const sortedNodes = useMemo(
    () => [...page.nodes].sort((a, b) => (a.z ?? 0) - (b.z ?? 0)),
    [page.nodes]
  );

  const fitToContainer = React.useCallback((pg: DiagramPage) => {
    const el = containerRef.current;
    const vw = el?.clientWidth ?? 1080;
    const vh = el?.clientHeight ?? 680;
    const fit = Math.min((vw - 36) / pg.width, (vh - 36) / pg.height, 1.0);
    const z = Number(Math.max(0.38, fit).toFixed(2));
    setZoom(z);
    setPan({
      x: Math.max(16, Math.round((vw - pg.width * z) / 2)),
      y: Math.max(16, Math.round((vh - pg.height * z) / 2)),
    });
  }, []);

  React.useEffect(() => {
    fitToContainer(page);
  }, [page, fitToContainer]);

  const handleFit = () => fitToContainer(page);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    panStart.current = { ...pan };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setPan({
      x: panStart.current.x + (e.clientX - dragStart.current.x),
      y: panStart.current.y + (e.clientY - dragStart.current.y),
    });
  };

  const handleMouseUp = () => setDragging(false);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((prev) => Number(Math.min(2, Math.max(0.35, prev + delta)).toFixed(2)));
    }
  };

  const renderNode = (node: DiagramNode) => {
    const isSelected = selectedNodeId === node.id;
    const canSelect = !node.isContainer && node.kind !== 'title' && node.kind !== 'start' && node.kind !== 'end';
    const selProps = canSelect
      ? {
          onClick: (e: React.MouseEvent) => {
            e.stopPropagation();
            onSelectNode(isSelected ? null : node);
          },
          style: { cursor: 'pointer' as const },
        }
      : {};
    const strokeWidth = isSelected ? 2.6 : 1.5;
    const strokeColor = isSelected ? '#1d4ed8' : node.stroke;

    switch (node.kind) {
      case 'title':
        return (
          <g key={node.id}>
            <text
              x={node.x + node.width / 2}
              y={node.y + 22}
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="17"
              fontWeight="700"
              fill="#0f172a"
            >
              {node.title}
            </text>
            {node.subtitle && (
              <text
                x={node.x + node.width / 2}
                y={node.y + 42}
                textAnchor="middle"
                fontFamily="DM Sans, sans-serif"
                fontSize="11.5"
                fill="#475569"
              >
                {node.subtitle}
              </text>
            )}
          </g>
        );
      case 'boundary':
        return (
          <g key={node.id}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              fill={node.fill}
              stroke={node.stroke}
              strokeWidth={2}
              rx={4}
            />
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={34}
              fill="#f1f5f9"
              stroke={node.stroke}
              strokeWidth={1.5}
              rx={4}
            />
            <text
              x={node.x + node.width / 2}
              y={node.y + 22}
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="13"
              fontWeight="700"
              fill="#0f172a"
            >
              {node.title}
            </text>
          </g>
        );
      case 'frame':
        return (
          <g key={node.id}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              fill={node.fill}
              stroke={node.stroke}
              strokeWidth={1.6}
              rx={4}
            />
            <path
              d={`M ${node.x} ${node.y} h 215 v 20 l -12 8 h -203 z`}
              fill="#e2e8f0"
              stroke={node.stroke}
              strokeWidth={1.4}
            />
            <text
              x={node.x + 12}
              y={node.y + 18}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="11.5"
              fontWeight="700"
              fill="#0f172a"
            >
              {node.title}
            </text>
          </g>
        );
      case 'swimlane':
        return (
          <g key={node.id}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              fill={node.fill}
              stroke={node.stroke}
              strokeWidth={1.2}
            />
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={36}
              fill={node.headerFill ?? '#e2e8f0'}
              stroke={node.stroke}
              strokeWidth={1.2}
            />
            <text
              x={node.x + node.width / 2}
              y={node.y + 22}
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="12"
              fontWeight="700"
              fill="#0f172a"
            >
              {node.title}
            </text>
          </g>
        );
      case 'actor': {
        const cx = node.x + node.width / 2;
        return (
          <g key={node.id} {...selProps}>
            <rect x={node.x - 10} y={node.y - 6} width={node.width + 20} height={node.height + 34} fill="transparent" />
            <circle cx={cx} cy={node.y + 16} r={14} fill={node.fill} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1={cx} y1={node.y + 30} x2={cx} y2={node.y + 64} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1={cx - 20} y1={node.y + 42} x2={cx + 20} y2={node.y + 42} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1={cx} y1={node.y + 64} x2={cx - 16} y2={node.y + 88} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1={cx} y1={node.y + 64} x2={cx + 16} y2={node.y + 88} stroke={strokeColor} strokeWidth={strokeWidth} />
            {node.stereotype && (
              <text
                x={cx}
                y={node.y + 102}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
                fill="#475569"
              >
                «{node.stereotype}»
              </text>
            )}
            <text
              x={cx}
              y={node.y + (node.stereotype ? 115 : 106)}
              textAnchor="middle"
              fontFamily="DM Sans, sans-serif"
              fontSize="11"
              fontWeight="700"
              fill="#0f172a"
            >
              {renderMultiline(node.title, cx, node.y + (node.stereotype ? 119 : 110), 13)}
            </text>
          </g>
        );
      }
      case 'usecase':
        return (
          <g key={node.id} {...selProps}>
            <ellipse
              cx={node.x + node.width / 2}
              cy={node.y + node.height / 2}
              rx={node.width / 2}
              ry={node.height / 2}
              fill={node.fill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            <text
              x={node.x + node.width / 2}
              y={node.y + node.height / 2 + 4}
              textAnchor="middle"
              fontFamily="DM Sans, sans-serif"
              fontSize="11"
              fontWeight="600"
              fill={node.textColor ?? '#0f172a'}
            >
              {renderMultiline(node.title, node.x + node.width / 2, node.y + node.height / 2 + 4, 13.5)}
            </text>
          </g>
        );
      case 'action':
        return (
          <g key={node.id} {...selProps}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              rx={10}
              fill={node.fill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            <text
              x={node.x + node.width / 2}
              y={node.y + (node.subtitle ? node.height / 2 - 4 : node.height / 2 + 4)}
              textAnchor="middle"
              fontFamily="DM Sans, sans-serif"
              fontSize="11"
              fontWeight="700"
              fill={node.textColor ?? '#0f172a'}
            >
              {node.title}
            </text>
            {node.subtitle && (
              <text
                x={node.x + node.width / 2}
                y={node.y + node.height / 2 + 12}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.2"
                fill="#475569"
              >
                {node.subtitle}
              </text>
            )}
          </g>
        );
      case 'decision':
      case 'choice':
      case 'merge': {
        const cx = node.x + node.width / 2;
        const cy = node.y + node.height / 2;
        const pts = `${cx},${node.y} ${node.x + node.width},${cy} ${cx},${node.y + node.height} ${node.x},${cy}`;
        return (
          <g key={node.id} {...selProps}>
            <polygon points={pts} fill={node.fill} stroke={strokeColor} strokeWidth={strokeWidth} />
            {node.title && node.kind !== 'merge' && (
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fontFamily="DM Sans, sans-serif"
                fontSize="9.6"
                fontWeight="700"
                fill="#0f172a"
              >
                {renderMultiline(node.title, cx, cy + 3, 11.5)}
              </text>
            )}
          </g>
        );
      }
      case 'start':
        return (
          <circle
            key={node.id}
            cx={node.x + node.width / 2}
            cy={node.y + node.height / 2}
            r={node.width / 2 - 2}
            fill="#0f172a"
          />
        );
      case 'end':
        return (
          <g key={node.id}>
            <circle
              cx={node.x + node.width / 2}
              cy={node.y + node.height / 2}
              r={node.width / 2 - 2}
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth={2.2}
            />
            <circle
              cx={node.x + node.width / 2}
              cy={node.y + node.height / 2}
              r={node.width / 2 - 7}
              fill="#0f172a"
            />
          </g>
        );
      case 'flowEnd': {
        const cx = node.x + node.width / 2;
        const cy = node.y + node.height / 2;
        const r = node.width / 2 - 2;
        return (
          <g key={node.id} {...selProps}>
            <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke={strokeColor} strokeWidth={2} />
            <line x1={cx - r * 0.58} y1={cy - r * 0.58} x2={cx + r * 0.58} y2={cy + r * 0.58} stroke={strokeColor} strokeWidth={2} />
            <line x1={cx + r * 0.58} y1={cy - r * 0.58} x2={cx - r * 0.58} y2={cy + r * 0.58} stroke={strokeColor} strokeWidth={2} />
          </g>
        );
      }
      case 'state':
        return (
          <g key={node.id} {...selProps}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              rx={10}
              fill={node.fill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            <path
              d={`M ${node.x + 10} ${node.y} h ${node.width - 20} a 10 10 0 0 1 10 10 v 18 h -${node.width} v -18 a 10 10 0 0 1 10 -10 z`}
              fill={node.headerFill ?? '#f1f5f9'}
              stroke={strokeColor}
              strokeWidth={1.2}
            />
            <text
              x={node.x + node.width / 2}
              y={node.y + 18}
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="11.5"
              fontWeight="700"
              fill="#0f172a"
            >
              {node.title}
            </text>
            {(node.lines ?? []).map((line, i) => (
              <text
                key={i}
                x={node.x + 10}
                y={node.y + 44 + i * 15}
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.8"
                fill={line.includes('TIDAK') ? '#b91c1c' : '#334155'}
                fontWeight={line.includes('TIDAK') ? '700' : '400'}
              >
                {line}
              </text>
            ))}
          </g>
        );
      case 'class':
      case 'enum': {
        const headerH = node.stereotype ? 40 : 30;
        const attrs = node.attributes ?? [];
        const methods = node.methods ?? [];
        const attrH = node.kind === 'enum' ? node.height - headerH : Math.max(24, attrs.length * 16 + 12);
        return (
          <g key={node.id} {...selProps}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              fill={node.fill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={headerH}
              fill={node.headerFill ?? '#e2e8f0'}
              stroke={strokeColor}
              strokeWidth={1.2}
            />
            {node.stereotype && (
              <text
                x={node.x + node.width / 2}
                y={node.y + 14}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
                fill="#475569"
              >
                «{node.stereotype}»
              </text>
            )}
            <text
              x={node.x + node.width / 2}
              y={node.y + (node.stereotype ? 30 : 20)}
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="12.5"
              fontWeight="700"
              fill="#0f172a"
            >
              {node.title}
            </text>
            {node.kind === 'class' && (
              <line
                x1={node.x}
                y1={node.y + headerH + attrH}
                x2={node.x + node.width}
                y2={node.y + headerH + attrH}
                stroke={strokeColor}
                strokeWidth={1}
              />
            )}
            {attrs.map((attr, i) => (
              <text
                key={`a-${i}`}
                x={node.x + 10}
                y={node.y + headerH + 16 + i * 16}
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
                fill="#1e293b"
              >
                {attr}
              </text>
            ))}
            {node.kind === 'class' &&
              methods.map((m, i) => (
                <text
                  key={`m-${i}`}
                  x={node.x + 10}
                  y={node.y + headerH + attrH + 16 + i * 16}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  fill="#0f172a"
                >
                  {m}
                </text>
              ))}
          </g>
        );
      }
      case 'table': {
        const headerH = 28;
        const cols = node.columns ?? [];
        const rowH = (node.height - headerH) / Math.max(cols.length, 1);
        return (
          <g key={node.id} {...selProps}>
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              fill={node.fill}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={headerH}
              fill={node.headerFill ?? '#1e293b'}
            />
            <text
              x={node.x + 10}
              y={node.y + 18}
              fontFamily="JetBrains Mono, monospace"
              fontSize="12"
              fontWeight="700"
              fill="#ffffff"
            >
              {node.title}
            </text>
            {node.subtitle && (
              <text
                x={node.x + node.width - 10}
                y={node.y + 18}
                textAnchor="end"
                fontFamily="DM Sans, sans-serif"
                fontSize="9.5"
                fill="#e2e8f0"
              >
                {node.subtitle}
              </text>
            )}
            {cols.map((col, i) => {
              const ry = node.y + headerH + i * rowH;
              const badgeColor =
                col.constraint?.includes('PK') && col.constraint?.includes('FK')
                  ? '#6d28d9'
                  : col.constraint?.includes('PK')
                  ? '#b45309'
                  : col.constraint?.includes('FK')
                  ? '#1d4ed8'
                  : col.constraint?.includes('UQ')
                  ? '#0f766e'
                  : '#64748b';
              return (
                <g key={col.name}>
                  {i > 0 && (
                    <line
                      x1={node.x}
                      y1={ry}
                      x2={node.x + node.width}
                      y2={ry}
                      stroke="#e2e8f0"
                      strokeWidth={1}
                    />
                  )}
                  <text
                    x={node.x + 8}
                    y={ry + rowH * 0.68}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.8"
                    fontWeight="700"
                    fill={badgeColor}
                  >
                    {col.constraint ?? ''}
                  </text>
                  <text
                    x={node.x + 56}
                    y={ry + rowH * 0.68}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="10"
                    fontWeight={col.constraint?.includes('PK') ? '700' : '400'}
                    fill="#0f172a"
                  >
                    {col.name}
                  </text>
                  <text
                    x={node.x + node.width - 8}
                    y={ry + rowH * 0.68}
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9.2"
                    fill="#475569"
                  >
                    {col.type}
                  </text>
                </g>
              );
            })}
          </g>
        );
      }
      case 'note':
      case 'legend':
        return (
          <g key={node.id} {...selProps}>
            <path
              d={`M ${node.x} ${node.y} h ${node.width - 14} l 14 14 v ${node.height - 14} h -${node.width} z`}
              fill={node.fill}
              stroke={strokeColor}
              strokeWidth={1.2}
            />
            <path
              d={`M ${node.x + node.width - 14} ${node.y} v 14 h 14`}
              fill="none"
              stroke={strokeColor}
              strokeWidth={1.2}
            />
            <text
              x={node.x + 12}
              y={node.y + 20}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="11"
              fontWeight="700"
              fill={node.textColor ?? '#0f172a'}
            >
              {node.title}
            </text>
            {(node.lines ?? []).map((line, i) => (
              <text
                key={i}
                x={node.x + 12}
                y={node.y + 38 + i * 16}
                fontFamily="DM Sans, sans-serif"
                fontSize="10.2"
                fill={node.textColor ?? '#334155'}
              >
                {line}
              </text>
            ))}
          </g>
        );
    }
  };

  return (
    <div
      className={`flex flex-col rounded-lg border border-slate-200 bg-white overflow-hidden ${
        expanded ? 'fixed inset-4 z-50 h-auto shadow-2xl' : 'h-[680px] lg:h-[740px]'
      }`}
    >
      {/* Dedicated Canvas Utility Strip (never overlaps diagram titles) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5">
        <span className="text-[11px] text-slate-500">
          Seret kanvas untuk geser · Ctrl + scroll untuk zoom · Klik node untuk detail revisi
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Number(Math.max(0.35, z - 0.1).toFixed(2)))}
            aria-label="Perkecil zoom"
            className="rounded-md p-1.5 text-slate-700 hover:bg-slate-200/70 transition-colors"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-[11px] font-medium text-slate-700 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Number(Math.min(2, z + 0.1).toFixed(2)))}
            aria-label="Perbesar zoom"
            className="rounded-md p-1.5 text-slate-700 hover:bg-slate-200/70 transition-colors"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <div className="mx-1 h-3.5 w-px bg-slate-300" />
          <button
            type="button"
            onClick={handleFit}
            aria-label="Sesuaikan layar"
            title="Sesuaikan ke layar"
            className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200/70 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3 inline mr-1" />
            Fit
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Keluar layar penuh' : 'Perluas kanvas'}
            className="rounded-md p-1.5 text-slate-700 hover:bg-slate-200/70 transition-colors"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Blueprint Viewport */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onClick={() => onSelectNode(null)}
        className={`diagram-grid-bg relative flex-1 w-full overflow-hidden select-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        width={page.width}
        height={page.height}
        viewBox={`0 0 ${page.width} ${page.height}`}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="block bg-white shadow-sm rounded-sm border border-slate-200/70"
      >
        <rect x={0} y={0} width={page.width} height={page.height} fill="#ffffff" />

        {/* Container nodes (frames, swimlanes, boundaries, titles) */}
        {sortedNodes.filter((n) => n.isContainer).map(renderNode)}

        {/* Edges */}
        <g>
          {page.edges.map((edge) => {
            const pts = buildEdgePath(edge, nodeMap);
            if (pts.length < 2) return null;
            const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
            const stroke = edge.stroke ?? '#334155';
            const lblPos = edge.labelPos ?? getLabelPoint(pts);
            const srcPos = getEndPointAlong(pts, true, 18);
            const tgtPos = getEndPointAlong(pts, false, 18);
            const labelText = edge.label ?? '';
            const subText = edge.sublabel ?? '';
            const boxW = Math.max(labelText.length, subText.length) * 5.8 + 12;
            const boxH = subText ? 26 : 15;

            return (
              <g key={edge.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={edge.strokeWidth ?? 1.4}
                  strokeDasharray={edge.dashed ? '6 4' : undefined}
                  strokeLinejoin="round"
                />
                {renderMarkerShape(edge.id, edge.startMarker, pts, true, stroke)}
                {renderMarkerShape(edge.id, edge.endMarker, pts, false, stroke)}

                {labelText && (
                  <g>
                    <rect
                      x={lblPos.x - boxW / 2}
                      y={lblPos.y - boxH / 2}
                      width={boxW}
                      height={boxH}
                      rx={3}
                      fill="#ffffff"
                      fillOpacity={0.94}
                    />
                    <text
                      x={lblPos.x}
                      y={lblPos.y + (subText ? -2 : 3.5)}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="9.3"
                      fontWeight="600"
                      fill={stroke === '#334155' ? '#0f172a' : stroke}
                    >
                      {labelText}
                    </text>
                    {subText && (
                      <text
                        x={lblPos.x}
                        y={lblPos.y + 9.5}
                        textAnchor="middle"
                        fontFamily="DM Sans, sans-serif"
                        fontSize="8.8"
                        fill="#475569"
                      >
                        {subText}
                      </text>
                    )}
                  </g>
                )}

                {edge.sourceLabel && (
                  <g>
                    <rect x={srcPos.x - 14} y={srcPos.y - 14} width={28} height={14} rx={2} fill="#ffffff" fillOpacity={0.92} />
                    <text x={srcPos.x} y={srcPos.y - 4} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill={stroke}>
                      {edge.sourceLabel}
                    </text>
                  </g>
                )}
                {edge.targetLabel && (
                  <g>
                    <rect x={tgtPos.x - 14} y={tgtPos.y - 14} width={28} height={14} rx={2} fill="#ffffff" fillOpacity={0.92} />
                    <text x={tgtPos.x} y={tgtPos.y - 4} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700" fill={stroke}>
                      {edge.targetLabel}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* Solid foreground nodes */}
        {sortedNodes.filter((n) => !n.isContainer).map(renderNode)}
      </svg>
      </div>
    </div>
  );
};
