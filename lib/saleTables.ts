import type { Table } from './tables';
import type { AmortizationRow, JournalEntry, Schedule } from './types';
import { formatDisplayDate as date } from './formatters';
import { money } from './lesseeJournal';

export function saleTables(s: Schedule): Table[] {
  const w = s.sale!,
    list: Table[] = [],
    c = w.change;
  const failed = s.classification === 'financing';
  const title = failed ? 'Original asset' : 'ROU asset';
  function amort(rows: AmortizationRow[], title: string, buyer = false) {
    list.push({
      title,
      headers: [
        'Period end',
        'Payment date',
        'Opening',
        'Advance excluded',
        'Payment applied',
        buyer ? 'Income' : 'Interest',
        'Terminal',
        'Closing',
      ],
      rows: rows.map((r) => [
        date(r.date),
        date(r.paymentDate),
        r.openingBalance,
        r.upfront,
        r.payment,
        r.interest,
        r.terminal,
        r.closingBalance,
      ]),
    });
  }
  function journal(items: JournalEntry[], title: string) {
    list.push({
      title,
      headers: ['Date', 'Account', 'Debit', 'Credit', 'Entry', 'Description'],
      rows: items.map((j) => [
        date(j.date),
        j.account,
        j.debit,
        j.credit,
        String(j.group),
        j.description ?? '',
      ]),
    });
  }
  if (s.liabilityRows.length) amort(s.liabilityRows, 'Lease liability');
  if (s.financingRows) amort(s.financingRows, 'Financing');
  if (s.rouRows.length)
    list.push({
      title,
      headers: ['Period end', 'Opening', 'Depreciation', 'Closing'],
      rows: s.rouRows.map((r) => [date(r.date), r.opening, r.depreciation, r.closing]),
    });
  journal(s.journalEntries, 'Journal entries');
  list.push({ title: 'Initial measurement', headers: ['Component', 'Amount'], rows: w.initial });
  if (!failed) {
    list.push({
      title: 'Discounting',
      headers: [
        'Original due date',
        'Original fixed',
        'Variable estimate',
        'Financing',
        'Lease reduction',
        'Lease PV',
        'Financing PV',
      ],
      rows: w.original.map((r, i) => {
        const n = i + (s.timing === 'advance' ? 0 : 1),
          loan = s.financingRows?.[i],
          f = loan ? loan.payment + loan.upfront : 0,
          l = r.payment + r.upfront;
        return [
          date(r.paymentDate),
          w.fixed[i],
          w.projected[i],
          f,
          l,
          l / (1 + s.rate) ** n,
          f / (1 + w.loanRate) ** n,
        ];
      }),
    });
  }
  if (c)
    list.push({
      title: 'Lease change',
      headers: ['Effective ' + date(c.date), 'Amount'],
      rows: [
        ['Previous lease liability', c.prior],
        ['Debt removed', -c.removedDebt],
        ['Asset removed', -c.removedAsset],
        ['Fee paid', c.fee],
        ['Termination gain / (loss) after fees', c.gain],
        ['Continuing right adjustment', c.adjustment],
        ['New liability before advance', c.beforeRent],
        ['Advance paid', s.liabilityRows[c.period - 1]?.upfront ?? 0],
        ['Revised liability', s.liabilityRows[c.period - 1]?.openingBalance ?? 0],
        ['Revised right of use', s.rouRows[c.period - 1]?.opening ?? 0],
      ],
    });
  if (w.variable)
    list.push({
      title: 'Variable rent',
      headers: [
        'Period end',
        'Cash basis',
        'Expected variable',
        'Variable cash',
        'Lease cash',
        'Liability reduction',
        'Expense / (credit)',
      ],
      rows: s.liabilityRows.map((r, i) => [
        date(r.date),
        i < w.supplied ? 'Entered' : 'Forecast',
        w.projected[i],
        w.actual[i],
        w.leaseCash[i],
        money(r.payment),
        money(w.leaseCash[i] - money(r.payment)),
      ]),
    });
  const timeline = failed ? s.financingRows! : w.original;
  list.push({
    title: 'Payment split',
    headers: [
      'Due date',
      'Lease cash',
      'Financing',
      'Balloon at period end',
      'Fee at period start',
      'Total cash',
      'Cash basis',
    ],
    rows: timeline.flatMap((r, i) => {
      const fee = c?.date === r.start ? c.fee : 0,
        balloon = s.financingRows?.[i].terminal || 0;
      if (c?.kind === 'full' && i >= c.period && !s.financingRows) return [];
      return [
        [
          date(r.paymentDate),
          w.leaseCash[i],
          w.financeCash[i],
          balloon,
          fee,
          money(w.leaseCash[i] + w.financeCash[i] + balloon + fee),
          w.variable && i >= w.supplied ? 'Forecast' : 'Entered',
        ],
      ];
    }),
  });
  if (w.buyerJournal.length) {
    journal(w.buyerJournal, 'Buyer journal');
    if (w.buyerInvestment) amort(w.buyerInvestment, 'Buyer investment', true);
    if (w.buyerRent)
      list.push({
        title: 'Buyer operating lease',
        headers: [
          'Period end',
          'Fixed cash',
          'Rental income',
          'Variable income',
          'Cash basis',
          'Accrued / (deferred)',
          'Depreciation',
          'Asset value',
        ],
        rows: w.buyerRent.map((r, i) => [
          date(r.date),
          r.cash,
          r.income,
          w.actual[i],
          w.variable && i >= w.supplied ? 'Forecast' : 'Entered',
          r.closing,
          w.buyerAsset![i].depreciation,
          w.buyerAsset![i].closing,
        ]),
      });
  }
  list.push({
    title: 'Basis',
    headers: ['Accounting assumptions and assessments'],
    rows: w.basis.map((t) => [t]),
  });
  return list;
}

export function saleDetails(s: Schedule): [string, number][] {
  const w = s.sale!;
  if (s.classification === 'financing')
    return [
      ['Immediate payment', s.upfront],
      ['Final balloon', w.balloon],
      ['Interest over the term', w.initial.at(-1)![1]],
    ];
  return [
    ['Adjusted sale proceeds', w.fair],
    ['Prepaid rent', s.prepayment || 0],
    ['Additional financing', w.extra],
    ['Lease advance', s.upfront],
  ];
}
