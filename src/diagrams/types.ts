export type DiagramGroupId = 'usecase' | 'activity' | 'statemachine' | 'erd' | 'class';

export type NodeKind =
  | 'frame'
  | 'boundary'
  | 'swimlane'
  | 'actor'
  | 'usecase'
  | 'action'
  | 'decision'
  | 'merge'
  | 'start'
  | 'end'
  | 'flowEnd'
  | 'state'
  | 'choice'
  | 'class'
  | 'enum'
  | 'table'
  | 'note'
  | 'legend'
  | 'title';

export interface TableColumn {
  name: string;
  type: string;
  constraint?: string; // PK, FK, UQ, PK·FK, NN, UQ*
}

export interface DiagramNode {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  stereotype?: string;
  /** Body lines for states (entry/do), notes, legends, etc. */
  lines?: string[];
  /** Attributes for UML class / enum values */
  attributes?: string[];
  /** Methods for UML class */
  methods?: string[];
  /** Columns for ERD table */
  columns?: TableColumn[];
  /** Visual colors */
  fill: string;
  stroke: string;
  headerFill?: string;
  textColor?: string;
  /** Optional layering: higher renders on top */
  z?: number;
  /** Non-interactive background container (excluded from overlap checks) */
  isContainer?: boolean;
  /** Optional annotation IDs for traceability inspection */
  fixes?: string[];
  /** Extra description shown in inspector panel when clicked */
  detail?: string;
}

export type EdgeMarker =
  | 'none'
  | 'arrow'
  | 'openArrow'
  | 'hollowTriangle'
  | 'diamond'
  | 'erOne'
  | 'erMany'
  | 'erZeroToOne'
  | 'erZeroToMany'
  | 'erOneToMany';

export interface Point {
  x: number;
  y: number;
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  /** Optional extra secondary line under label (e.g. guard/action) */
  sublabel?: string;
  sourceLabel?: string;
  targetLabel?: string;
  /** Anchor points relative to node box (0..1) */
  exitX?: number;
  exitY?: number;
  entryX?: number;
  entryY?: number;
  /** Explicit orthogonal or polyline waypoints in canvas coords */
  waypoints?: Point[];
  /** Explicit label override coordinates */
  labelPos?: Point;
  dashed?: boolean;
  stroke?: string;
  strokeWidth?: number;
  startMarker?: EdgeMarker;
  endMarker?: EdgeMarker;
  fixes?: string[];
}

export interface LegendItem {
  label: string;
  color: string;
  stroke: string;
  description?: string;
}

export interface DiagramPage {
  id: string;
  groupId: DiagramGroupId;
  tabName: string;
  title: string;
  subtitle: string;
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend: LegendItem[];
  fixesApplied: string[];
}

export interface DiagramGroup {
  id: DiagramGroupId;
  index: string;
  label: string;
  shortLabel: string;
  fileName: string;
  description: string;
  summaryMetric: string;
  pageIds: string[];
}

export type FindingPriority = 'Tinggi' | 'Sedang' | 'Rendah';

export type FindingStatus = 'Diperbaiki di Diagram' | 'Catatan Proposal';

export interface AuditFinding {
  id: string;
  priority: FindingPriority;
  title: string;
  scope: string;
  status: FindingStatus;
  summary: string;
  resolution: string;
  relatedDiagrams: DiagramGroupId[];
}

export interface BusinessRule {
  topic: string;
  decision: string;
  rule: string;
  ref: string;
}

export interface TraceabilityRow {
  req: string;
  description: string;
  useCases: string;
  activity: string;
  state: string;
  classes: string;
  tables: string;
}
