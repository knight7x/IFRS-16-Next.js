import * as XLSX from 'xlsx';
import { comparison, type Disclosure } from './disclosures';

type Rows = (string | number)[][];
export function disclosureWorkbook(note: Disclosure, narrative: string) {
  const book = XLSX.utils.book_new();
  const { entity, currency, current, prior } = note;
  function append(name: string, rows: Rows, widths: number[]) {
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet['!cols'] = widths.map((wch) => ({ wch }));
    for (const addr of Object.keys(sheet)) {
      if (sheet[addr]?.t === 'n') sheet[addr].z = '#,##0.00;[Red](#,##0.00);0.00';
    }
    XLSX.utils.book_append_sheet(book, sheet, name);
  }
  const summary: Rows = [
    ['Lease disclosures', entity, currency],
    ['Reporting period', current.from, current.date],
  ];
  if (prior) summary.push(['Comparative period', prior.from, prior.date]);
  if (current.estimated || prior?.estimated)
    summary.push(['Includes estimates', 'See Review notes before reporting.']);
  summary.push(
    ['Reporting basis', 'Summaries repeat amounts in the detail. Keep buyer books separate.'],
    [],
    ['Book', 'Section', 'Amount', current.date, ...(prior ? [prior.date] : [])],
  );
  for (const g of comparison(note)) {
    for (const [k, v, p] of g.rows) summary.push([g.book, g.title, k, v, ...(prior ? [p] : [])]);
  }
  const register: Rows = [
    ['Period end', 'Reference', 'Calculator', 'Schedule', 'Class', 'Commencement', 'Treatment', 'Currency'],
  ];
  const detail: Rows = [['Period end', 'Reference', 'Book', 'Section', 'Item', 'Amount', 'Currency']];
  const review: Rows = [
    ['Scope', 'Reference', 'Review notes'],
    ...note.review.map((text) => ['Review', '', text]),
  ];
  for (const period of [current, prior]) {
    if (!period) continue;
    for (const c of period.contracts) {
      register.push([period.date, c.reference, c.mode, c.title, c.asset, c.start, c.status, currency]);
      for (const g of c.groups)
        for (const [k, v] of g.items)
          detail.push([period.date, c.reference, g.book, g.title, k, v, currency]);
      for (const issue of c.warnings) review.push([period.date, c.reference, issue]);
    }
  }
  if (narrative.trim()) review.push(['Prepared by user', '', narrative.trim()]);
  append('Disclosure note', summary, [30, 56, 52, 22, 22]);
  append('Lease register', register, [16, 42, 25, 42, 26, 20, 26, 12]);
  append('Contract detail', detail, [16, 42, 28, 54, 52, 24, 12]);
  append('Review notes', review, [24, 40, 112]);
  return book;
}
export function downloadDisclosure(note: Disclosure, narrative: string) {
  XLSX.writeFile(
    disclosureWorkbook(note, narrative),
    'IFRS16-Disclosures-' + note.currency + '-' + note.current.date + '.xlsx',
    { compression: true },
  );
}
