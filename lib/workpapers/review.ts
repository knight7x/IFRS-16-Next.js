import type { WorkBook } from 'xlsx';
import type { JournalEntry } from '../types';
import { add, band, calc, design, height, integer, link, ref, setDate, type Rows } from './sheet';

type Test = {
  tab: string;
  label: string;
  expression: string;
  expected: number;
  required?: string;
  cell?: string;
};
type Ledger = { name: string; entries: JournalEntry[] };

export class Review {
  tests: Test[] = [];
  ledgers: Ledger[] = [];

  compare(
    tab: string,
    label: string,
    expression: string,
    expected: number,
    required?: string,
    cell?: string,
  ) {
    this.tests.push({ tab, label, expression, expected, required, cell });
  }
  journal(name: string, entries: JournalEntry[]) {
    if (entries.length) this.ledgers.push({ name, entries });
  }
  write(book: WorkBook) {
    if (this.ledgers.length) {
      const lines: Rows = [['Source book', 'Date', 'Entry', 'Debits', 'Credits', 'Difference', 'Result']];
      const ranges: { debit: string; credit: string; first: number; name: string }[] = [];
      for (const { name, entries } of this.ledgers) {
        const start = lines.length + 1;
        const groups = new Map<number, number[]>();
        entries.forEach((e, i) => {
          if (!groups.has(e.group)) groups.set(e.group, []);
          groups.get(e.group)!.push(i);
        });
        for (const [id, indices] of groups) {
          const first = indices[0],
            last = indices[indices.length - 1];
          const total = (side: 'credit' | 'debit') =>
            indices.reduce((n, i) => n + Math.round((entries[i][side] ?? 0) * 100), 0) / 100;
          const dr = total('debit'),
            cr = total('credit');
          lines.push([name, entries[first].date, id, dr, cr, dr - cr, dr === cr ? 'OK' : 'Review']);
          // Some books interleave entries at a reporting cut-off.
          function sum(col: string) {
            return first + indices.length - 1 === last
              ? 'SUM(' + ref(name, col + (first + 2) + ':' + col + (last + 2)) + ')'
              : 'SUM(' + indices.map((i) => ref(name, col + (i + 2))).join(',') + ')';
          }
          ranges.push({ debit: sum('C'), credit: sum('D'), name, first: first + 2 });
        }
        this.compare(
          name,
          'Unbalanced journal entries',
          'COUNTIF(' + ref('Journal checks', 'G' + start + ':G' + lines.length) + ',"Review")',
          0,
        );
        for (const [col, side] of [
          ['C', 'debit'],
          ['D', 'credit'],
        ] as const) {
          const sum = entries.reduce((n, e) => n + Math.round((e[side] ?? 0) * 100), 0) / 100;
          this.compare(
            name,
            'Total ' + side + 's',
            'SUM(' + ref(name, col + '2:' + col + (entries.length + 1)) + ')',
            sum,
          );
        }
      }
      const sheet = add(book, 'Journal checks', lines, [32, 18, 12, 24, 24, 21, 16]);
      design(sheet).status = 'G';
      ranges.forEach(({ debit, credit, first, name }, i) => {
        const row = i + 2;
        link(sheet, 'A' + row, name, 'A' + first);
        setDate(sheet, 'B' + row, lines[row - 1][1] as string);
        sheet['C' + row].z = integer;
        calc(sheet, 'D' + row, debit);
        calc(sheet, 'E' + row, credit);
        calc(sheet, 'F' + row, 'ROUND(D' + row + '-E' + row + ',2)');
        sheet['G' + row].f = 'IFERROR(IF(AND(F' + row + '=0,D' + row + '>0),"OK","Review"),"Review")';
      });
      sheet['!autofilter'] = { ref: sheet['!ref']! };
    }
    const rows: Rows = [['Source sheet', 'Test', 'Workbook', 'Website', 'Difference', 'Result']];
    for (const t of this.tests) rows.push([t.tab, t.label, t.expected, t.expected, 0, 'OK']);
    const sheet = add(book, 'Checks', rows, [32, 47, 24, 24, 23, 15]);
    design(sheet).status = 'F';
    this.tests.forEach(({ expression, tab, required, cell }, i) => {
      const r = i + 2;
      link(sheet, 'A' + r, tab, cell);
      calc(sheet, 'C' + r, expression);
      calc(sheet, 'E' + r, `ROUND(C${r}-D${r},2)`);
      const ok = required ? `AND(E${r}=0,${required})` : `E${r}=0`;
      sheet['F' + r].f = `IFERROR(IF(${ok},"OK","Review"),"Review")`;
    });
    sheet['!autofilter'] = { ref: sheet['!ref']! };
  }
}

