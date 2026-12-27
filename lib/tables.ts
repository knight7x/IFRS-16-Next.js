import { saleDetails, saleTables } from './saleTables';
import { lessorDetails, lessorTables } from './lessorTables';
import type { Schedule, AmortizationRow } from './types';
import { formatDisplayDate as date } from './formatters';

export interface Table {
  title: string;
  headers: string[];
  rows: (string | number | null)[][];
}
export const labels: Record<string, string> = {
  firstRental: 'First period income',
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
  if (s.sale) return saleTables(s);
  if (s.lessor) return lessorTables(s);
  const list: Table[] = [];
  const w = s.work;
  const events = !!w?.changes.length;
  const valued = s.rouRows.some((r) => r.adjustment);
  const purchased = s.rouRows.some((r) => r.postPurchase);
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
        ...(events ? ['Periodic rate', 'Change before rent', 'Advance on change'] : []),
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
        ...(events
          ? [(100 * (r.periodicRate ?? s.rate)).toFixed(5) + '%', ...changeColumns(w!, r.start)]
          : []),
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
        ...(valued ? ['P&L movement', 'OCI movement'] : []),
        'Closing',
        ...(purchased ? ['Asset'] : []),
      ],
      rows: s.rouRows.map((r) => [
        date(r.date),
        r.opening,
        r.depreciation,
        ...(operating ? [r.idcExpense] : []),
        ...(valued ? [r.pnl ?? 0, r.oci ?? 0] : []),
        r.closing,
        ...(purchased ? [r.postPurchase ? 'Owned' : 'ROU'] : []),
      ]),
    });
  list.push({
    title: 'Journal entries',
    headers: ['Date', 'Account', 'Debit', 'Credit', ...(w ? ['Entry', 'Description'] : [])],
    rows: s.journalEntries.map((r) => [
      date(r.date),
      r.account,
      r.debit,
      r.credit,
      ...(w ? [String(r.group), r.description ?? ''] : []),
    ]),
  });
  if (w) leaseTables(s, list);
  return list;
}

