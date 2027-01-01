import React from 'react';
import { 
  Printer, 
  FileSpreadsheet, 
  ClipboardPaste, 
  Upload, 
  SlidersHorizontal,
  Sun,
  Moon,
  ArrowUpCircle
} from 'lucide-react';
import { StatementData, PrintSettings } from '../types';
import { formatINR } from '../utils/parser';

interface ToolbarProps {
  data: StatementData;
  settings: PrintSettings;
  setSettings: React.Dispatch<React.SetStateAction<PrintSettings>>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isInspectorOpen: boolean;
  setIsInspectorOpen: (open: boolean) => void;
  onOpenPasteModal: () => void;
  onUploadClick: () => void;
  onExcelExport: () => void;
  onPrint: () => void;
  updateVersion?: string;
  isUpdating?: boolean;
  onInstallUpdate?: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  data,
  settings,
  setSettings,
  theme,
  onToggleTheme,
  isInspectorOpen,
  setIsInspectorOpen,
  onOpenPasteModal,
  onUploadClick,
  onExcelExport,
  onPrint,
  updateVersion,
  isUpdating,
  onInstallUpdate,
}) => {
  const pillTrack = 'bg-neutral-100/90 dark:bg-neutral-800/90 p-0.5 rounded-lg border border-black/[0.04] dark:border-white/[0.06] flex items-center text-xs shrink-0';
  const pillItem = (active: boolean) =>
    `px-2 xl:px-2.5 py-1 rounded-[6px] font-medium whitespace-nowrap transition-all ${
      active
        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-apple-sm'
        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
    }`;
  const iconBtn = 'bg-neutral-100/80 dark:bg-neutral-800/80 hover:bg-neutral-200/80 dark:hover:bg-neutral-700/80 text-neutral-700 dark:text-neutral-200 rounded-lg border border-black/[0.06] dark:border-white/[0.08] whitespace-nowrap shrink-0 transition-colors cursor-pointer';

  return (
    <header className="no-print h-[52px] bg-white/80 dark:bg-[#1e1e20]/85 backdrop-blur-xl border-b border-black/[0.08] dark:border-white/[0.08] px-3 xl:px-4 flex items-center justify-between gap-2 z-30 select-none transition-colors duration-200">
      
      {/* Left: App Title + Account Count + Visible Grand Total */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
          1P
        </div>
        <div className="flex items-center gap-2 whitespace-nowrap">
          <h1 className="font-semibold text-[13px] tracking-tight text-neutral-900 dark:text-neutral-100">
            OnePage
          </h1>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-normal">
            &bull; {data.entries.length} accounts
          </span>
          {settings.showGrandTotal && (
            <span className="hidden xl:inline-block text-[11px] font-mono font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30">
              Total: ₹ {formatINR(data.totalAmount)}
            </span>
          )}
        </div>
      </div>

      {/* Center: Apple-style Segmented Controls */}
      <div className="flex items-center gap-1.5 xl:gap-2.5 shrink-0">
        
        {/* Columns Segmented Pill */}
        <div className={pillTrack}>
          <button
            onClick={() => setSettings(s => ({ ...s, columns: 2 }))}
            className={pillItem(settings.columns === 2)}
          >
            2 Columns
          </button>
          <button
            onClick={() => setSettings(s => ({ ...s, columns: 3 }))}
            className={pillItem(settings.columns === 3)}
          >
            3 Columns
          </button>
        </div>

        {/* Density Segmented Pill */}
        <div className={pillTrack}>
          <button
            onClick={() => setSettings(s => ({ ...s, fontSize: 'compact' }))}
            className={pillItem(settings.fontSize === 'compact')}
          >
            Dense (1-Page)
          </button>
          <button
            onClick={() => setSettings(s => ({ ...s, fontSize: 'normal' }))}
            className={pillItem(settings.fontSize === 'normal')}
          >
            Normal
          </button>
        </div>

        {/* Totals Toggle (Show / Hide Total) */}
        <div className={pillTrack}>
          <button
            onClick={() => setSettings(s => ({ ...s, showGrandTotal: true, showSubtotals: true }))}
            className={pillItem(settings.showGrandTotal)}
            title="Show Subtotals and Grand Total"
          >
            With Total
          </button>
          <button
            onClick={() => setSettings(s => ({ ...s, showGrandTotal: false, showSubtotals: false }))}
            className={pillItem(!settings.showGrandTotal)}
            title="Hide all Totals completely"
          >
            No Total
          </button>
        </div>

      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
        {updateVersion && onInstallUpdate && (
          <button
            onClick={onInstallUpdate}
            disabled={isUpdating}
            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-lg text-xs font-medium shadow-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title={`Download and install OnePage v${updateVersion}`}
          >
            <ArrowUpCircle className="w-3.5 h-3.5" />
            <span>{isUpdating ? 'Updating...' : `Update v${updateVersion}`}</span>
          </button>
        )}
        
        {/* Paste */}
        <button
          onClick={onOpenPasteModal}
          className={`px-2 xl:px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 ${iconBtn}`}
          title="Paste statement text"
        >
          <ClipboardPaste className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
          <span>Paste</span>
          <kbd className="hidden xl:inline-block text-[10px] font-mono px-1 rounded bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 border border-black/[0.08] dark:border-white/[0.1]">⌘V</kbd>
        </button>

        {/* Upload */}
        <button
          onClick={onUploadClick}
          className={`p-1.5 ${iconBtn}`}
          title="Link / Upload Excel (.xlsx, .xls), CSV, or TSV file"
        >
          <Upload className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
        </button>

        {/* Excel Export */}
        <button
          onClick={onExcelExport}
          className={`px-2 xl:px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 ${iconBtn}`}
          title="Export to Multi-Column Excel"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="hidden xl:inline">Excel</span>
        </button>

        {/* Light / Dark Mode Toggle */}
        <button
          onClick={onToggleTheme}
          className={`p-1.5 ${iconBtn}`}
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? (
            <Moon className="w-3.5 h-3.5 text-neutral-600" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          )}
        </button>

        {/* Inspector Toggle */}
        <button
          onClick={() => setIsInspectorOpen(!isInspectorOpen)}
          className={`p-1.5 rounded-lg border shrink-0 transition-colors cursor-pointer ${
            isInspectorOpen 
              ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white' 
              : iconBtn
          }`}
          title="Toggle Document Inspector"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-neutral-200 dark:bg-white/[0.1] mx-0.5 shrink-0" />

        {/* Primary Action: Apple System Blue Print Button */}
        <button
          onClick={onPrint}
          className="px-3 xl:px-3.5 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] text-white rounded-lg text-xs font-medium shadow-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-98 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / PDF</span>
        </button>

      </div>

    </header>
  );
};
