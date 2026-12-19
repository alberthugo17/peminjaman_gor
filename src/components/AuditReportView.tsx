import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { auditFindings, businessRules, traceabilityMatrix } from '../diagrams/auditData';
import { DiagramGroupId, FindingPriority, FindingStatus } from '../diagrams/types';

interface AuditReportViewProps {
  onOpenDiagram: (groupId: DiagramGroupId) => void;
}

const DIAGRAM_LABELS: Record<DiagramGroupId, string> = {
  usecase: 'Use Case',
  activity: 'Activity',
  statemachine: 'State Machine',
  erd: 'ERD',
  class: 'Class',
};

export const AuditReportView: React.FC<AuditReportViewProps> = ({ onOpenDiagram }) => {
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'Semua' | FindingPriority>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | FindingStatus>('Semua');

  const filteredFindings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditFindings.filter((f) => {
      if (priorityFilter !== 'Semua' && f.priority !== priorityFilter) return false;
      if (statusFilter !== 'Semua' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.id.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.scope.toLowerCase().includes(q) ||
        f.resolution.toLowerCase().includes(q)
      );
    });
  }, [query, priorityFilter, statusFilter]);

  const fixedCount = auditFindings.filter((f) => f.status === 'Diperbaiki di Diagram').length;
  const proposalCount = auditFindings.length - fixedCount;
  const highFixed = auditFindings.filter(
    (f) => f.priority === 'Tinggi' && f.status === 'Diperbaiki di Diagram'
  ).length;

  return (
    <div className="space-y-8">
      {/* Compact Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Temuan Laporan</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {auditFindings.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">F-01 s.d. F-28 (PDF Analisis)</div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Selesai di Diagram .drawio</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {fixedCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Selaras lintas 5 diagram</div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Prioritas Tinggi Diperbaiki</div>
          <div className="mt-1 font-display text-2xl font-bold text-blue-700 tabular-nums">
            {highFixed} / 8
          </div>
          <div className="mt-1 text-xs text-slate-500">2 catatan proposal (F-01, F-03)</div>
        </div>
        <div className="bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Perlu Update di Teks Proposal</div>
          <div className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {proposalCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Naskah docx, Workplan & lampiran</div>
        </div>
      </div>

      {/* Findings Table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Daftar Perbaikan Laporan Analisis (F-01 – F-28)</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Setiap perubahan diagram dipetakan langsung ke temuan pada Laporan_Analisis_SIM-GOR.pdf.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kode atau temuan..."
                aria-label="Cari temuan laporan"
                className="w-52 rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-0.5 rounded-md bg-slate-100 p-0.5">
              {(['Semua', 'Tinggi', 'Sedang', 'Rendah'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    priorityFilter === p
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Semua' | FindingStatus)}
              aria-label="Filter status temuan"
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="Semua">Semua Status</option>
              <option value="Diperbaiki di Diagram">Diperbaiki di Diagram</option>
              <option value="Catatan Proposal">Catatan Proposal</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-20">ID</th>
                <th className="py-2.5 px-4 w-24">Prioritas</th>
                <th className="py-2.5 px-4">Temuan & Penyelesaian</th>
                <th className="py-2.5 px-4 w-44">Status</th>
                <th className="py-2.5 px-4 w-48">Diagram Terkait</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredFindings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Tidak ada temuan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredFindings.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70 transition-colors align-top">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {f.id}
                    </td>
                    <td
                      className={`py-3 px-4 font-semibold whitespace-nowrap ${
                        f.priority === 'Tinggi'
                          ? 'text-red-700'
                          : f.priority === 'Sedang'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {f.priority}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{f.title}</div>
                      <div className="mt-0.5 text-slate-600 leading-relaxed">{f.resolution}</div>
                    </td>
                    <td
                      className={`py-3 px-4 font-medium whitespace-nowrap ${
                        f.status === 'Diperbaiki di Diagram' ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {f.status}
                    </td>
                    <td className="py-3 px-4">
                      {f.relatedDiagrams.length === 0 ? (
                        <span className="text-slate-400">Hanya proposal</span>
                      ) : (
                        <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                          {f.relatedDiagrams.map((dg) => (
                            <button
                              key={dg}
                              type="button"
                              onClick={() => onOpenDiagram(dg)}
                              className="inline-flex items-center gap-0.5 font-medium text-blue-700 hover:underline whitespace-nowrap"
                            >
                              {DIAGRAM_LABELS[dg]}
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Business Rules & Traceability Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">Keputusan Business Rules (Bagian 6 Laporan)</h3>
            <p className="mt-0.5 text-xs text-slate-500">Aturan standar yang diterapkan seragam di seluruh 5 diagram.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Topik</th>
                  <th className="py-2.5 px-4">Keputusan</th>
                  <th className="py-2.5 px-4">Aturan Teknis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {businessRules.map((br) => (
                  <tr key={br.topic} className="hover:bg-slate-50/60 align-top">
                    <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">{br.topic}</td>
                    <td className="py-2.5 px-4 text-blue-800 font-medium whitespace-nowrap">{br.decision}</td>
                    <td className="py-2.5 px-4 text-slate-600 leading-relaxed">{br.rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">Matriks Keterlacakan FR – UC – Class – ERD (F-28)</h3>
            <p className="mt-0.5 text-xs text-slate-500">Siap disalin langsung ke Lampiran proposal PDM.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-3">FR</th>
                  <th className="py-2.5 px-3">Use Case</th>
                  <th className="py-2.5 px-3">Kelas</th>
                  <th className="py-2.5 px-3">Tabel ERD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {traceabilityMatrix.map((row) => (
                  <tr key={row.req} className="hover:bg-slate-50/60 align-top">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{row.req}</div>
                      <div className="text-[11px] text-slate-500">{row.activity}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">{row.useCases}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-emerald-800">{row.classes}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-blue-800">{row.tables}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
