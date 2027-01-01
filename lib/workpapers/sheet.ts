import * as XLSX from 'xlsx';

export type Sheet = XLSX.WorkSheet;
export type Rows = (string | number | null)[][];
export const money = '#,##0.00;[Red](#,##0.00);0.00';
export const rate = '0.000000%';
export const factor = '0.00000000';
export const integer = '#,##0';
export const date = 'dd-mmm-yyyy';
export const col = XLSX.utils.encode_col;
export const ref = (name: string, cell: string) => "'" + name.replaceAll("'", "''") + "'!" + cell;
export const height = (sheet: Sheet) => XLSX.utils.decode_range(sheet['!ref']!).e.r + 1;

export type Design = {
  header: number;
  bands: number[];
  input: Set<string>;
  status?: string;
  title?: number;
  freeze: number;
};

export function design(sheet: Sheet): Design {
  return (sheet['!paper'] ??= { header: 1, bands: [], input: new Set<string>(), freeze: 1 });
}
export function widths(sheet: Sheet, sizes: number[]) {
  sheet['!cols'] = sizes.map((wch) => ({ wch }));
}
export function add(book: XLSX.WorkBook, name: string, rows: Rows, sizes: number[]) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  widths(sheet, sizes);
  XLSX.utils.book_append_sheet(book, sheet, name);
  for (const addr of Object.keys(sheet)) {
    if (sheet[addr].t === 'n') sheet[addr].z = money;
  }
  return sheet;
}

// Preserve each engine result as the cached value for readers that never recalculate.
// All expressions come from internal labels, sheet names and cell coordinates.
export function calc(sheet: Sheet, at: string, expression: string, value?: number, format = money) {
  const v = value ?? sheet[at]?.v;
  if (!Number.isFinite(v)) throw new Error('Missing numeric result at ' + at + ' for ' + expression);
  sheet[at] = { t: 'n', v, f: expression, z: format };
}
export function input(sheet: Sheet, at: string, format = money) {
  if (sheet[at]?.t !== 'n') throw new Error('Missing input at ' + at);
  sheet[at].z = format;
  design(sheet).input.add(at);
}
export function excelDate(iso: string) {
  const stamp = Date.parse(iso + 'T00:00:00Z');
  return Number.isNaN(stamp) || stamp < Date.UTC(1900, 2, 1) ? iso : stamp / 86400000 + 25569;
}
export function setDate(sheet: Sheet, at: string, iso: string) {
  const v = excelDate(iso);
  sheet[at] = typeof v === 'number' ? { t: 'n', v, z: date } : { t: 's', v };
}
export function band(sheet: Sheet, row: number, from: number, to: number) {
  design(sheet).bands.push(row);
  if (to > from) (sheet['!merges'] ??= []).push({ s: { r: row - 1, c: from }, e: { r: row - 1, c: to } });
}
export function link(sheet: Sheet, at: string, tab: string, address = 'A1') {
  sheet[at].l = { Target: '#' + ref(tab, address) };
}

export function layout(sheet: Sheet, title: string) {
  const d = design(sheet);
  const summary = title === 'Summary' || title === 'Extracts';
  const end = height(sheet);
  if (summary) {
    widths(sheet, [52, 64]);
    d.header = 0;
    d.freeze = 0;
    for (let i = 1; i <= end; i++) if (sheet['A' + i] && !sheet['B' + i]) band(sheet, i, 0, 1);
  } else if (title === 'Basis') widths(sheet, [112]);
  else if (title === 'Journal entries' || title === 'Buyer journal') widths(sheet, [18, 42, 21, 21, 12, 56]);
  else if (title === 'Initial measurement' || title === 'Settlement' || title === 'Lease change')
    widths(sheet, [58, 24]);
  else if (title === 'Changes' && sheet.B1.v === 'Event') widths(sheet, [19, 35, 45, 23]);
  else {
    const before = sheet['!cols'] ?? [];
    widths(
      sheet,
      before.map((c, i) =>
        Math.min(37, Math.max(20, Number(c?.wch ?? 0), String(sheet[col(i) + '1']?.v ?? '').length + 1)),
      ),
    );
  }
  if (!summary && title !== 'Basis') {
    // Only table columns with dates from the engine, never entity names or narrative text.
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let c = 0; c < (sheet['!cols']?.length ?? 0); c++) {
      if (!/(?:date|period end|due$)/i.test(sheet[col(c) + '1']?.v ?? '')) continue;
      for (let i = 2; i <= end; i++) {
        const addr = col(c) + i;
        const m = /^(\d{2})-([A-Z][a-z]{2})-(\d{4})$/.exec(sheet[addr]?.v);
        if (m)
          setDate(sheet, addr, m[3] + '-' + String(months.indexOf(m[2]) + 1).padStart(2, '0') + '-' + m[1]);
      }
    }
  }
}
