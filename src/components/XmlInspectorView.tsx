import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { triggerDownload } from '../diagrams';

interface XmlInspectorViewProps {
  title: string;
  fileName: string;
  xml: string;
  pageCount: number;
}

export const XmlInspectorView: React.FC<XmlInspectorViewProps> = ({
  title,
  fileName,
  xml,
  pageCount,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(xml);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = xml;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const sizeKb = (new Blob([xml]).size / 1024).toFixed(1);
  const lineCount = xml.split('\n').length;

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 bg-slate-50/70">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileCode2 className="h-4 w-4 text-blue-700 shrink-0" />
            <span className="truncate">{fileName}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {title} · {pageCount} halaman · {lineCount.toLocaleString('id-ID')} baris · {sizeKb} KB · Format diagrams.net mxfile
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Disalin' : 'Salin XML'}
          </button>
          <button
            type="button"
            onClick={() => triggerDownload(fileName, xml)}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh .drawio
          </button>
        </div>
      </div>

      <pre className="max-h-[620px] overflow-auto bg-slate-950 p-5 font-mono text-[11.5px] leading-relaxed text-slate-200">
        <code>{xml}</code>
      </pre>
    </div>
  );
};
