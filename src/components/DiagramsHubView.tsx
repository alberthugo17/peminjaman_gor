import React, { useMemo, useState } from 'react';
import { Download, FolderDown } from 'lucide-react';
import {
  ALL_PAGES,
  DIAGRAM_GROUPS,
  PAGE_MAP,
  PROJECT_FILE_NAME,
  getPagesForGroup,
  triggerDownload,
} from '../diagrams';
import { serializePagesToDrawioXml } from '../diagrams/drawioXml';
import { DiagramGroupId, DiagramNode } from '../diagrams/types';
import { DiagramSvgCanvas } from './DiagramSvgCanvas';
import { AuditReportView } from './AuditReportView';

export const DiagramsHubView: React.FC = () => {
  const [groupId, setGroupId] = useState<DiagramGroupId>('usecase');
  const [pageId, setPageId] = useState<string>('page-use-case');
  const [tab, setTab] = useState<'canvas' | 'audit'>('canvas');
  const [selectedNode, setSelectedNode] = useState<DiagramNode | null>(null);

  const activeGroup = DIAGRAM_GROUPS.find((g) => g.id === groupId) ?? DIAGRAM_GROUPS[0];
  const groupPages = useMemo(() => getPagesForGroup(groupId), [groupId]);
  const activePage = PAGE_MAP[pageId] ?? groupPages[0] ?? ALL_PAGES[0];

  const handleSelectGroup = (id: DiagramGroupId) => {
    const g = DIAGRAM_GROUPS.find((x) => x.id === id);
    if (!g) return;
    setGroupId(id);
    setPageId(g.pageIds[0]);
    setSelectedNode(null);
    setTab('canvas');
  };

  return (
    <div className="space-y-5 max-w-[1440px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-normal text-[#333333] tracking-tight">Diagram Proyek (.drawio)</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            5 diagram hasil revisi Laporan Analisis PDM tetap tersedia untuk pratinjau dan unduhan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => triggerDownload(PROJECT_FILE_NAME, serializePagesToDrawioXml(ALL_PAGES))}
          className="inline-flex items-center gap-2 rounded bg-[#f3931b] px-4 py-2 text-xs font-bold text-white hover:bg-[#d97e0d] whitespace-nowrap"
        >
          <FolderDown className="h-4 w-4" />
          Unduh Semua (7 Tab .drawio)
        </button>
      </div>

      {/* Selector pills matching BINUSMAYA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {DIAGRAM_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSelectGroup(g.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'canvas' && groupId === g.id
                  ? 'bg-[#f3931b] text-white font-semibold'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {g.index}. {g.shortLabel}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'audit'
                ? 'bg-[#0090d4] text-white font-semibold'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Matriks F-01–F-28
          </button>
        </div>

        {tab === 'canvas' && (
          <button
            type="button"
            onClick={() =>
              triggerDownload(activeGroup.fileName, serializePagesToDrawioXml(groupPages))
            }
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh {activeGroup.shortLabel} .drawio
          </button>
        )}
      </div>

      {tab === 'canvas' ? (
        <div className="space-y-3">
          {groupPages.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {groupPages.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setPageId(pg.id)}
                  className={`rounded px-3 py-1 text-xs font-semibold ${
                    activePage.id === pg.id
                      ? 'bg-[#0090d4] text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pg.tabName}
                </button>
              ))}
            </div>
          )}
          <DiagramSvgCanvas
            page={activePage}
            selectedNodeId={selectedNode?.id ?? null}
            onSelectNode={setSelectedNode}
          />
        </div>
      ) : (
        <AuditReportView onOpenDiagram={handleSelectGroup} />
      )}
    </div>
  );
};
