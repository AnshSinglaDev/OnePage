import React from 'react';
import { X } from 'lucide-react';
import { PrintSettings, StatementData } from '../types';
import { SAMPLE_DATASETS } from '../utils/sampleData';
import { parseStatementText } from '../utils/parser';

interface InspectorProps {
  isOpen: boolean;
  onClose: () => void;
  settings: PrintSettings;
  setSettings: React.Dispatch<React.SetStateAction<PrintSettings>>;
  onLoadData: (data: StatementData) => void;
}

export const Inspector: React.FC<InspectorProps> = ({
  isOpen,
  onClose,
  settings,
  setSettings,
  onLoadData
}) => {
  if (!isOpen) return null;

  const inputClass =
    'w-full bg-neutral-100/80 dark:bg-neutral-800/80 hover:bg-neutral-100 dark:hover:bg-neutral-800 focus:bg-white dark:focus:bg-neutral-900 border border-transparent focus:border-neutral-300 dark:focus:border-neutral-600 rounded-lg px-2.5 py-1.5 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none transition-colors';

  return (
    <aside className="no-print w-72 bg-white/95 dark:bg-[#1e1e20]/95 backdrop-blur-xl border-l border-black/[0.08] dark:border-white/[0.08] p-4 flex flex-col gap-5 overflow-y-auto z-20 shadow-apple-paper select-none transition-colors">
      
      {/* Title */}
      <div className="flex items-center justify-between pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
        <h3 className="font-semibold text-xs tracking-tight text-neutral-900 dark:text-neutral-100">
          Document Inspector
        </h3>
        <button 
          onClick={onClose}
          className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Header Fields */}
      <div className="space-y-3">
        <div>
          <label className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block mb-1">Company / Group Title</label>
          <input 
            type="text"
            value={settings.companyTitle}
            onChange={(e) => setSettings(s => ({ ...s, companyTitle: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div>
          <label className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block mb-1">Statement Subtitle</label>
          <input 
            type="text"
            value={settings.docSubtitle}
            onChange={(e) => setSettings(s => ({ ...s, docSubtitle: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div>
          <label className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block mb-1">As On Date</label>
          <input 
            type="text"
            value={settings.asOnDate}
            onChange={(e) => setSettings(s => ({ ...s, asOnDate: e.target.value }))}
            className={inputClass}
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-xs">
        <label className="flex items-center justify-between cursor-pointer text-neutral-700 dark:text-neutral-300">
          <span>Grand Total at Bottom</span>
          <input 
            type="checkbox"
            checked={settings.showGrandTotal}
            onChange={(e) => setSettings(s => ({ ...s, showGrandTotal: e.target.checked }))}
            className="rounded border-neutral-300 dark:border-neutral-600 text-[#0071e3] focus:ring-0 w-3.5 h-3.5"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer text-neutral-700 dark:text-neutral-300">
          <span>Column Subtotals</span>
          <input 
            type="checkbox"
            checked={settings.showSubtotals}
            onChange={(e) => setSettings(s => ({ ...s, showSubtotals: e.target.checked }))}
            className="rounded border-neutral-300 dark:border-neutral-600 text-[#0071e3] focus:ring-0 w-3.5 h-3.5"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer text-neutral-700 dark:text-neutral-300">
          <span>Row Numbers (#)</span>
          <input 
            type="checkbox"
            checked={settings.showIndex}
            onChange={(e) => setSettings(s => ({ ...s, showIndex: e.target.checked }))}
            className="rounded border-neutral-300 dark:border-neutral-600 text-[#0071e3] focus:ring-0 w-3.5 h-3.5"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer text-neutral-700 dark:text-neutral-300">
          <span>Row Divider Lines</span>
          <input 
            type="checkbox"
            checked={settings.showBorders}
            onChange={(e) => setSettings(s => ({ ...s, showBorders: e.target.checked }))}
            className="rounded border-neutral-300 dark:border-neutral-600 text-[#0071e3] focus:ring-0 w-3.5 h-3.5"
          />
        </label>
      </div>

      {/* Sample Datasets */}
      <div className="mt-auto pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
        <label className="text-[11px] font-medium text-neutral-400 block mb-2">Sample Statements</label>
        <div className="space-y-1.5">
          {SAMPLE_DATASETS.map((ds) => (
            <button
              key={ds.id}
              onClick={() => {
                const parsed = parseStatementText(ds.text);
                onLoadData(parsed);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200/80 dark:hover:bg-neutral-700 text-[11px] text-neutral-700 dark:text-neutral-200 font-medium transition-colors"
            >
              {ds.name}
            </button>
          ))}
        </div>
      </div>

    </aside>
  );
};
