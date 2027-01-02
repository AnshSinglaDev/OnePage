import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { getVersion } from '@tauri-apps/api/app';
import { check, Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { StatementData, PrintSettings, LinkedFileInfo } from './types';
import { parseStatementText } from './utils/parser';
import { SAMPLE_STATEMENT_TEXT } from './utils/sampleData';
import { exportToDualColumnExcel } from './utils/exportExcel';
import { Toolbar } from './components/Toolbar';
import { PrintSheet } from './components/PrintSheet';
import { Inspector } from './components/Inspector';
import { PasteModal } from './components/PasteModal';

const LINKED_FILE_STORAGE_KEY = 'sa-linked-file';
const LAST_DATA_STORAGE_KEY = 'sa-last-data';
const SETTINGS_STORAGE_KEY = 'sa-print-settings';

interface ReadLinkedFileResult {
  path: string;
  name: string;
  modifiedMs: number;
  bytes: number[];
}

function isTauriEnv(): boolean {
  return Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
}

function formatLocalDate(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseBytesToStatement(name: string, bytes: Uint8Array, modifiedMs?: number): StatementData | null {
  try {
    const isExcel = /\.(xlsx|xls)$/i.test(name);
    let text = '';
    if (isExcel) {
      const wb = XLSX.read(bytes, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      if (firstSheet) {
        text = XLSX.utils.sheet_to_csv(firstSheet, { FS: '\t', blankrows: false });
      }
    } else {
      text = new TextDecoder().decode(bytes);
    }

    if (!text) return null;
    const fallbackDate = modifiedMs ? formatLocalDate(modifiedMs) : undefined;
    const parsed = parseStatementText(text, { fallbackDate });
    return parsed.entries.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [data, setData] = useState<StatementData>(() => {
    try {
      const raw = localStorage.getItem(LAST_DATA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StatementData;
        if (parsed && Array.isArray(parsed.entries) && parsed.entries.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fall back to sample data
    }
    return parseStatementText(SAMPLE_STATEMENT_TEXT);
  });

  const [settings, setSettings] = useState<PrintSettings>(() => {
    const defaults: PrintSettings = {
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
    };
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        return { ...defaults, ...(JSON.parse(raw) as Partial<PrintSettings>) };
      }
    } catch {
      // Use defaults
    }
    return defaults;
  });

  const [linkedFile, setLinkedFile] = useState<LinkedFileInfo | null>(() => {
    try {
      const raw = localStorage.getItem(LINKED_FILE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as LinkedFileInfo;
      return parsed?.path ? parsed : null;
    } catch {
      return null;
    }
  });

  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<Update | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [appVersion, setAppVersion] = useState('1.0.2');
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'checking' | 'available' | 'latest' | 'error'>('idle');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('sa-theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastAutoHeadersRef = useRef({
    title: data.title,
    subtitle: data.subtitle,
    asOnDate: data.asOnDate,
  });
  const isReloadingRef = useRef(false);

  const persistLinkedFile = useCallback((info: LinkedFileInfo | null) => {
    setLinkedFile(info);
    try {
      if (info) {
        localStorage.setItem(LINKED_FILE_STORAGE_KEY, JSON.stringify(info));
      } else {
        localStorage.removeItem(LINKED_FILE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const applyParsedData = useCallback((parsed: StatementData, options?: { preserveCustomHeaders?: boolean; keepLinked?: boolean }) => {
    setData(parsed);
    const prevAuto = lastAutoHeadersRef.current;
    lastAutoHeadersRef.current = {
      title: parsed.title,
      subtitle: parsed.subtitle,
      asOnDate: parsed.asOnDate,
    };

    setSettings(prev => {
      if (options?.preserveCustomHeaders) {
        return {
          ...prev,
          companyTitle: prev.companyTitle === prevAuto.title ? parsed.title : prev.companyTitle,
          docSubtitle: prev.docSubtitle === prevAuto.subtitle ? parsed.subtitle : prev.docSubtitle,
          asOnDate: prev.asOnDate === prevAuto.asOnDate ? parsed.asOnDate : prev.asOnDate,
        };
      }
      return {
        ...prev,
        companyTitle: parsed.title,
        docSubtitle: parsed.subtitle,
        asOnDate: parsed.asOnDate,
      };
    });

    if (!options?.keepLinked) {
      persistLinkedFile(null);
    }
  }, [persistLinkedFile]);

  const loadLinkedFileByPath = useCallback(async (filePath: string, isAutoRefresh = false) => {
    if (!isTauriEnv() || isReloadingRef.current) return;
    isReloadingRef.current = true;

    try {
      let res: ReadLinkedFileResult | null = null;
      let lastErr: unknown = null;

      // Retry briefly in case Excel/Tally is mid-save and temporarily locks the file
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          res = await invoke<ReadLinkedFileResult>('read_linked_file', { path: filePath });
          break;
        } catch (err) {
          lastErr = err;
          await new Promise(r => setTimeout(r, 350));
        }
      }

      if (!res) {
        const msg = typeof lastErr === 'string' ? lastErr : 'File unavailable';
        const isMissing = /unavailable|not found|cannot find/i.test(msg);
        setLinkedFile(prev => {
          const next: LinkedFileInfo = {
            path: filePath,
            name: prev?.name || filePath.split(/[\\/]/).pop() || 'statement',
            lastModifiedMs: prev?.lastModifiedMs || 0,
            lastSyncedAt: prev?.lastSyncedAt || Date.now(),
            status: isMissing ? 'missing' : 'error',
            errorMessage: msg,
          };
          try {
            localStorage.setItem(LINKED_FILE_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore
          }
          return next;
        });
        return;
      }

      const parsed = parseBytesToStatement(res.name, Uint8Array.from(res.bytes), res.modifiedMs);
      if (parsed) {
        applyParsedData(parsed, {
          preserveCustomHeaders: isAutoRefresh,
          keepLinked: true,
        });
        persistLinkedFile({
          path: res.path,
          name: res.name,
          lastModifiedMs: res.modifiedMs,
          lastSyncedAt: Date.now(),
          status: 'linked',
        });
      } else {
        persistLinkedFile({
          path: res.path,
          name: res.name,
          lastModifiedMs: res.modifiedMs,
          lastSyncedAt: Date.now(),
          status: 'error',
          errorMessage: 'No valid account rows found in file',
        });
      }
    } finally {
      isReloadingRef.current = false;
    }
  }, [applyParsedData, persistLinkedFile]);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_DATA_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('sa-theme', theme);
    } catch {
      // Ignore storage errors in restricted WebViews
    }
  }, [theme]);

  // Restore last linked file on launch & check for updates in Tauri desktop mode
  useEffect(() => {
    if (!isTauriEnv()) return;

    if (linkedFile?.path) {
      loadLinkedFileByPath(linkedFile.path, true);
    }

    getVersion()
      .then((v) => setAppVersion(v))
      .catch(() => {});

    check()
      .then((update) => {
        if (update) {
          setAvailableUpdate(update);
          setUpdateStatus('available');
        } else {
          setUpdateStatus('latest');
        }
      })
      .catch((err) => {
        if (window.location.hostname === 'localhost') {
          console.debug('Updater check skipped:', err);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Watch linked file for changes (poll mtime + refresh on window focus)
  useEffect(() => {
    if (!isTauriEnv() || !linkedFile?.path) return;
    const targetPath = linkedFile.path;
    const knownMtime = linkedFile.lastModifiedMs;
    const currentStatus = linkedFile.status;

    const checkFileChanged = async () => {
      if (isReloadingRef.current) return;
      try {
        const mtime = await invoke<number>('get_file_mtime', { path: targetPath });
        if (mtime !== knownMtime || currentStatus !== 'linked') {
          await loadLinkedFileByPath(targetPath, true);
        }
      } catch (err) {
        if (currentStatus === 'linked') {
          const msg = typeof err === 'string' ? err : 'File unavailable';
          setLinkedFile(prev => (prev ? { ...prev, status: 'missing', errorMessage: msg } : prev));
        }
      }
    };

    const intervalId = window.setInterval(checkFileChanged, 1500);
    const onFocus = () => {
      checkFileChanged();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [linkedFile?.path, linkedFile?.lastModifiedMs, linkedFile?.status, loadLinkedFileByPath]);

  // Native Tauri drag-and-drop so dropped files are live-linked by path
  useEffect(() => {
    if (!isTauriEnv()) return;
    let unlisten: (() => void) | undefined;

    getCurrentWebview()
      .onDragDropEvent((event) => {
        if (event.payload.type === 'drop' && event.payload.paths.length > 0) {
          const supported = event.payload.paths.find(p => /\.(xlsx|xls|csv|tsv|txt)$/i.test(p));
          if (supported) {
            loadLinkedFileByPath(supported, false);
          }
        }
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {
        // Fallback to HTML5 drop in non-Tauri environments
      });

    return () => {
      if (unlisten) unlisten();
    };
  }, [loadLinkedFileByPath]);

  const handleCheckForUpdates = async () => {
    if (!isTauriEnv() || updateStatus === 'checking') return;
    setUpdateStatus('checking');
    try {
      const update = await check();
      if (update) {
        setAvailableUpdate(update);
        setUpdateStatus('available');
      } else {
        setAvailableUpdate(null);
        setUpdateStatus('latest');
      }
    } catch {
      setUpdateStatus('error');
    }
  };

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
    const reader = new FileReader();
    reader.onload = (event) => {
      const buffer = event.target?.result as ArrayBuffer;
      if (!buffer) return;
      const parsed = parseBytesToStatement(file.name, new Uint8Array(buffer), file.lastModified);
      if (parsed) applyParsedData(parsed);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleUploadClick = async () => {
    if (isTauriEnv()) {
      try {
        const selectedPath = await invoke<string | null>('pick_statement_file');
        if (selectedPath) {
          await loadLinkedFileByPath(selectedPath, false);
        }
        return;
      } catch {
        // Fallback to standard file input if native dialog fails
      }
    }
    fileInputRef.current?.click();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (isTauriEnv()) return;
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
        onUploadClick={handleUploadClick}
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
          linkedFile={linkedFile}
          onReloadLinked={() => linkedFile?.path && loadLinkedFileByPath(linkedFile.path, true)}
          onUnlinkFile={() => persistLinkedFile(null)}
        />

        <Inspector
          isOpen={isInspectorOpen}
          onClose={() => setIsInspectorOpen(false)}
          settings={settings}
          setSettings={setSettings}
          onLoadData={applyParsedData}
          appVersion={appVersion}
          updateStatus={updateStatus}
          availableUpdateVersion={availableUpdate?.version}
          isUpdating={isUpdating}
          onCheckForUpdates={handleCheckForUpdates}
          onInstallUpdate={handleInstallUpdate}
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
