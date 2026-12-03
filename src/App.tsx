import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { check, Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { StatementData, PrintSettings } from './types';
import { parseStatementText } from './utils/parser';
import { SAMPLE_STATEMENT_TEXT } from './utils/sampleData';
import { exportToDualColumnExcel } from './utils/exportExcel';
import { Toolbar } from './components/Toolbar';
import { PrintSheet } from './components/PrintSheet';
import { Inspector } from './components/Inspector';
import { PasteModal } from './components/PasteModal';

export default function App() {
  const [data, setData] = useState<StatementData>(() => parseStatementText(SAMPLE_STATEMENT_TEXT));

  const [settings, setSettings] = useState<PrintSettings>(() => ({
    columns: 2,
    fontSize: 'compact',
    showBorders: true,
    showIndex: true,
    showSubtotals: false,
    showGrandTotal: false,
    companyTitle: data.title,
    docSubtitle: data.subtitle,
    asOnDate: data.asOnDate,
    canvasZoom: 100,
    paperFormat: 'a4'
  }));

  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<Update | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('sa-theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyParsedData = useCallback((parsed: StatementData) => {
    setData(parsed);
    setSettings(prev => ({
      ...prev,
      companyTitle: parsed.title,
      docSubtitle: parsed.subtitle,
      asOnDate: parsed.asOnDate
    }));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('sa-theme', theme);
    } catch {
      // Ignore storage errors in restricted WebViews
    }
  }, [theme]);

  // Silent background check for updates on desktop launch
  useEffect(() => {
    const w = window as unknown as { __TAURI_INTERNALS__?: unknown };
    if (!w.__TAURI_INTERNALS__) return;

    check()
      .then((update) => {
        if (update) setAvailableUpdate(update);
      })
      .catch((err) => {
        if (window.location.hostname === 'localhost') {
          console.debug('Updater check skipped:', err);
        }
      });
  }, []);

  const handleInstallUpdate = async () => {
    if (!availableUpdate || isUpdating) return;
    setIsUpdating(true);
    try {
      await availableUpdate.downloadAndInstall();
      await relaunch();
    } catch (err) {
      setIsUpdating(false);
      window.alert(`Update failed: ${err instanceof Error ? err.message : 'Please try again later.'}`);
    }
  };

  // Global Paste listener & Keyboard shortcuts
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const clipboardText = e.clipboardData?.getData('text');
      if (clipboardText && clipboardText.trim().length > 10) {
        const parsed = parseStatementText(clipboardText);
        if (parsed.entries.length > 0) applyParsedData(parsed);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        window.print();
      }
      if (e.key === 'Escape') {
        setIsPasteModalOpen(false);
        setIsInspectorOpen(false);
      }
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [applyParsedData]);

  const processUploadedFile = (file: File) => {
    const isExcel = /\.(xlsx|xls)$/i.test(file.name);
    const reader = new FileReader();

    reader.onload = (event) => {
      let text = '';
      if (isExcel) {
        const buffer = event.target?.result as ArrayBuffer;
        if (buffer) {
          const wb = XLSX.read(buffer, { type: 'array' });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          if (firstSheet) {
            text = XLSX.utils.sheet_to_csv(firstSheet, { FS: '\t', blankrows: false });
          }
        }
      } else {
        text = (event.target?.result as string) || '';
      }

      if (text) {
        const parsed = parseStatementText(text);
        if (parsed.entries.length > 0) applyParsedData(parsed);
      }
    };

    if (isExcel) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div 
      className="flex flex-col h-screen bg-[#f5f5f7] dark:bg-[#161618] text-[#1d1d1f] dark:text-[#f5f5f7] select-none overflow-hidden transition-colors duration-200"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".xlsx,.xls,.csv,.txt,.tsv"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            processUploadedFile(file);
            e.target.value = '';
          }
        }}
      />

      {/* Apple-style Unified Top Toolbar */}
      <Toolbar
        data={data}
        settings={settings}
        setSettings={setSettings}
        theme={theme}
        onToggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
        isInspectorOpen={isInspectorOpen}
        setIsInspectorOpen={setIsInspectorOpen}
        onOpenPasteModal={() => setIsPasteModalOpen(true)}
        onUploadClick={() => fileInputRef.current?.click()}
        onExcelExport={() => exportToDualColumnExcel(data, settings)}
        onPrint={() => window.print()}
        updateVersion={availableUpdate?.version}
        isUpdating={isUpdating}
        onInstallUpdate={handleInstallUpdate}
      />

      {/* Main Workspace: Clean Artboard Canvas + Optional Right Inspector */}
      <div className="flex-1 flex overflow-hidden relative">
        <PrintSheet
          data={data}
          settings={settings}
          setSettings={setSettings}
        />

        <Inspector
          isOpen={isInspectorOpen}
          onClose={() => setIsInspectorOpen(false)}
          settings={settings}
          setSettings={setSettings}
          onLoadData={applyParsedData}
        />
      </div>

      {/* Paste Modal */}
      <PasteModal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        onLoadData={applyParsedData}
      />
    </div>
  );
}
