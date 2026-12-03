import * as XLSX from 'xlsx';
import { StatementData, PrintSettings } from '../types';
import { splitIntoColumns } from './parser';

export function exportToDualColumnExcel(data: StatementData, settings: PrintSettings) {
  const is3Col = settings.columns === 3;
  const { col1, col2, col3 } = splitIntoColumns(data.entries, settings.columns);
  const maxRows = Math.max(col1.length, col2.length, col3.length);

  const sheetRows: any[][] = [];

  // Row 1: Header
  const headerTitle = settings.docSubtitle || data.subtitle || 'Amount Receivable';
  const headerDate = `As On : ${settings.asOnDate || data.asOnDate}`;
  if (is3Col) {
    sheetRows.push([headerTitle, '', '', '', '', '', '', '', '', headerDate]);
  } else {
    sheetRows.push([headerTitle, '', '', '', headerDate]);
  }

  // Row 2: Column Headers
  if (is3Col) {
    sheetRows.push(['#', 'Account', 'Balance', '', '#', 'Account', 'Balance', '', '#', 'Account', 'Balance']);
  } else {
    sheetRows.push(['#', 'Account', 'Balance', '', '#', 'Account', 'Balance']);
  }

  // Data rows
  for (let i = 0; i < maxRows; i++) {
    const row: any[] = [];

    if (i < col1.length) {
      row.push(col1[i].id, col1[i].account, col1[i].balance);
    } else {
      row.push('', '', '');
    }

    row.push(''); // Spacer

    if (i < col2.length) {
      row.push(col2[i].id, col2[i].account, col2[i].balance);
    } else {
      row.push('', '', '');
    }

    if (is3Col) {
      row.push(''); // Spacer
      if (i < col3.length) {
        row.push(col3[i].id, col3[i].account, col3[i].balance);
      } else {
        row.push('', '', '');
      }
    }

    sheetRows.push(row);
  }

  if (maxRows > 0) {
    const dataStartRow = 3;
    const dataEndRow = dataStartRow + maxRows - 1;

    if (settings.showSubtotals) {
      const subtotalRow: any[] = [];
      subtotalRow.push('', 'Col 1 Subtotal', { f: `SUM(C${dataStartRow}:C${dataEndRow})` });
      subtotalRow.push('');
      subtotalRow.push('', 'Col 2 Subtotal', { f: `SUM(G${dataStartRow}:G${dataEndRow})` });
      if (is3Col) {
        subtotalRow.push('');
        subtotalRow.push('', 'Col 3 Subtotal', { f: `SUM(K${dataStartRow}:K${dataEndRow})` });
      }
      sheetRows.push(subtotalRow);
    }

    if (settings.showGrandTotal) {
      const sumTargetRow = settings.showSubtotals ? dataEndRow + 1 : null;
      const grandTotalRow: any[] = ['TOTAL AMOUNT RECEIVABLE', '', '', ''];
      const formula = sumTargetRow
        ? (is3Col ? `C${sumTargetRow}+G${sumTargetRow}+K${sumTargetRow}` : `C${sumTargetRow}+G${sumTargetRow}`)
        : (is3Col
            ? `SUM(C${dataStartRow}:C${dataEndRow})+SUM(G${dataStartRow}:G${dataEndRow})+SUM(K${dataStartRow}:K${dataEndRow})`
            : `SUM(C${dataStartRow}:C${dataEndRow})+SUM(G${dataStartRow}:G${dataEndRow})`);

      if (is3Col) {
        grandTotalRow.push('', '', '', '', '', '', { f: formula });
      } else {
        grandTotalRow.push('', '', { f: formula });
      }
      sheetRows.push(grandTotalRow);
    }
  }

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);

  ws['!cols'] = is3Col
    ? [
        { wch: 4 }, { wch: 28 }, { wch: 13 }, { wch: 2 },
        { wch: 4 }, { wch: 28 }, { wch: 13 }, { wch: 2 },
        { wch: 4 }, { wch: 28 }, { wch: 13 }
      ]
    : [
        { wch: 5 }, { wch: 36 }, { wch: 15 }, { wch: 3 },
        { wch: 5 }, { wch: 36 }, { wch: 15 }
      ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'SinglePageStatement');

  const rawName = settings.companyTitle || data.title || 'OnePage';
  const safeName = rawName.replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '_') || 'OnePage';
  XLSX.writeFile(wb, `${safeName}_OnePage.xlsx`);
}
