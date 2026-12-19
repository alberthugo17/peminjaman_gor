import { DiagramGroup, DiagramPage } from './types';
import { useCasePage } from './useCaseDiagram';
import { activityMod1Page, activityMod2Page, activityMod3Page } from './activityDiagrams';
import { stateMachinePage } from './stateMachineDiagram';
import { erdPage } from './erdDiagram';
import { classPage } from './classDiagram';

export const ALL_PAGES: DiagramPage[] = [
  useCasePage,
  activityMod1Page,
  activityMod2Page,
  activityMod3Page,
  stateMachinePage,
  erdPage,
  classPage,
];

export const PAGE_MAP: Record<string, DiagramPage> = Object.fromEntries(
  ALL_PAGES.map((p) => [p.id, p])
);

export const DIAGRAM_GROUPS: DiagramGroup[] = [
  {
    id: 'usecase',
    index: '01',
    label: 'Use Case Diagram',
    shortLabel: 'Use Case',
    fileName: '01-Use-Case-SIM-GOR.drawio',
    description: '19 use case, 5 aktor (termasuk SSO BINUSIAN & Facility Manager), legenda modul.',
    summaryMetric: '19 UC · 5 Aktor',
    pageIds: ['page-use-case'],
  },
  {
    id: 'activity',
    index: '02',
    label: 'Activity Diagram',
    shortLabel: 'Activity',
    fileName: '02-Activity-Diagram-SIM-GOR.drawio',
    description: 'Dipecah menjadi 3 tab modul (Reservasi & QR, Inventaris Alat, Kerusakan & Laporan).',
    summaryMetric: '3 Tab Modul',
    pageIds: ['page-activity-1', 'page-activity-2', 'page-activity-3'],
  },
  {
    id: 'statemachine',
    index: '03',
    label: 'State Machine Diagram',
    shortLabel: 'State Machine',
    fileName: '03-State-Machine-SIM-GOR.drawio',
    description: 'Siklus hidup Booking (7 status) serta pendamping EquipmentLoan & DamageReport.',
    summaryMetric: '3 Mesin State',
    pageIds: ['page-state-machine'],
  },
  {
    id: 'erd',
    index: '04',
    label: 'ERD (binus_sports_erd)',
    shortLabel: 'ERD',
    fileName: '04-ERD-binus_sports_erd.drawio',
    description: '11 tabel ternormalisasi 3NF, notasi Crow’s Foot, unique constraint anti-bentrok.',
    summaryMetric: '11 Tabel 3NF',
    pageIds: ['page-erd'],
  },
  {
    id: 'class',
    index: '05',
    label: 'Class Diagram',
    shortLabel: 'Class',
    fileName: '05-Class-Diagram-SIM-GOR.drawio',
    description: '13 kelas domain & 7 enum, visibilitas UML seragam, tanpa duplikasi FK.',
    summaryMetric: '13 Kelas · 7 Enum',
    pageIds: ['page-class'],
  },
];

export const PROJECT_FILE_NAME = 'SIM-GOR-BINUS-Malang-Project.drawio';

export function getPagesForGroup(groupId: string): DiagramPage[] {
  const group = DIAGRAM_GROUPS.find((g) => g.id === groupId);
  if (!group) return [];
  return group.pageIds.map((id) => PAGE_MAP[id]).filter(Boolean);
}

export function triggerDownload(fileName: string, content: string, mimeType = 'application/xml;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
