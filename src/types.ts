export interface LedgerEntry {
  id: number;
  account: string;
  balance: number;
}

export interface StatementData {
  title: string;
  subtitle: string;
  asOnDate: string;
  entries: LedgerEntry[];
  totalAmount: number;
}

export type PaperFormat = 'a4' | 'a4-landscape' | 'legal' | 'letter' | 'a5';

export interface LinkedFileInfo {
  path: string;
  name: string;
  lastModifiedMs: number;
  lastSyncedAt: number;
  status: 'linked' | 'missing' | 'error';
  errorMessage?: string;
}

export interface PrintSettings {
  columns: 2 | 3;
  fontSize: 'compact' | 'normal';
  showBorders: boolean;
  showIndex: boolean;
  showSubtotals: boolean;
  showGrandTotal: boolean;
  companyTitle: string;
  docSubtitle: string;
  asOnDate: string;
  canvasZoom: number;
  paperFormat: PaperFormat;
}