export function overview(
  book: WorkBook,
  entity: string,
  currency: string,
  lease: string,
  asOf: string,
  disclosure = false,
) {
  const checks = height(book.Sheets.Checks);
  const rows: Rows = [
    [],
    [null, disclosure ? 'IFRS 16   /   Disclosure workpaper' : 'IFRS 16   /   Lease workpaper'],
    [null, 'Overview', null, 'LeaseAccounting.software'],
    [],
    [null, 'Entity', entity || 'Unspecified', 'Currency', currency],
    [
      null,
      disclosure ? 'Reporting package' : 'Lease reference',
      lease || 'Unspecified',
      'Reporting date',
      asOf || 'Unspecified',
    ],
    [],
    [null, 'Reconciliation'],
    [null, 'Checks to review', 0, 'Tests', checks - 1],
    [
      null,
      'Open Checks to compare workbook formulas with the website figures at export. A difference of half a cent or more needs review.',
    ],
    [],
    [null, 'Working with this file'],
    [
      null,
      disclosure
        ? 'Line IDs connect each book, section and item to Contract detail. Test changes in the blue amount cells without changing the IDs.'
        : 'Blue numbers are inputs for sensitivity testing. Black numbers are calculations or exported amounts. Green numbers link to other tabs.',
    ],
    [
      null,
      disclosure
        ? 'Period totals use each contract amount rounded to cents. The buyer and seller stay in separate books.'
        : 'Rates apply per payment period. Each revision uses its own cash flows. Blue inputs change the linked schedules only.',
    ],
    [
      null,
      disclosure
        ? 'Change the selected leases or dates in Disclosures, then export again. Keep judgements and explanations in Review notes.'
        : 'Journal entries, reporting extracts and accounting judgements are a snapshot. Change the contract in the calculator and export again before posting.',
    ],
    [],
    [null, 'Workbook index'],
  ];
  const summary = book.Sheets.Summary;
  if (summary) {
    rows.splice(
      6,
      0,
      [null, 'Key amounts'],
      ...Array.from({ length: 4 }, (_, i) => [null, summary['A' + (i + 9)].v, summary['B' + (i + 9)].v]),
    );
  }
  const shift = summary ? 5 : 0;
  const index = rows.length;
  const purpose: Record<string, string> = {
    Summary: 'Key amounts, contract terms and assumptions',
    'ROU asset': 'Opening right of use, depreciation and closing balance',
    'PV workings': 'Discounted rent and settlement payments',
    'Initial measurement': 'Components of the opening balances',
    'Lease liability': 'Interest, cash applied and closing balance',
    'Net investment': 'Finance income, recoveries and closing investment',
    'Payment split': 'Lease cash, financing and any termination fee',
    'Cash flows': 'Rent, variable charges, services and other amounts',
    Inputs: 'Payment periods, discount rates and measurement totals',
    'Payment inputs': 'Dated amounts, discount factors and present values',
    'Journal entries': 'Dated entries from the calculator',
    'Buyer journal': 'Buyer entries, separate from the seller',
    'Journal checks': 'Debits and credits for every journal group',
    Checks: 'Compare the figures with the original export',
    Extracts: 'Reporting amounts at the selected cut-off',
    'Disclosure note': 'Totals by period and reporting book',
    'Lease register': 'Contracts included in each reporting period',
    'Contract detail': 'Source amounts for the note',
    'Review notes': 'Assumptions, limitations and preparer notes',
    Basis: 'Accounting policies and measurement assumptions',
  };
  const tabs = [...book.SheetNames];
  for (const tab of tabs) {
    const title = tab.replace(/^Extra (?:\d+ )?/, '');
    rows.push([null, tab, purpose[title] ?? 'Supporting schedule for ' + title.toLowerCase()]);
  }
  const sheet = add(book, 'Overview', rows, [2, 33, 35, 25, 21]);
  book.SheetNames = ['Overview', ...tabs];
  const d = design(sheet);
  d.header = 0;
  d.title = 2;
  d.freeze = 3;
  band(sheet, 2, 1, 4);
  for (const r of [8, 10, 12, 13, 14, 15, 17]) band(sheet, r + shift, 1, 4);
  d.bands = [8, 12, 17].map((row) => row + shift);
  if (summary) {
    band(sheet, 7, 1, 4);
    for (let i = 0; i < 4; i++) {
      calc(sheet, 'C' + (i + 8), ref('Summary', 'B' + (i + 9)));
      link(sheet, 'B' + (i + 8), 'Summary', 'B' + (i + 9));
    }
  }
  sheet['!merges']!.push({ s: { r: 2, c: 3 }, e: { r: 2, c: 4 } });
  for (const [i, tab] of tabs.entries()) {
    const r = index + i + 1;
    sheet['!merges']!.push({ s: { r: r - 1, c: 2 }, e: { r: r - 1, c: 4 } });
    link(sheet, 'B' + r, tab);
  }
  const line = 9 + shift;
  sheet['E' + line].z = integer;
  calc(sheet, 'C' + line, `COUNTIF('Checks'!F2:F${checks},"Review")`, 0, integer);
  link(sheet, 'B' + line, 'Checks');
  if (asOf) setDate(sheet, 'E6', asOf);
  // Repeat the table headings when an export spans multiple printed pages.
  book.Workbook = {
    Names: book.SheetNames.flatMap((name, idx) => {
      const row = design(book.Sheets[name]).header;
      if (!row) return [];
      return [{ Name: '_xlnm.Print_Titles', Ref: ref(name, '$' + row + ':$' + row), Sheet: idx }];
    }),
  };
  book.Props = { Title: rows[1][1] as string, Author: 'LeaseAccounting.software' };
}
