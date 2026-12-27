import type { Schedule } from './types';
import type { Table } from './tables';
import { formatDisplayDate as date } from './formatters';
import { money } from './lesseeJournal';
import { sum } from './schedule';

export function lessorTables(s: Schedule): Table[] {
  const w = s.lessor!,
    list: Table[] = [];
  if (s.rentalRows) {
    list.push(
      {
        title: 'Rental income',
        headers: ['Period end', 'Cash date', 'Opening', 'Incentive', 'Rent collected', 'Income', 'Closing'],
        rows: s.rentalRows.map((r) => [
          date(r.date),
          date(r.paymentDate),
          r.opening,
          r.incentive,
          r.cash,
          r.income,
          r.closing,
        ]),
      },
      {
        title: w.fair ? 'Investment property' : 'Depreciation',
        headers: [
          'Period end',
          'Opening incl. costs',
          'Depreciation',
          'Costs expensed',
          w.fair ? 'Fair value movement' : 'Impairment / reversal',
          'Closing',
          'Costs remaining',
        ],
        rows: s.rouRows.map((r, i) => [
          date(r.date),
          r.opening,
          r.depreciation,
          r.idcExpense,
          r.adjustment || 0,
          r.closing,
          w.assetCosts[i],
        ]),
      },
    );
  } else {
    const ecl = Object.keys(w.credit).length > 0;
    let loss = w.credit[0] || 0;
    list.push({
      title: 'Net investment',
      headers: [
        'Period end',
        'Payment date',
        'Opening',
        'Rent applied',
        'Finance income',
        'End settlement',
        'Closing',
        ...(ecl ? ['Loss allowance', 'After allowance'] : []),
      ],
      rows: s.liabilityRows.map((r) => {
        loss = r.period === s.n ? 0 : (w.credit[r.period] ?? loss);
        return [
          date(r.date),
          r.payment ? date(r.paymentDate) : '—',
          r.openingBalance,
          r.payment,
          r.interest,
          r.terminal,
          r.closingBalance,
          ...(ecl ? [loss, r.closingBalance - loss] : []),
        ];
      }),
    });
  }
  list.push(
    {
      title: 'Journal entries',
      headers: ['Date', 'Account', 'Debit', 'Credit', 'Entry', 'Description'],
      rows: s.journalEntries.map((r) => [
        date(r.date),
        r.account,
        r.debit,
        r.credit,
        String(r.group),
        r.description || '',
      ]),
    },
    { title: 'Initial measurement', headers: ['Component', 'Amount'], rows: w.initial },
  );
  if (!s.rentalRows) {
    list.push({
      title: 'PV of receipts',
      headers: [
        'Payment date',
        'Fixed cash',
        'Discount factor',
        'PV of rent',
        'PV of terminal amount',
        'Opening investment',
      ],
      rows: w.original.map((r, i) => {
        const factor = (1 + s.rate) ** -(s.timing === 'advance' ? i : i + 1);
        const end = r.terminal / (1 + s.rate) ** (i + 1);
        return [
          date(r.paymentDate),
          r.payment + r.upfront,
          factor.toFixed(8),
          (r.payment + r.upfront) * factor,
          end,
          r.payment * factor + end,
        ];
      }),
    });
    if (w.exposure || w.terminalCash || w.returned) {
      list.push({
        title: 'Settlement',
        headers: ['At ' + date(s.liabilityRows.at(-1)!.date), 'Amount'],
        rows: [
          ['Guaranteed floor', s.GRV || 0],
          ['Final unguaranteed estimate', w.residual],
          ['Value of asset received', w.returned],
          ['Guarantee collected in cash', Math.max(0, s.GRV! - w.returned)],
          ['Purchase price or penalty', w.terminalCash - Math.max(0, s.GRV! - w.returned)],
          ['Total cash at expiry excluding rent', w.terminalCash],
          ['Investment settled', s.liabilityRows.at(-1)!.terminal],
          ['Gain / (loss) on settlement', w.returned + w.terminalCash - s.liabilityRows.at(-1)!.terminal],
        ],
      });
    }
  }
  const c = w.change;
  if (c)
    list.push({
      title: 'Changes',
      headers: [
        'Effective date',
        c.kind === 'operating' ? 'Accrual before' : 'Investment before',
        'Movement',
        'After change before rent',
      ],
      rows: [[date(c.date), c.before, c.after - c.before, c.after]],
    });
  list.push({
    title: 'Cash movements',
    headers: [
      'Rent due',
      'Fixed rent',
      'Period end',
      'Usage / sales',
      'Index change',
      'End cash',
      'Incentives',
      'Net lease receipts',
      'Services',
      'Costs',
      'Net cash',
    ],
    rows: w.flows.map((r, i) => {
      const end = i === s.n - 1 ? w.terminalCash : 0;
      const net = money(r.fixed + r.variable + r.indexed + end - r.incentive);
      return [
        date(r.due),
        r.fixed,
        date(r.date),
        r.variable,
        r.indexed,
        end,
        -r.incentive,
        net,
        r.service,
        -r.costs,
        net + r.service - r.costs,
      ];
    }),
  });
  list.push({
    title: 'Basis',
    headers: ['Classification, measurement and disclosure assumptions'],
    rows: w.basis.map((text) => [text]),
  });
  return list;
}

export function lessorDetails(s: Schedule): [string, number][] {
  const w = s.lessor!;
  if (s.rentalRows)
    return [
      ['Fixed receipts', sum(w.flows.map((p) => p.fixed))],
      ['Incentives', sum(w.flows.map((p) => p.incentive))],
      ['Direct costs', sum(w.flows.map((p) => p.costs))],
      ['Asset at expiry', s.rouRows.at(-1)!.closing],
    ];
  if (w.sale)
    return [
      ['Sales revenue', w.sale.revenue],
      ['Cost of sales', w.sale.cost],
      ['Selling costs', w.flows[0].costs],
      ['Day-one result', s.dealerProfit! - w.flows[0].costs],
    ];
  return [
    ['Advance received', s.upfront],
    ['Direct costs', w.flows[0].costs],
    ['Finance income over term', sum(s.liabilityRows.map((r) => r.interest))],
    ['Terminal cash', w.terminalCash],
  ];
}
