import * as XLSX from 'xlsx';
import { details, labels, tables } from './tables';
import { report } from './reporting';
import type { Schedule } from './types';
import { formatDisplayDate } from './formatters';

type Cells = (string | number | null)[][];
export function workbook(schedule: Schedule, entity: string, reportingDate: string) {
  const wb = XLSX.utils.book_new();
  function put(name: string, values: Cells) {
    const sheet = XLSX.utils.aoa_to_sheet(values);
    const widths: number[] = [];
    values.forEach((row, i) =>
      row.forEach((cell, j) => {
        if (typeof cell === 'number')
          sheet[XLSX.utils.encode_cell({ r: i, c: j })].z = '#,##0.00;[Red](#,##0.00);0.00';
        widths[j] = Math.max(widths[j] || 18, Math.min(80, String(cell ?? '').length + 3));
      }),
    );
    if (name.endsWith('Basis'))
      for (let i = 0; i < values.length; i++) {
        const cell = sheet['A' + (i + 1)];
        if (cell) cell.s = { alignment: { wrapText: true } };
      }
    sheet['!cols'] = widths.map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(wb, sheet, name.slice(0, 31));
  }
  function add(s: Schedule, prefix = '') {
    const summary: Cells = [
      ['Entity', entity || 'Company Limited'],
      ['Calculation', s.title],
      ['Currency', s.currency],
      ['Commencement', formatDisplayDate(s.commencementDate)],
      ['Timing', s.timing],
      ['Periods per year', s.frequency],
      ['Periodic rate', (s.rate * 100).toFixed(6) + '%'],
      [],
      ...Object.entries(s.kpis).map(([key, value]) => [labels[key] ?? key, value]),
      ...details(s),
    ];
    if (s.modData)
      summary.push(
        ['Last change effective', formatDisplayDate(s.modData.date)],
        ['Revised periodic rate', (s.modData.rate * 100).toFixed(6) + '%'],
      );
    for (const note of s.notes) summary.push(['Note', note]);
    put(prefix + 'Summary', summary);
    for (const table of tables(s)) put(prefix + table.title, [table.headers, ...table.rows]);
    if (
      reportingDate &&
      s.classification === 'operating' &&
      reportingDate > s.rouRows[s.rouRows.length - 1].date
    ) {
      put(prefix + 'Extracts', [
        ['Reporting date', formatDisplayDate(reportingDate)],
        ['Note', 'Reporting date is after the lease. Review depreciation separately.'],
      ]);
    } else if (reportingDate && reportingDate >= s.commencementDate) {
      const r = report(s, reportingDate);
      put(prefix + 'Extracts', [
        ['Period from', formatDisplayDate(r.from)],
        ['Period to', formatDisplayDate(r.date)],
        ['Currency', s.currency],
        ...r.sections.flatMap((section) => [[], [section.title], ...section.items]),
      ]);
    }
  }
  add(schedule);
  schedule.separateLeases?.forEach((item, i) => add(item, i === 0 ? 'Extra ' : 'Extra ' + (i + 1) + ' '));
  return wb;
}

export function download(s: Schedule, entity: string, reportingDate: string) {
  const name = 'IFRS16-' + s.classification + '-' + s.commencementDate + '.xlsx';
  XLSX.writeFile(workbook(s, entity, reportingDate), name, { compression: true });
}
