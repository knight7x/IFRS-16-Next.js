import type { Schedule, AmortizationRow } from './types';
import { formatDisplayDate as date } from './formatters';

export interface Table {
  title: string;
  headers: string[];
  rows: (string | number | null)[][];
}
export const labels: Record<string, string> = {
  initialLiability: 'Initial lease liability',
  initialROU: 'Initial ROU asset',
  totalPayments: 'Total payments',
  totalInterest: 'Total interest',
  exemptExpense: 'Total rent expense',
  periodicExpense: 'Expense per period',
  netInvestment: 'Net investment',
  unearnedIncome: 'Unearned income',
  grossInvestment: 'Gross investment',
  residualPV: 'PV of residual value',
  sellingProfit: 'Selling profit',
  netRent: 'Net rental income',
  periodicIncome: 'Income per period',
  initialCarrying: 'Initial asset value',
  firstDepreciation: 'First depreciation',
  proceeds: 'Proceeds',
  financialLiability: 'Financial liability',
  assetRetained: 'Asset retained',
  profitLoss: 'Disposal gain / (loss)',
};

export function tables(s: Schedule): Table[] {
  const list: Table[] = [];
  const finance = s.classification === 'finance';
  const operating = s.classification === 'operating';
  const amort = (rows: AmortizationRow[], title: string) => {
    const terminal = rows.some((r) => r.terminal);
    list.push({
      title,
      headers: [
        'Period end',
        'Payment date',
        'Opening',
        finance ? 'Rent received' : title === 'Financing' ? 'Repayment' : 'Rent applied',
        finance ? 'Interest income' : 'Interest',
        ...(terminal ? [finance ? 'Residual' : 'End payment'] : []),
        'Net reduction',
        'Closing',
      ],
      rows: rows.map((r) => [
        date(r.date),
        r.payment ? date(r.paymentDate) : '—',
        r.openingBalance,
        r.payment,
        r.interest,
        ...(terminal ? [r.terminal] : []),
        r.principal,
        r.closingBalance,
      ]),
    });
  };
  if (s.liabilityRows.length) amort(s.liabilityRows, finance ? 'Net investment' : 'Lease liability');
  if (s.financingRows) amort(s.financingRows, 'Financing');
  if (s.rentalRows)
    list.push({
      title: operating ? 'Rental income' : 'Rent expense',
      headers: [
        'Period end',
        'Cash date',
        'Opening',
        operating ? 'Income' : 'Expense',
        'Cash',
        'Incentive',
        'Closing',
      ],
      rows: s.rentalRows.map((r) => [
        date(r.date),
        date(r.paymentDate),
        r.opening,
        r.income,
        r.cash,
        r.incentive,
        r.closing,
      ]),
    });
  if (s.rouRows.length)
    list.push({
      title: operating ? 'Depreciation' : 'ROU asset',
      headers: [
        'Period end',
        'Opening',
        'Depreciation',
        ...(operating ? ['Direct costs expensed'] : []),
        'Closing',
      ],
      rows: s.rouRows.map((r) => [
        date(r.date),
        r.opening,
        r.depreciation,
        ...(operating ? [r.idcExpense] : []),
        r.closing,
      ]),
    });
  list.push({
    title: 'Journal entries',
    headers: ['Date', 'Account', 'Debit', 'Credit'],
    rows: s.journalEntries.map((r) => [date(r.date), r.account, r.debit, r.credit]),
  });
  return list;
}

export function details(s: Schedule): [string, number][] {
  const lines: [string, number][] = [];
  if (s.upfront && s.classification !== 'financing') lines.push(['Rent settled at commencement', s.upfront]);
  if (s.prepayment) lines.push(['Below-market prepayment', s.prepayment]);
  if (s.financingRows) {
    lines.push(
      [
        'Additional financing before payments',
        s.financingRows[0].openingBalance + s.financingRows[0].upfront,
      ],
      ['Opening financial liability', s.financialLiability ?? 0],
    );
    if (s.financingRows[0].upfront)
      lines.push(['Financing settled at commencement', s.financingRows[0].upfront]);
  }
  if (s.modData) {
    const m = s.modData;
    lines.push(
      ['Liability before change', m.oldLiability],
      ['Liability after change', m.newLiability],
      ['ROU before change', m.oldROU],
      ['ROU after change', m.newROU],
      ['Penalty paid', m.penalty],
      ['Change gain / (loss)', m.gainLoss],
    );
  }
  return lines;
}
