import React from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Printer,
  ChevronDown,
  RefreshCw,
  X
} from 'lucide-react';
import { PaperFormat, PrintSettings, StatementData, LinkedFileInfo } from '../types';
import { formatINR, splitIntoColumns } from '../utils/parser';

const PAPER_FORMATS: Record<PaperFormat, {
  label: string;
  dims: string;
  width: string;
  height: string;
  heightMm: number;
  cssSize: string;
}> = {
  'a4': { label: 'A4 Portrait', dims: '210 × 297 mm', width: '210mm', height: '297mm', heightMm: 297, cssSize: 'A4 portrait' },
  'a4-landscape': { label: 'A4 Landscape', dims: '297 × 210 mm', width: '297mm', height: '210mm', heightMm: 210, cssSize: 'A4 landscape' },
  'legal': { label: 'Legal Portrait', dims: '216 × 356 mm', width: '215.9mm', height: '355.6mm', heightMm: 355.6, cssSize: 'legal portrait' },
  'letter': { label: 'Letter Portrait', dims: '216 × 279 mm', width: '215.9mm', height: '279.4mm', heightMm: 279.4, cssSize: 'letter portrait' },
  'a5': { label: 'A5 Portrait', dims: '148 × 210 mm', width: '148mm', height: '210mm', heightMm: 210, cssSize: 'A5 portrait' },
};

interface PrintSheetProps {
  data: StatementData;
  settings: PrintSettings;
  setSettings: React.Dispatch<React.SetStateAction<PrintSettings>>;
  linkedFile?: LinkedFileInfo | null;
  onReloadLinked?: () => void;
  onUnlinkFile?: () => void;
}

