import React, { useState } from 'react';
import { X } from 'lucide-react';
import { StatementData } from '../types';
import { parseStatementText } from '../utils/parser';
import { SAMPLE_STATEMENT_TEXT } from '../utils/sampleData';

interface PasteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadData: (data: StatementData) => void;
}

export const PasteModal: React.FC<PasteModalProps> = ({
  isOpen,
  onClose,
  onLoadData,
}) => {
  const [pasteInput, setPasteInput] = useState('');

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!pasteInput.trim()) return;
    const parsed = parseStatementText(pasteInput);
    if (parsed.entries.length > 0) {
      onLoadData(parsed);
      onClose();
      setPasteInput('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/25 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 select-none">
      <div className="bg-white dark:bg-[#1e1e20] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl max-w-xl w-full p-5 shadow-apple-modal flex flex-col gap-3">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
          <h2 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">Paste Statement Data</h2>
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Textarea */}
        <textarea
          rows={10}
          value={pasteInput}
          onChange={(e) => setPasteInput(e.target.value)}
          placeholder="Paste rows copied directly from Excel, Tally or Marg here...&#10;Account Name, Balance&#10;Acme General Traders, 18450&#10;Apollo Trading Corp, 312000"
          className="w-full bg-[#f5f5f7] dark:bg-[#141416] border border-black/[0.06] dark:border-white/[0.08] rounded-xl p-3 text-xs font-mono text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-[#0071e3] focus:bg-white dark:focus:bg-[#18181b] resize-none"
          autoFocus
        />

        {/* Footer */}
        <div className="flex justify-between items-center pt-2">
          <button
            onClick={() => setPasteInput(SAMPLE_STATEMENT_TEXT)}
            className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#0071e3] dark:hover:text-[#3b99fc] transition-colors cursor-pointer"
          >
            Load Sample Statement
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!pasteInput.trim()}
              className="px-4 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] disabled:opacity-50 text-white rounded-lg text-xs font-medium shadow-sm transition-all cursor-pointer"
            >
              Format Statement
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
