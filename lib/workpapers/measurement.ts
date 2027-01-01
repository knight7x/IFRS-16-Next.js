import type { WorkBook } from 'xlsx';
import type { Schedule } from '../types';
import { calc, design, height, input, rate, ref, type Sheet } from './sheet';
import type { Review } from './review';

export function measurement(book: WorkBook, p: string, s: Schedule, review: Review) {
  const get = (tab: string) => book.Sheets[p + tab];
  const cell = (tab: string, addr: string) => ref(p + tab, addr);
  const initial = get('Initial measurement'),
    summary = get('Summary');
  const inputs = get('Inputs');
  const metrics: Record<string, string> = {};
  const source = (addr: string) => cell('Inputs', addr);
  const amount = (row: number) => cell('Initial measurement', 'B' + row);
  const count = s.liabilityRows.length;
  const end = count + 1;
  if (inputs) calc(summary, 'B7', source('C2'), s.rate, rate);
  if (s.work && count) {
    const pv = get('PV workings');
    const last = height(pv);
    const n = s.work.changes[0]?.originalRows.length ?? count;
    calc(initial, 'B2', 'SUM(' + cell('PV workings', 'E2:E' + (n + 1)) + ')');
    calc(initial, 'B6', 'SUM(B2:B5)');
    calc(initial, 'B7', source('F2'));
    for (let row = 8; row <= 11; row++) input(initial, 'B' + row);
    calc(initial, 'B12', 'SUM(B6:B11)');
    if (last === n + 3) {
      // Separate contract components use the same discount factor at maturity.
      initial.C1 = { t: 's', v: 'Cash at expiry' };
      initial['!ref'] = 'A1:C12';
      initial['!cols']!.push({ wch: 23 });
      for (let row = 3; row <= 5; row++) {
        initial['C' + row] = { t: 'n', v: initial['B' + row].v * (1 + s.rate) ** n };
        input(initial, 'C' + row);
        calc(initial, 'B' + row, 'C' + row + '*' + cell('PV workings', 'D' + (last - 1)));
      }
      const cash = get('Payment inputs'),
        addr = 'D' + (n + 1);
      design(cash).input.delete(addr);
      calc(cash, addr, 'SUM(' + cell('Initial measurement', 'C3:C5') + ')');
    }
    metrics.initialLiability = amount(6);
    metrics.initialROU = amount(12);
    metrics.totalInterest = 'SUM(' + cell('Lease liability', 'E2:E' + end) + ')';
    const cash = get('Cash flows');
    const outflow = cell('Cash flows', 'C2:D' + height(cash));
    metrics.totalPayments =
      'SUM(' +
      outflow +
      ')+SUM(' +
      cell('Cash flows', 'I2:I' + height(cash)) +
      ')' +
      (s.incentives ? '-' + amount(11) : '');
  } else if (s.lessor && count) {
    const dealer = !!s.lessor.sale;
    const start = dealer ? 11 : 8;
    const n = s.lessor.original.length;
    // The same residual and purchase amounts feed both gross and net investment.
    const payments = get('Payment inputs');
    const terminal = 'D' + (n + 1);
    design(payments).input.delete(terminal);
    for (let i = start + 4; i <= start + 6; i++) {
      if (initial['B' + i].v) input(initial, 'B' + i);
    }
    calc(
      payments,
      terminal,
      'SUM(' + cell('Initial measurement', 'B' + (start + 4) + ':B' + (start + 6)) + ')',
    );
    if (dealer) {
      calc(initial, 'B4', 'MIN(B2,B3)');
      calc(initial, 'B7', 'SUM(B5:B6)');
      calc(initial, 'B8', 'B4-B7');
      calc(initial, 'B10', 'B8+B9');
      metrics.sellingProfit = amount(8);
    } else {
      calc(initial, 'B5', 'SUM(B2:B4)');
      calc(initial, 'B7', 'B5-B6');
      metrics.residualPV = `SUM(${cell('Initial measurement', 'B' + (start + 4) + ':B' + (start + 5))})/(1+${source('C2')})^${source('E2')}`;
    }
    calc(initial, 'B' + start, source('G2') + '+' + source('F2'));
    calc(initial, 'B' + (start + 1), '-' + source('F2'));
    calc(initial, 'B' + (start + 2), `SUM(B${start}:B${start + 1})`);
    calc(initial, 'B' + (start + 3), `SUM(${cell('PV of receipts', 'B2:B' + (n + 1))})+B${start + 1}`);
    calc(initial, 'B' + (start + 7), `SUM(B${start + 3}:B${start + 6})`);
    calc(initial, 'B' + (start + 8), `B${start + 7}-B${start + 2}`);
    metrics.netInvestment = amount(start + 2);
    metrics.grossInvestment = amount(start + 7);
    metrics.unearnedIncome = amount(start + 8);
    const settlement = get('Settlement');
    if (settlement) {
      calc(settlement, 'B5', 'MAX(0,B2-B4)');
      calc(settlement, 'B7', 'SUM(B5:B6)');
      calc(settlement, 'B8', cell('Net investment', 'F' + end));
      calc(settlement, 'B9', 'B4+B7-B8');
    }
  } else if (s.sale) {
    if (s.classification === 'financing') {
      calc(initial, 'B3', '-' + source('F2'));
      calc(initial, 'B4', 'SUM(B2:B3)');
      calc(initial, 'B6', cell('Payment inputs', 'D' + (s.financingRows!.length + 1)));
      calc(initial, 'B7', source('H2') + '-B4');
      metrics.proceeds = amount(2);
      metrics.financialLiability = amount(4);
      metrics.assetRetained = amount(5);
    } else {
      const k = initial.A4.v === 'PV of market rent' ? 5 : 4;
      const line = (i: number) => 'B' + (k + i);
      const size = s.sale.original.length + 1;
      const loan = s.financingRows ? height(inputs) : 0;
      const formula = (i: number, expression: string) => calc(initial, line(i), expression);
      if (loan) formula(0, `-SUM(${cell('Discounting', 'G2:G' + size)})`);
      formula(2, `B2+SUM(${line(0)}:${line(1)})`);
      formula(4, line(2) + '-' + line(3));
      formula(5, `SUM(${cell('Discounting', 'F2:F' + size)})`);
      formula(6, line(5) + '+' + line(1));
      formula(7, line(3) + '*' + line(6) + '/' + line(2));
      formula(8, line(3) + '-' + line(7));
      formula(9, line(4) + '*' + line(6) + '/' + line(2));
      formula(10, line(4) + '-' + line(9));
      formula(11, source('F2'));
      formula(12, line(5) + '-' + line(11));
      if (loan) formula(13, source('F' + loan));
      formula(14, '-' + line(0) + '-' + line(13));
      metrics.proceeds = amount(2);
      metrics.initialROU = amount(k + 7);
      metrics.initialLiability = amount(k + 12);
      metrics.profitLoss = amount(k + 10);
      const change = get('Lease change');
      if (change) {
        calc(change, 'B6', '-B3+B4-B5');
        calc(change, 'B7', 'B8-SUM(B2:B3)');
        calc(change, 'B10', 'B8-B9');
      }
    }
  } else if (s.lessor) {
    calc(initial, 'B4', 'SUM(B2:B3)');
    calc(initial, 'B7', 'SUM(B5:B6)');
    metrics.netRent = 'SUM(' + cell('Rental income', 'F2:F' + (s.rentalRows!.length + 1)) + ')';
    metrics.firstRental = metrics.periodicIncome = cell('Rental income', 'F2');
    metrics.initialCarrying = amount(7);
    metrics.firstDepreciation = cell(s.lessor.fair ? 'Investment property' : 'Depreciation', 'C2');
  } else if (s.rentalRows) {
    metrics.exemptExpense = 'SUM(' + cell('Rent expense', 'D2:D' + (s.rentalRows.length + 1)) + ')';
    metrics.periodicExpense = cell('Rent expense', 'D2');
  }
  Object.entries(s.kpis).forEach(([key, value], index) => {
    const r = index + 9;
    if (metrics[key]) calc(summary, 'B' + r, metrics[key]);
    review.compare(p + 'Summary', summary['A' + r].v, cell('Summary', 'B' + r), value, undefined, 'B' + r);
  });
  return metrics;
}

export function movements(sheet: Sheet) {
  const lines = new Map<string, number>();
  for (let row = 2; row <= height(sheet); row++) {
    const label = sheet['C' + row].v;
    lines.set(label, row);
    const at = (key: string) => 'D' + lines.get(key);
    const set = (expression: string) => calc(sheet, 'D' + row, expression);
    if (label === 'Remeasured before rent')
      set(`SUM(${at('Remaining liability before change')}:D${row - 1})`);
    if (label === 'Liability after rent') set(`SUM(${at('Remeasured before rent')}:D${row - 1})`);
    if (label === 'Revised asset') set(`SUM(${at('Asset before change')}:D${row - 1})`);
    if (label === 'Revised periodic rate (%)') lines.clear();
  }
}