function formatFileTime(ms: number): string {
  if (!ms) return '';
  return new Date(ms).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const PrintSheet: React.FC<PrintSheetProps> = ({
  data,
  settings,
  setSettings,
  linkedFile,
  onReloadLinked,
  onUnlinkFile
}) => {
  const is3Col = settings.columns === 3;
  const activePaper = PAPER_FORMATS[settings.paperFormat || 'a4'];

  // Density & Font size classes (1:1 WYSIWYG between screen and print)
  const sizeClass = settings.fontSize === 'compact' 
    ? 'text-[10px] leading-[13px]' 
    : 'text-[11px] leading-4';

  const rowPadding = 'py-0.5 px-1.5';

  // Calculate exact rows per column that fit inside the selected paper height
  // @page margin is 6mm top + 6mm bottom = 12mm; 1mm = 3.7795px; minus 24px safety buffer
  const usableHeightPx = (activePaper.heightMm - 12) * 3.7795 - 24;
  const rowHeightPx = settings.fontSize === 'compact' ? 18 : 21;
  const overheadPx =
    62 + // Document header
    22 + // Table thead
    (settings.showSubtotals ? 22 : 0) +
    (settings.showGrandTotal ? 40 : 0);

  const maxRowsPerCol = Math.max(4, Math.floor((usableHeightPx - overheadPx) / rowHeightPx));
  const entriesPerPage = maxRowsPerCol * settings.columns;

  // Paginate entries into separate physical sheets
  const pages: { entries: typeof data.entries; startIndex: number }[] = [];
  if (data.entries.length === 0) {
    pages.push({ entries: [], startIndex: 0 });
  } else {
    for (let i = 0; i < data.entries.length; i += entriesPerPage) {
      pages.push({
        entries: data.entries.slice(i, i + entriesPerPage),
        startIndex: i
      });
    }
  }

  const zoomScale = (settings.canvasZoom || 100) / 100;

  return (
    <main className="flex-1 bg-[#f5f5f7] dark:bg-[#161618] overflow-y-auto p-4 md:p-6 flex flex-col items-center relative transition-colors duration-200 select-text">
      {/* Dynamic @page size and screen paper dimensions */}
      <style>{`
        @page { size: ${activePaper.cssSize}; margin: 6mm; }
        @media screen {
          .print-page-dims { width: ${activePaper.width}; height: ${activePaper.height}; }
        }
      `}</style>
      
      {/* Apple Floating Zoom & Paper Format Pill (+ Linked File Pill) */}
      <div className="no-print mb-4 flex flex-wrap items-center justify-center gap-2 shrink-0 select-none">
        {linkedFile && (
          <div
            className={`px-3 py-1 rounded-full border shadow-apple-sm flex items-center gap-1.5 text-[11px] whitespace-nowrap backdrop-blur-md ${
              linkedFile.status === 'linked'
                ? 'bg-white/90 dark:bg-[#242426]/90 border-black/[0.08] dark:border-white/[0.08] text-neutral-700 dark:text-neutral-200'
                : 'bg-amber-50/95 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
            }`}
            title={
              linkedFile.status === 'linked'
                ? `Live-linked to ${linkedFile.path}\nFile modified: ${formatFileTime(linkedFile.lastModifiedMs)}`
                : `${linkedFile.errorMessage || 'File not found'}: ${linkedFile.path}`
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                linkedFile.status === 'linked' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="font-medium max-w-[180px] truncate">{linkedFile.name}</span>
            <span className="text-neutral-400 dark:text-neutral-500">
              &bull; {linkedFile.status === 'linked' ? formatFileTime(linkedFile.lastModifiedMs) : 'Missing'}
            </span>
            {onReloadLinked && (
              <button
                onClick={onReloadLinked}
                className="p-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-400 cursor-pointer"
                title="Reload linked file now"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            )}
            {onUnlinkFile && (
              <button
                onClick={onUnlinkFile}
                className="p-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                title="Unlink file"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        <div className="bg-white/90 dark:bg-[#242426]/90 backdrop-blur-md border border-black/[0.08] dark:border-white/[0.08] text-neutral-600 dark:text-neutral-300 px-3 py-1 rounded-full shadow-apple-sm flex items-center gap-2.5 text-xs whitespace-nowrap transition-colors">
        <div className="relative flex items-center">
          <select
            value={settings.paperFormat || 'a4'}
            onChange={(e) => setSettings(s => ({ ...s, paperFormat: e.target.value as PaperFormat }))}
            className="appearance-none bg-transparent pr-4 py-0.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white focus:outline-none cursor-pointer"
            title="Select Paper Format"
          >
            {Object.entries(PAPER_FORMATS).map(([key, fmt]) => (
              <option key={key} value={key} className="bg-white dark:bg-[#242426] text-neutral-800 dark:text-neutral-200">
                {fmt.label} &bull; {fmt.dims}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3 h-3 text-neutral-400 pointer-events-none absolute right-0" />
        </div>

        <div className="h-3 w-px bg-neutral-200 dark:bg-white/[0.1]" />

        <span className={`text-[11px] font-medium ${pages.length > 1 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
          {pages.length} {pages.length === 1 ? 'Page' : 'Pages'}
        </span>

        <div className="h-3 w-px bg-neutral-200 dark:bg-white/[0.1]" />

        <div className="flex items-center gap-1">
          <button
            onClick={() => setSettings(s => ({ ...s, canvasZoom: Math.max(60, (s.canvasZoom || 100) - 10) }))}
            className="p-1 hover:bg-neutral-100 dark:hover:bg-white/10 rounded text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="w-9 text-center font-mono text-[11px] text-neutral-700 dark:text-neutral-200">
            {settings.canvasZoom || 100}%
          </span>

          <button
            onClick={() => setSettings(s => ({ ...s, canvasZoom: Math.min(140, (s.canvasZoom || 100) + 10) }))}
            className="p-1 hover:bg-neutral-100 dark:hover:bg-white/10 rounded text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setSettings(s => ({ ...s, canvasZoom: 100 }))}
            className="p-1 hover:bg-neutral-100 dark:hover:bg-white/10 rounded text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
            title="Reset to 100%"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="h-3 w-px bg-neutral-200 dark:bg-white/[0.1]" />

        <button
          onClick={() => window.print()}
          className="flex items-center gap-1 text-[11px] text-[#0071e3] dark:text-[#3b99fc] hover:text-[#0077ed] font-medium ml-0.5 cursor-pointer"
        >
          <Printer className="w-3 h-3" />
          <span>Quick Print</span>
        </button>
        </div>
      </div>

      {/* Printable Paper Sheets */}
      <div 
        style={{ transform: `scale(${zoomScale})`, transformOrigin: 'top center' }}
        className="no-print-transform transition-transform duration-100 ease-out flex flex-col items-center gap-6 print:gap-0 print:block"
      >
        {pages.map((page, pageIdx) => {
          const isLastPage = pageIdx === pages.length - 1;
          const { col1, col2, col3, col2Offset, col3Offset } = splitIntoColumns(page.entries, settings.columns);

          const columnsToRender = [
            { entries: col1, offset: 0, label: 'Col 1 Subtotal' },
            ...(col2.length > 0 ? [{ entries: col2, offset: col2Offset, label: 'Col 2 Subtotal' }] : []),
            ...(is3Col && col3.length > 0 ? [{ entries: col3, offset: col3Offset, label: 'Col 3 Subtotal' }] : []),
          ];

          const renderColumnTable = (
            colEntries: typeof data.entries,
            colOffset: number,
            colLabel: string,
            colSum: number
          ) => (
            <table className="w-full border-collapse table-fixed">
              <thead>
                <tr className="border-y-2 border-neutral-900 bg-neutral-100 font-bold text-[11px] text-neutral-900">
                  {settings.showIndex && <th className="py-0.5 px-1 text-left w-7">#</th>}
                  <th className="py-0.5 px-1 text-left">Account</th>
                  <th className="py-0.5 px-1.5 text-right w-24">Balance (₹)</th>
                </tr>
              </thead>
              <tbody className={settings.showBorders ? 'divide-y divide-neutral-200' : ''}>
                {colEntries.map((entry, idx) => (
                  <tr key={entry.id} className={sizeClass}>
                    {settings.showIndex && (
                      <td className={`${rowPadding} text-neutral-400 font-mono text-[9px]`}>
                        {page.startIndex + colOffset + idx + 1}
                      </td>
                    )}
                    <td className={`${rowPadding} font-medium truncate`}>
                      {entry.account}
                    </td>
                    <td className={`${rowPadding} text-right font-mono font-medium text-neutral-900`}>
                      {formatINR(entry.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              {settings.showSubtotals && colEntries.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-b border-neutral-900 font-bold bg-neutral-100/70 text-[10px]">
                    <td colSpan={settings.showIndex ? 2 : 1} className="py-0.5 px-1.5 text-left text-neutral-800">
                      {colLabel}
                    </td>
                    <td className="py-0.5 px-1.5 text-right font-mono font-bold text-neutral-950">
                      {formatINR(colSum)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          );

          return (
            <div
              key={pageIdx}
              className={`print-page print-page-dims ${!isLastPage ? 'print-page-break' : ''} bg-white text-black shadow-apple-paper rounded-sm p-[6mm] print:p-0 print:border-none print:shadow-none max-w-full border border-neutral-300/80 box-border overflow-hidden font-serif`}
            >
              {/* Header */}
              <div className="border-b-2 border-neutral-900 pb-1 mb-1.5">
                <div className="text-center font-bold text-base tracking-wider uppercase text-neutral-900 mb-0.5">
                  {settings.companyTitle || data.title || 'OnePage Statement'}
                </div>
                <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-neutral-800">
                  <span className="text-[13px] font-extrabold">
                    {settings.docSubtitle || data.subtitle || 'Amount Receivable'}
                    {pages.length > 1 && (
                      <span className="ml-2 text-[10px] font-medium text-neutral-500 normal-case">
                        (Page {pageIdx + 1} of {pages.length})
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-medium text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200 print:border-none print:bg-transparent">
                    As On : <span className="font-semibold text-neutral-900">{settings.asOnDate || data.asOnDate}</span>
                  </span>
                </div>
              </div>

              {/* Grid Layout */}
              <div className={`grid ${is3Col ? 'grid-cols-3 gap-2.5' : 'grid-cols-2 gap-4'}`}>
                {columnsToRender.map((col, colIdx) => {
                  const colSum = col.entries.reduce((s, e) => s + e.balance, 0);
                  return (
                    <div key={colIdx} className={colIdx > 0 ? 'border-l border-neutral-300 pl-2.5' : ''}>
                      {renderColumnTable(col.entries, col.offset, col.label, colSum)}
                    </div>
                  );
                })}
              </div>

              {/* Consolidated Grand Total (only on final page if enabled) */}
              {isLastPage && settings.showGrandTotal && (
                <div className="mt-2 pt-1 border-t-2 border-b-4 border-double border-neutral-950 flex justify-between items-center font-bold text-xs bg-neutral-100 px-3 py-1 print:bg-neutral-100">
                  <div className="flex items-center gap-2">
                    <span className="uppercase tracking-widest font-extrabold text-[12px] text-neutral-900">
                      TOTAL AMOUNT RECEIVABLE
                    </span>
                    <span className="text-[10px] text-neutral-500 font-normal">
                      ({data.entries.length} Accounts Reconciled)
                    </span>
                  </div>
                  <span className="font-mono text-sm font-black tracking-tight text-neutral-950">
                    ₹ {formatINR(data.totalAmount)}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
};