export function details(s: Schedule): [string, number][] {
  if (s.sale) return saleDetails(s);
  if (s.lessor) return lessorDetails(s);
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
  if (s.work?.upfrontExtra) lines.push(['Other prepaid rent', s.work.upfrontExtra]);
  if (s.modData) {
    const m = s.modData;
    lines.push(
      ['Liability before change', m.oldLiability],
      ['Remeasured before rent', m.beforeRent ?? m.newLiability],
      ['Advance on change date', m.advance ?? 0],
      ['Liability after rent', m.newLiability],
      ['ROU before change', m.oldROU],
      ['ROU after change', m.newROU],
      ['Penalty paid', m.penalty],
      ['Change gain / (loss)', m.gainLoss],
    );
  }
  return lines;
}
function leaseTables(s: Schedule, list: Table[]) {
  const w = s.work!;
  const changes = w.changes;
  if (w.initial.length) {
    list.push({ title: 'Initial measurement', headers: ['Component', 'Amount'], rows: w.initial });
    const initial = changes[0]?.originalRows ?? s.liabilityRows;
    const flows: Table['rows'] = initial.map((row, i) => {
      const periods = i + (s.timing === 'advance' ? 0 : 1);
      const factor = 1 / (1 + s.rate) ** periods;
      return [
        date(row.paymentDate),
        String(periods),
        row.payment + row.upfront,
        factor.toFixed(8),
        row.payment * factor,
      ];
    });
    const last = initial.at(-1)!;
    if (last.terminal) {
      const factor = 1 / (1 + s.rate) ** initial.length;
      flows.push([
        date(last.date),
        String(initial.length),
        last.terminal,
        factor.toFixed(8),
        last.terminal * factor,
      ]);
    }
    flows.push(['Initial liability', '', null, '', s.PV]);
    list.push({
      title: 'PV workings',
      headers: [
        'Payment date',
        'Discount periods',
        'Contract rent or terminal',
        'Discount factor',
        'PV unpaid',
      ],
      rows: flows,
    });
  }
  if (changes.length)
    list.push({
      title: 'Changes',
      headers: ['Effective date', 'Event', 'Calculation', 'Amount'],
      rows: changes.flatMap((c) =>
        (
          [
            ['Remaining liability before change', c.oldLiability],
            ['Liability removed', -c.removedLiability!],
            ...(c.retainedRateEffect === undefined
              ? [['Liability remeasurement', c.remeasurement!]]
              : [
                  ['Rate effect on retained liability', c.retainedRateEffect],
                  ['Increase from revised payments', c.remeasurement! - c.retainedRateEffect],
                ]),
            ['Remeasured before rent', c.beforeRent!],
            ['Paid on change date', -c.advance!],
            ['Liability after rent', c.newLiability],
            ['Asset before change', c.oldROU],
            ['Asset removed', -c.removedAsset!],
            ['Asset remeasurement', c.newROU - c.oldROU + c.removedAsset!],
            ['Revised asset', c.newROU],
            ['Penalty paid', c.penalty],
            ['Change gain / (loss)', c.gainLoss],
            ['Revised periodic rate (%)', c.rate * 100],
          ] as [string, number][]
        ).map(([label, val]) => [date(c.date), c.kind!, label, val]),
      ),
    });
  const rows = s.rentalRows ?? s.liabilityRows;
  const withServices = w.services.some(Boolean);
  const cash: Table['rows'] = [];
  if (w.upfrontExtra)
    cash.push([date(w.prepaymentDate), 'Prepayment', w.upfrontExtra, 0, 0, 0, 0, 0, 0, w.upfrontExtra]);
  if (s.incentives)
    cash.push([date(s.commencementDate), 'Incentive', -s.incentives, 0, 0, 0, 0, 0, 0, -s.incentives]);
  const penalty = (day: string) => {
    const amount = changes.find((c) => c.date === day)?.penalty;
    if (amount) cash.push([date(day), 'Termination', 0, 0, 0, 0, 0, 0, amount, amount]);
  };
  rows.forEach((r, i) => {
    penalty(r.start);
    const fixed = 'cash' in r ? r.cash : r.upfront + r.payment;
    const end = 'terminal' in r ? r.terminal : 0;
    const variable = w.variables[i] || 0;
    const fee = w.services[i] || 0;
    const sub = w.sublet[i] || 0;
    cash.push([
      date(r.paymentDate),
      date(r.date),
      fixed,
      end,
      variable,
      w.payable ? 0 : variable,
      fee,
      sub,
      0,
      fixed + end + (w.payable ? 0 : variable),
    ]);
  });
  // A full surrender has no subsequent rent row.
  if (s.modData?.scope === 1) penalty(s.modData.date);
  list.push({
    title: 'Cash flows',
    headers: [
      'Rent date',
      'Period end',
      'Net rent',
      'End payment',
      'Variable expense',
      'Variable paid',
      'Services paid',
      'Sublet income',
      'Penalty',
      'Lease outflow',
    ],
    rows: cash,
  });
  if (withServices || rows.some((r) => r.credit))
    list.push({
      title: 'Allocation',
      headers: ['Date', 'Contract amount', 'Service', 'Lease before credits', 'Credit', 'Net rent'],
      rows: rows.map((r, i) => {
        const lease = 'cash' in r ? r.cash : r.upfront + r.payment;
        const credit = r.credit ?? 0;
        return [
          date(r.paymentDate),
          lease + w.services[i] + credit,
          w.services[i],
          lease + credit,
          credit,
          lease,
        ];
      }),
    });
  if (w.provision.length)
    list.push({
      title: 'Restoration',
      headers: [
        'Period end',
        'Opening',
        'Unwinding',
        'Cash settlement',
        'Settlement gain / (loss)',
        'Closing',
      ],
      rows: w.provision.map((r) => [
        date(r.date),
        r.opening,
        r.interest,
        r.settled,
        r.opening + r.interest - r.settled - r.closing,
        r.closing,
      ]),
    });
  list.push({ title: 'Basis', headers: ['Measurement assumptions'], rows: w.basis.map((b) => [b]) });
}

function changeColumns(w: NonNullable<Schedule['work']>, start: string) {
  const c = w.changes.find((c) => c.date === start);
  return c ? [c.beforeRent! - c.oldLiability, c.advance!] : [0, 0];
}
