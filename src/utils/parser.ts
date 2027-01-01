import { StatementData, LedgerEntry } from '../types';

/**
 * Smart Parser:
 * Robustly parses statements from Excel (TSV/CSV), Tally (text/spaces), Marg ERP, etc.
 * Handles space-separated, tab-separated, comma-separated columns, and trailing Dr/Cr suffixes.
 */
export function parseStatementText(
  text: string,
  options?: { fallbackDate?: string }
): StatementData {
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  let title = 'Demo Trading Co.';
  let subtitle = 'Amount Receivable';
  let asOnDate = options?.fallbackDate || new Date().toISOString().split('T')[0];

  const entries: LedgerEntry[] = [];
  let idCounter = 1;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // Skip known header lines like "Account,Balance"
    if (/^account\s*[,;\t\s]+\s*balance/i.test(rawLine)) {
      continue;
    }

    // Skip totals lines
    if (/^totals?[\s,;\t]/i.test(rawLine)) {
      continue;
    }

    // Check if the line is an account + balance row before treating early lines as metadata
    const rowMatch = extractAccountRow(rawLine);

    if (!rowMatch && i < 6) {
      if (/statement/i.test(rawLine) || /ltd|group|agency|corp|pvt|enterprises/i.test(rawLine)) {
        title = rawLine.replace(/[,;]+$/, '').trim();
        continue;
      }
      if (/amount receivable|outstanding|balance sheet|trial balance|debtors/i.test(rawLine)) {
        const inlineDate = rawLine.match(/as on\s*[:\-]?\s*([^,;]+)/i);
        if (inlineDate) {
          asOnDate = inlineDate[1].trim();
          subtitle = rawLine.replace(/\s*as on\s*[:\-]?.*$/i, '').replace(/[,;]+$/, '').trim() || subtitle;
        } else {
          subtitle = rawLine.replace(/[,;]+$/, '').trim();
        }
        continue;
      }
      if (/as on\s*[:\-]?/i.test(rawLine)) {
        const dateMatch = rawLine.match(/as on\s*[:\-]?\s*([^,;]+)/i);
        if (dateMatch) asOnDate = dateMatch[1].trim();
        continue;
      }
      if (/(?:for the period|period)\s*[:\-]?/i.test(rawLine)) {
        const periodMatch = rawLine.match(/(?:for the period|period)\s*[:\-]?\s*([^,;]+)/i);
        if (periodMatch) asOnDate = periodMatch[1].trim();
        continue;
      }
      const rangeMatch = rawLine.match(/(\d{1,2}[-\/][A-Za-z0-9]{2,3}[-\/]\d{2,4}\s+to\s+\d{1,2}[-\/][A-Za-z0-9]{2,3}[-\/]\d{2,4})/i);
      if (rangeMatch) {
        asOnDate = rangeMatch[1].trim();
        continue;
      }
    }

    if (rowMatch) {
      entries.push({
        id: idCounter++,
        account: rowMatch.account,
        balance: rowMatch.balance
      });
    }
  }

  const calculatedTotal = entries.reduce((sum, e) => sum + e.balance, 0);

  return {
    title,
    subtitle,
    asOnDate,
    entries,
    totalAmount: calculatedTotal
  };
}

function extractAccountRow(rawLine: string): { account: string; balance: number } | null {
  const regexMatch = rawLine.match(/^(.*?)(?:\s{2,}|\t|,)\s*([₹$€]?\s*-?[\d,]+(?:\.\d+)?(?:\s*(?:dr|cr))?)$/i);
  if (regexMatch) {
    let account = regexMatch[1].trim().replace(/^["']|["']$/g, '');
    // Strip a leading serial-number column separated by a tab or 2+ spaces (e.g. "1\tParty Name")
    account = account.replace(/^\d+(?:\t|\s{2,})/, '').trim();
    const balance = cleanNumeric(regexMatch[2]);
    if (account.length > 0 && !isNaN(balance)) {
      return { account, balance };
    }
  }

  const parts = splitRow(rawLine);
  if (parts.length >= 2) {
    const balance = cleanNumeric(parts[parts.length - 1]);
    if (!isNaN(balance)) {
      const startIdx = parts.length >= 3 && /^\d+$/.test(parts[0]) ? 1 : 0;
      const account = parts.slice(startIdx, parts.length - 1).join(' ').trim().replace(/^["']|["']$/g, '');
      if (account.length > 0) {
        return { account, balance };
      }
    }
  }

  return null;
}

function splitRow(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t').map(s => s.trim());
  }

  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' || char === "'") {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.filter(r => r.length > 0);
}

function cleanNumeric(val: string): number {
  if (!val) return NaN;
  const clean = val.replace(/\s*(dr|cr)$/i, '').replace(/[₹$€,\s]/g, '').trim();
  const num = parseFloat(clean);
  return isNaN(num) ? NaN : num;
}

export function splitIntoColumns(entries: LedgerEntry[], columns: 2 | 3) {
  const is3Col = columns === 3;
  const n = entries.length;
  const base = Math.floor(n / columns);
  const rem = n % columns;

  const size1 = base + (rem > 0 ? 1 : 0);
  const size2 = base + (rem > 1 ? 1 : 0);

  const col1 = entries.slice(0, size1);
  const col2 = entries.slice(size1, size1 + size2);
  const col3 = is3Col ? entries.slice(size1 + size2) : [];

  return { col1, col2, col3, splitSize: size1, col2Offset: size1, col3Offset: size1 + size2 };
}

export function formatINR(val: number): string {
  if (val === undefined || val === null || isNaN(val)) return '0.00';
  return val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
