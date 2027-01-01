import type { WorkBook } from 'xlsx';
import type { AmortizationRow, Schedule } from '../types';
import type { Review } from './review';
import { add, calc, date, excelDate, factor, input, integer, rate, ref, type Rows } from './sheet';

interface Stage {
  title: string;
  label: string;
  rows: AmortizationRow[];
  yield: number;
  first: number;
  index: number;
  level: boolean;
}

export function finance(book: WorkBook, prefix: string, s: Schedule, review: Review) {
  const terms = prefix + 'Inputs',
    payments = prefix + 'Payment inputs';
  const advance = s.timing === 'advance';
  const stages: Stage[] = [];
  const source: Rows = [
    [
      'Measurement',
      'From',
      'Periodic rate',
      'Level rent',
      'Periods',
      'Paid on day one',
      'PV after advance',
      'Future cash',
      'Finance charge',
    ],
  ];
  const flows: Rows = [
    [
      'Measurement',
      'Payment date',
      'Instalment',
      'End amount',
      'Periods',
      'Rate',
      'Factor',
      'Advance excluded',
      'PV instalment',
      'PV terminal',
      'Opening balance',
    ],
  ];
  const map = new Map<string, Map<string, { stage: Stage; row: number }>>();
  function stage(title: string, label: string, rows: AmortizationRow[], yieldRate: number) {
    if (!rows.length) return;
    const first = flows.length + 1;
    const level = rows.every((r) => r.payment + r.upfront === rows[0].payment + rows[0].upfront);
    const index = source.length + 1;
    const st = { title, label, rows, yield: yieldRate, first, index, level };
    stages.push(st);
    const cash = rows.reduce((n, r) => n + r.payment + r.terminal, 0);
    source.push([
      label,
      excelDate(rows[0].start),
      yieldRate,
      level ? rows[0].payment + rows[0].upfront : 'See instalments',
      rows.length,
      rows[0].upfront,
      rows[0].openingBalance,
      cash,
      cash - rows[0].openingBalance,
    ]);
    if (!map.has(title)) map.set(title, new Map());
    rows.forEach((r, i) => {
      const n = i + (advance ? 0 : 1),
        f = 1 / (1 + yieldRate) ** n;
      // The newest measurement supersedes only the period starting on or after its effective date.
      map.get(title)!.set(r.start, { stage: st, row: flows.length + 1 });
      flows.push([
        label,
        excelDate(r.paymentDate),
        r.payment + r.upfront,
        r.terminal,
        n,
        yieldRate,
        f,
        r.upfront,
        r.payment * f,
        r.terminal / (1 + yieldRate) ** (i + 1),
        r.openingBalance,
      ]);
    });
  }
  const primary = s.lessor ? 'Net investment' : 'Lease liability';
  if (s.liabilityRows.length) {
    const changes = s.work?.changes ?? [];
    const original = changes[0]?.originalRows ?? s.sale?.original ?? s.lessor?.original ?? s.liabilityRows;
    stage(primary, primary, original, s.rate);
    for (const [i, c] of changes.entries()) {
      const revised = changes[i + 1]?.originalRows ?? s.liabilityRows;
      stage(
        primary,
        'Revision ' + (i + 1),
        revised.filter((r) => r.start >= c.date),
        c.rate,
      );
    }
    const change = s.lessor?.change ?? s.sale?.change;
    if (change && (!s.lessor || change.kind === 'finance' || change.kind === 'residual'))
      stage(
        primary,
        'Revision 1',
        s.liabilityRows.filter((r) => r.start >= change.date),
        s.sale?.change?.rate ?? s.rate,
      );
  }
  if (s.financingRows) stage('Financing', 'Financing', s.financingRows, s.sale?.loanRate ?? s.rate);
  if (s.sale?.buyerInvestment)
    stage('Buyer investment', 'Buyer investment', s.sale.buyerInvestment, s.sale.buyerRate!);
  if (!stages.length) return;
  const inputs = add(book, terms, source, [26, 18, 18, 24, 12, 21, 23, 22, 22]);
  const cash = add(book, payments, flows, [26, 18, 21, 21, 12, 18, 17, 21, 21, 21, 23]);
  for (const { first, index: j, rows, level, label, title } of stages) {
    const end = first + rows.length - 1;
    const pay = (range: string) => ref(payments, range);
    inputs['B' + j].z = date;
    input(inputs, 'C' + j, rate);
    if (level) input(inputs, 'D' + j);
    inputs['E' + j].z = integer;
    calc(inputs, 'F' + j, pay('H' + first));
    // Each measurement opens at the same backward-discounted balance as its
    // subsequent periods. The PV sheets provide an independent forward check.
    calc(inputs, 'G' + j, pay('K' + first));
    calc(inputs, 'H' + j, 'SUM(' + pay('C' + first + ':D' + end) + ')-F' + j);
    calc(inputs, 'I' + j, 'H' + j + '-G' + j);
    const amounts = pay('C' + first + ':D' + end);
    const valid = `AND(ISNUMBER(${ref(terms, 'C' + j)}),${ref(terms, 'C' + j)}>=0,COUNT(${amounts})=${2 * rows.length}${level ? ',ISNUMBER(' + ref(terms, 'D' + j) + ')' : ''})`;
    review.compare(
      terms,
      label + ' · unpaid present value',
      ref(terms, 'G' + j),
      rows[0].openingBalance,
      valid,
      'G' + j,
    );
    review.compare(
      terms,
      label + ' · total incl. advances',
      ref(terms, 'H' + j) + '+' + ref(terms, 'F' + j),
      Number(source[j - 1][7]) + rows[0].upfront,
      undefined,
      'H' + j,
    );
    for (let i = 0; i < rows.length; i++) {
      const n = first + i;
      cash['B' + n].z = date;
      if (level) calc(cash, 'C' + n, ref(terms, '$D$' + j));
      else input(cash, 'C' + n);
      // A new terminal obligation can require a different set of schedule columns.
      if (n === end && rows[i].terminal) input(cash, 'D' + n);
      cash['E' + n].z = integer;
      calc(cash, 'F' + n, ref(terms, '$C$' + j), undefined, rate);
      calc(cash, 'G' + n, `1/(1+F${n})^E${n}`, undefined, factor);
      // A lessor collecting a revised advance treats it as a regular receipt after remeasurement.
      if (i === 0 && advance && !(s.lessor && j > 2)) calc(cash, 'H' + n, 'C' + n);
      calc(cash, 'I' + n, `(C${n}-H${n})*G${n}`);
      calc(cash, 'J' + n, `D${n}*G${n}` + (advance ? `/(1+F${n})` : ''));
      // Backsolve to avoid amplifying a tiny initial PV rounding error over a long term.
      const next = n < end ? 'K' + (n + 1) + '+' : '';
      const due = 'C' + n + '-H' + n;
      calc(
        cash,
        'K' + n,
        '(' + next + 'D' + n + (advance ? '' : '+' + due) + ')/(1+F' + n + ')' + (advance ? '+' + due : ''),
      );
      if (j !== 2 || title !== primary) continue;
      const t = i + 2;
      if (s.work) {
        const pv = book.Sheets[prefix + 'PV workings'];
        calc(pv, 'B' + t, pay('E' + n), i + (advance ? 0 : 1), integer);
        calc(pv, 'C' + t, pay('C' + n));
        calc(pv, 'D' + t, pay('G' + n), Number(flows[n - 1][6]), factor);
        calc(pv, 'E' + t, pay('I' + n));
        if (i === rows.length - 1) {
          const terminal = !!rows[i].terminal,
            total = t + (terminal ? 2 : 1);
          if (terminal) {
            const x = t + 1;
            pv['B' + x] = { t: 'n', v: rows.length, z: integer };
            calc(pv, 'C' + x, pay('D' + n));
            calc(
              pv,
              'D' + x,
              `1/(1+${ref(terms, '$C$2')})^B${x}`,
              (1 + rows[i].periodicRate!) ** -rows.length,
              factor,
            );
            calc(pv, 'E' + x, `C${x}*D${x}`);
          }
          calc(pv, 'E' + total, 'SUM(E2:E' + (total - 1) + ')');
        }
      } else if (s.lessor) {
        const pv = book.Sheets[prefix + 'PV of receipts'];
        calc(pv, 'B' + t, pay('C' + n));
        calc(pv, 'C' + t, pay('G' + n), Number(flows[n - 1][6]), factor);
        calc(pv, 'D' + t, `B${t}*C${t}`);
        calc(pv, 'E' + t, pay('J' + n));
        calc(pv, 'F' + t, pay('I' + n) + '+E' + t);
      }
    }
  }
  if (s.sale && s.classification !== 'financing') {
    const pv = book.Sheets[prefix + 'Discounting'];
    const loan = stages.find((st) => st.title === 'Financing');
    s.sale.original.forEach((_, i) => {
      const r = i + 2,
        n = stages[0].first + i;
      if (loan) {
        const x = loan.first + i;
        calc(pv, 'D' + r, ref(payments, 'C' + x));
        calc(pv, 'G' + r, 'D' + r + '*' + ref(payments, 'G' + x));
      }
      calc(pv, 'E' + r, ref(payments, 'C' + n));
      calc(pv, 'F' + r, 'E' + r + '*' + ref(payments, 'G' + n));
    });
  }
  function roll(title: string, rows: AmortizationRow[]) {
    if (!rows.length) return;
    const name = prefix + title,
      sheet = book.Sheets[name];
    const terminal = s.sale || s.lessor || rows.some((r) => r.terminal);
    const rent = s.sale ? 'E' : 'D',
      interest = s.sale ? 'F' : 'E',
      end = s.sale ? 'G' : 'F',
      close = s.sale ? 'H' : s.lessor ? 'G' : terminal ? 'H' : 'G';
    rows.forEach((r, i) => {
      const x = i + 2;
      const { stage: st, row: n } = map.get(title)!.get(r.start)!;
      const pay = (c: string) => ref(payments, c + n);
      calc(sheet, 'C' + x, n === st.first ? ref(terms, 'G' + st.index) : pay('K'));
      if (s.sale) calc(sheet, 'D' + x, pay('H'));
      calc(sheet, rent + x, pay('C') + '-' + pay('H'));
      calc(sheet, interest + x, '(C' + x + (advance ? '-' + rent + x : '') + ')*' + pay('F'));
      if (terminal) calc(sheet, end + x, pay('D'));
      const reduction = rent + x + (terminal ? '+' + end + x : '') + '-' + interest + x;
      if (s.work) {
        const principal = (terminal ? 'G' : 'F') + x;
        calc(sheet, principal, reduction);
        calc(sheet, close + x, 'C' + x + '-' + principal);
        if (s.work.changes.length) calc(sheet, (terminal ? 'I' : 'H') + x, pay('F'), st.yield, rate);
      } else {
        calc(sheet, close + x, `C${x}-(${reduction})`);
        if (s.lessor && sheet['I' + x]) calc(sheet, 'I' + x, `G${x}-H${x}`);
      }
    });
    review.compare(
      name,
      'Interest over displayed periods',
      'SUM(' + ref(name, interest + '2:' + interest + (rows.length + 1)) + ')',
      rows.reduce((n, r) => n + r.interest, 0),
    );
    review.compare(
      name,
      'Final displayed balance',
      ref(name, close + (rows.length + 1)),
      rows.at(-1)!.closingBalance,
    );
  }
  roll(primary, s.liabilityRows);
  if (s.financingRows) roll('Financing', s.financingRows);
  if (s.sale?.buyerInvestment) roll('Buyer investment', s.sale.buyerInvestment);
}
