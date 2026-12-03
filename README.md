<div align="center">

<img src="./public/favicon.svg" width="76" height="76" alt="OnePage Logo" />

# OnePage

**Minimal, print-exact ledger & statement formatter for Windows.**  
Turn long Excel, Tally, Marg, or Busy account lists into clean, balanced **single-page** printouts & PDFs.

Built with **Tauri v2 (Rust)** &bull; **React 18** &bull; **TypeScript** &bull; **Tailwind CSS**

<p>
  <a href="https://github.com/AnshSinglaDev/OnePage/releases/latest">
    <img src="https://img.shields.io/github/v/release/AnshSinglaDev/OnePage?style=flat-square&color=0071e3&label=Download" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%20x64-111111?style=flat-square" alt="Windows x64" />
  <img src="https://img.shields.io/badge/License-MIT-emerald?style=flat-square" alt="MIT License" />
</p>

</div>

---

## Why OnePage?

Accounting exports (Sundry Debtors, Amount Receivable, Trial Balances) with **50 to 180+ accounts** typically print as a narrow single column down the left side of the paper — wasting the right half of the sheet and spilling onto 2–3 pages.

**OnePage** automatically balances your ledger rows across **2 or 3 side-by-side columns** inside a **1:1 WYSIWYG paper canvas**, so what you preview on screen is exactly what comes out on paper.

<div align="center">
  <img src="./docs/screenshots/01-dark-2col.png" alt="OnePage Dark Mode — 2-Column A4 Portrait View" width="100%" />
  <br />
  <sub><b>Dark Mode (2-Column A4 Portrait)</b> &mdash; 72 accounts balanced cleanly at 100% natural zoom (<code>No Total</code> mode)</sub>
</div>

---

## 3-Column Landscape & Totals

Switch between **Light** and **Dark** workbench themes without altering your printout — the paper sheet always stays crisp white for accurate print proofing. Use **3 Columns + A4 Landscape** to fit wide party names or dense account lists on a single page, and toggle **`With Total`** whenever you want Column Subtotals and the Grand Total displayed.

<div align="center">
  <img src="./docs/screenshots/02-dark-3col-landscape.png" alt="OnePage Dark Mode — 3-Column A4 Landscape with Totals" width="100%" />
  <br />
  <sub><b>3-Column A4 Landscape</b> &mdash; Column Subtotals, Reconciled Grand Total, and single-page fit</sub>
</div>

---

## Features

| Feature | Details |
| :--- | :--- |
| **Zero-Friction Import** | Press `Ctrl+V` (`⌘V`) anywhere to paste directly from Excel, Tally, or Marg — or upload / drag-and-drop **`.xlsx`**, **`.xls`**, **`.csv`**, **`.tsv`**, and **`.txt`** files. |
| **2-Column & 3-Column Splits** | Automatically distributes rows evenly across 2 or 3 columns with **Dense (1-Page)** or **Normal** row density. |
| **5 Paper Formats (1:1 Print)** | Instant switching between **A4 Portrait**, **A4 Landscape**, **Legal Portrait**, **Letter Portrait**, and **A5 Portrait** with automatic multi-page pagination and repeated table headers. |
| **With Total / No Total Toggle** | Hide all column subtotals and the grand total box in one click for clean field/recovery lists, or show reconciled totals when needed. |
| **Document Inspector** | Slide-out panel to customize Company Title, Statement Subtitle, As-On Date, Row Numbers (`#`), Divider Lines, and built-in sample datasets. |
| **Multi-Column Excel Export** | Exports a formatted `.xlsx` workbook matching your 2-column or 3-column layout with live `=SUM(...)` formulas. |
| **Auto-Updates** | Built-in `tauri-plugin-updater` checks GitHub Releases on launch and installs signed updates in one click. |

---

## Workspace & Import Views

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/03-dark-inspector.png" alt="Document Inspector & Reconciled Totals" />
      <br />
      <sub><b>Document Inspector</b> &mdash; Edit headers, toggles, and sample datasets live</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/04-dark-paste-modal.png" alt="Paste Statement Data Modal" />
      <br />
      <sub><b>Paste Modal</b> &mdash; Instant parsing from Excel, Tally, or CSV</sub>
    </td>
  </tr>
</table>

---

## Single-Page Capacity Reference

Exact single-page account capacity based on **OnePage**'s pagination engine (`No Total` mode, `6mm` print margins):

| Paper Format | 2 Columns (`Dense`) | 3 Columns (`Dense`) | 2 Columns (`Normal`) | 3 Columns (`Normal`) |
| :--- | :---: | :---: | :---: | :---: |
| **A4 Portrait** (`210 × 297 mm`) | 106 accounts | 159 accounts | 92 accounts | 138 accounts |
| **A4 Landscape** (`297 × 210 mm`) | 70 accounts | 105 accounts | 60 accounts | 90 accounts |
| **Legal Portrait** (`216 × 356 mm`) | 132 accounts | 198 accounts | 112 accounts | 168 accounts |
| **Letter Portrait** (`216 × 279 mm`) | 100 accounts | 150 accounts | 84 accounts | 126 accounts |
| **A5 Portrait** (`148 × 210 mm`) | 70 accounts | 105 accounts | 60 accounts | 90 accounts |

> **Note:** Enabling `With Total` reserves ~40px for the grand total box (and ~22px if Column Subtotals are enabled), reducing capacity by ~2–3 rows per column.

---

## Supported Input Formats

OnePage parses messy real-world accounting exports automatically:

- **Excel Workbooks:** `.xlsx` and `.xls` (parsed via SheetJS)
- **Delimited Files:** `.csv`, `.tsv`, `.txt` (drag-and-drop or file picker)
- **Clipboard Paste (`Ctrl+V`):** Tab-separated Excel copies, comma-separated exports, or multi-space Tally/Marg text exports (handles quoted party names, `₹`/`$`/`€` prefixes, commas in Indian numbers, and trailing `Dr`/`Cr` suffixes)

---

## Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + V` / `⌘ + V` | Paste and format statement data from clipboard |
| `Ctrl + P` / `⌘ + P` | Open system Print / Save as PDF dialog |
| `Esc` | Close Paste Modal or Document Inspector |

---

## Local Development & Building

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://www.rust-lang.org/tools/install) (stable, `rustc 1.89+`)

### Run in Development
```bash
npm install

# Run native Windows desktop app (Tauri)
npm run tauri dev

# Run web preview only (http://localhost:1420)
npm run dev
```

### Build Windows Installers (`.exe` & `.msi`)
```powershell
$env:TAURI_SIGNING_PRIVATE_KEY = (Get-Content src-tauri\updater.key -Raw).Trim()
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ""
npm run tauri build
```
Generated installers are placed in `src-tauri/target/release/bundle/`:
- `nsis/OnePage_<version>_x64-setup.exe`
- `msi/OnePage_<version>_x64_en-US.msi`

### Automated GitHub Releases
Pushing a version tag (e.g. `git tag v1.0.1 && git push origin v1.0.1`) triggers [`.github/workflows/release.yml`](./.github/workflows/release.yml), which builds, signs, and publishes `latest.json` and the Windows installer to GitHub Releases for automatic in-app updates.

---

## Download & License

- **Windows Installer:** Grab the latest `OnePage_x.x.x_x64-setup.exe` or `.msi` from the [Releases page](https://github.com/AnshSinglaDev/OnePage/releases/latest).
- **License:** [MIT](./LICENSE) &copy; Ansh Singla
