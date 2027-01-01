import { money } from '../lesseeJournal';
import { workbook } from '../export';
import { disclosureWorkbook } from '../disclosureExport';
import type { Schedule } from '../types';
import type { Disclosure } from '../disclosures';
import { calc, design, height, input, layout, ref, setDate, widths } from './sheet';
import { Review, overview } from './review';
import { finance } from './finance';
import { measurement } from './measurement';
import { supporting } from './calculations';

export function workpaper(s: Schedule, entity: string, date: string, leaseReference = '') {
  const book = workbook(s, entity, date);
  const review = new Review();
  for (const name of book.SheetNames) layout(book.Sheets[name], name.replace(/^Extra (?:\d+ )?/, ''));
  for (const [i, contract] of [s, ...(s.separateLeases ?? [])].entries()) {
    const prefix = i === 0 ? '' : i === 1 ? 'Extra ' : 'Extra ' + i + ' ';
    const summary = book.Sheets[prefix + 'Summary'];
    summary.B1.v = entity?.trim() || 'Unspecified';
    setDate(summary, 'B4', contract.commencementDate);
    summary.B6.z = '0';
    finance(book, prefix, contract, review);
    const metrics = measurement(book, prefix, contract, review);
    supporting(book, prefix, contract, metrics, review);
    review.journal(prefix + 'Journal entries', contract.journalEntries);
    if (contract.sale) review.journal(prefix + 'Buyer journal', contract.sale.buyerJournal);
  }
  review.write(book);
  overview(book, entity?.trim(), s.currency.split(/\s/)[0], leaseReference, date);
  return book;
}

export function disclosurePaper(note: Disclosure, narrative: string) {
  const book = disclosureWorkbook(note, narrative);
  const review = new Review();
  const sheet = book.Sheets['Disclosure note'],
    detail = book.Sheets['Contract detail'];
  const header = note.prior ? 3 : 2;
  // Locate the data header regardless of the comparative or estimates notices.
  let top = header + 1;
  while (top <= height(sheet) && sheet['A' + top]?.v !== 'Book') top++;
  design(sheet).header = design(sheet).freeze = top;
  widths(sheet, [32, 53, 49, 23, 23, 14]);
  widths(detail, [18, 36, 32, 49, 46, 22, 14, 20, 14]);
  widths(book.Sheets['Review notes'], [23, 39, 86]);
  const end = height(detail);
  if (end > 1) {
    // An explicit line ID keeps similar class names and buyer/seller books distinct.
    // Matching user labels directly in SUMIFS would fold case and interpret wildcard characters.
    const lines = new Map<string, number>();
    const idColumn = note.prior ? 'F' : 'E';
    const n = height(sheet);
    sheet[idColumn + top] = { t: 's', v: 'Line ID' };
    sheet['!ref'] = 'A1:' + idColumn + n;
    for (let i = top + 1; i <= n; i++) {
      const key = JSON.stringify(['A', 'B', 'C'].map((c) => sheet[c + i].v));
      lines.set(key, i - top);
      sheet[idColumn + i] = { t: 'n', v: i - top, z: '0' };
    }
    detail.H1 = { t: 's', v: 'Rounded amount' };
    detail.I1 = { t: 's', v: 'Line ID' };
    detail['!ref'] = 'A1:I' + end;
    for (let r = 2; r <= end; r++) {
      const id = lines.get(JSON.stringify(['C', 'D', 'E'].map((c) => detail[c + r].v)));
      if (!id) throw new Error('Missing disclosure line ' + r);
      detail['I' + r] = { t: 'n', v: id, z: '0' };
      input(detail, 'F' + r);
      calc(detail, 'H' + r, 'ROUND(F' + r + ',2)', money(detail['F' + r].v));
    }
    const key = (c: string) => ref('Contract detail', '$' + c + '$2:$' + c + '$' + end);
    const periods = note.prior ? ['D', 'E'] : ['D'];
    for (let i = top + 1; i <= height(sheet); i++) {
      for (const c of periods) {
        const at = c + i;
        const expression = `SUMIFS(${key('H')},${key('A')},${c}$${top},${key('I')},$${idColumn}${i})`;
        calc(sheet, at, expression);
        review.compare(
          'Disclosure note',
          sheet['A' + i].v + ' · ' + sheet['C' + i].v + ' · ' + sheet[c + top].v,
          ref('Disclosure note', at),
          sheet[at].v,
          undefined,
          at,
        );
      }
    }
    review.compare('Contract detail', 'Numeric source amounts', 'COUNT(' + key('F') + ')', end - 1);
  }
  for (const name of ['Lease register', 'Contract detail']) {
    const data = book.Sheets[name];
    if (height(data) > 1) data['!autofilter'] = { ref: data['!ref']! };
  }
  review.compare(
    'Lease register',
    'Contracts across reporting periods',
    'COUNTA(' + ref('Lease register', 'B2:B' + Math.max(2, height(book.Sheets['Lease register']))) + ')',
    note.current.contracts.length + (note.prior?.contracts.length ?? 0),
  );
  review.write(book);
  overview(
    book,
    note.entity,
    note.currency,
    note.prior ? 'With comparative' : 'Current period',
    note.current.date,
    true,
  );
  return book;
}
