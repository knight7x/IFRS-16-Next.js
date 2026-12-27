import type { JournalEntry, Period, Schedule } from './types';
import { check, days, months, sum, type Line } from './schedule';
import { elapsed, money } from './lesseeJournal';

export const acc = {
  cash: 'Cash / bank',
  asset: 'Underlying asset',
  investment: 'Net investment in lease',
  interest: 'Finance income',
  accrual: 'Accrued / deferred rental income',
  rent: 'Rental income',
  service: 'Service revenue',
  contract: 'Service contract balance',
  variable: 'Usage or sales income',
  indexed: 'Index or rate differences',
  loss: 'Credit impairment expense',
  ecl: 'Loss allowance',
  change: 'Modification gain / loss',
  review: 'Residual estimate loss',
  return: 'Returned asset',
  outcome: 'Settlement gain / loss',
  selling: 'Selling costs',
  sales: 'Sales revenue',
  cogs: 'Cost of sales',
  disposal: 'Gain / loss on transfer',
  costs: 'Capitalised initial direct costs',
  expense: 'Initial direct cost expense',
  valuation: 'Investment property fair value gain / loss',
  dep: 'Depreciation expense',
  impairment: 'Asset impairment / reversal',
};
export const fromDate = (s: Schedule, date: string) => s.lessor!.reportFrom || days(months(date, -12), 1);

export function lessorJournal(s: Schedule, to = s.lessor!.reportDate) {
  const w = s.lessor!,
    a = acc,
    op = !!s.rentalRows;
  const log: JournalEntry[] = [];
  let group = 0;
  const boundaries = to ? [days(fromDate(s, to), -1), to] : [];
  function post(date: string, description: string, ...lines: Line[]) {
    const cents = lines.map(([, x]) => Math.round(money(x) * 100));
    const diff = sum(cents);
    check(Math.abs(diff) <= 2, 'Unbalanced entry for ' + description + '. Check the entered amounts.');
    if (diff) {
      lines.push(['Rounding difference', -diff / 100]);
      cents.push(-diff);
    }
    if (!cents.some(Boolean)) return;
    group++;
    lines.forEach(([account], i) => {
      const v = cents[i] / 100;
      if (v)
        log.push({ date, description, group, account, debit: v > 0 ? v : null, credit: v < 0 ? -v : null });
    });
  }
  function pair(date: string, description: string, dr: string, cr: string, value: number) {
    if (value) post(date, description, [dr, value], [cr, -value]);
  }
  // Each cutoff targets the rounded cumulative balance. Never round and then
  // apportion an already posted periodic amount, which could leave a cent behind.
  function accrue(p: Period, description: string, dr: string, cr: string, target: (f: number) => number) {
    let posted = 0;
    for (const end of [...boundaries.filter((d) => d >= p.start && d < p.date), p.date]) {
      const cumulative = money(target(elapsed(p, end)));
      pair(end, description, dr, cr, cumulative - posted);
      posted = cumulative;
    }
  }
  const start = s.commencementDate,
    { costs, incentive } = w.flows[0];
  let allowance = 0;
  function adjustCredit(date: string, target: number) {
    pair(date, 'Update expected credit loss allowance', a.loss, a.ecl, money(target) - money(allowance));
    allowance = target;
  }
  if (!op) {
    if (w.sale) {
      post(
        start,
        'Recognise the dealer sale',
        [a.investment, s.PV],
        [a.cash, s.upfront],
        [a.cash, -incentive],
        [a.cogs, w.sale.cost],
        [a.sales, -w.sale.revenue],
        ['Inventory', -w.carrying],
      );
      pair(start, 'Expense costs of obtaining the sale', a.selling, a.cash, costs);
    } else {
      post(
        start,
        'Recognise the finance lease',
        [a.investment, s.PV],
        [a.cash, s.upfront],
        [a.cash, -incentive],
        [a.cash, -costs],
        [a.asset, -w.carrying],
        [a.disposal, -w.difference],
      );
    }
    adjustCredit(start, w.credit[0] || 0);
  }
  for (const [i, p] of w.flows.entries()) {
    if (op) {
      const r = s.rentalRows![i],
        b = s.rouRows[i];
      pair(p.start, 'Capitalise incremental lease costs', a.costs, a.cash, p.costs);
      pair(p.start, 'Pay the lease incentive', a.accrual, a.cash, p.incentive);
      pair(p.due, 'Collect operating rent', a.cash, a.accrual, p.fixed);
      accrue(
        p,
        'Recognise fixed lease income',
        a.accrual,
        a.rent,
        (f) =>
          (f === 1
            ? money(r.closing) + p.fixed
            : money(r.opening + p.incentive + r.income * f - (p.due === p.start ? p.fixed : 0)) +
              (p.due === p.start ? p.fixed : 0)) -
          money(r.opening) -
          p.incentive,
      );
      const idc = (w.assetCosts[i - 1] || 0) + p.costs;
      const amort = (f: number) =>
        money(idc) - (f === 1 && !b.adjustment ? money(w.assetCosts[i]) : money(idc - b.idcExpense * f));
      accrue(
        p,
        'Depreciate the underlying asset',
        a.dep,
        'Accumulated depreciation',
        (f) =>
          money(b.opening) -
          (f === 1 && !b.adjustment
            ? money(b.closing)
            : money(b.opening - (b.depreciation + b.idcExpense) * f)) -
          amort(f),
      );
      accrue(p, 'Amortise direct costs', a.expense, a.costs, amort);
      if (b.adjustment) {
        const reduction = money(b.opening - b.depreciation - b.idcExpense) - money(b.closing);
        if (w.fair)
          pair(p.date, 'Remeasure investment property', a.valuation, 'Investment property', reduction);
        else {
          const costsLost = money(idc - b.idcExpense) - money(w.assetCosts[i]);
          post(
            p.date,
            'Apply the assessed recoverable amount',
            [a.impairment, reduction],
            ['Accumulated impairment', costsLost - reduction],
            [a.costs, -costsLost],
          );
        }
      }
    } else {
      const r = s.liabilityRows[i],
        c = w.change;
      if (c?.date === p.start && (c.kind === 'finance' || c.kind === 'residual')) {
        pair(
          p.start,
          c.kind === 'finance' ? 'Remeasure modified receipts' : 'Reduce unguaranteed residual',
          a.investment,
          c.kind === 'finance' ? a.change : a.review,
          money(c.after) - money(c.before),
        );
      }
      const collect = () => pair(p.due, 'Collect finance lease rent', a.cash, a.investment, r.payment);
      if (p.due === p.start) collect();
      accrue(p, 'Accrue finance income', a.investment, a.interest, (f) =>
        f === 1
          ? money(r.closingBalance) + r.payment + money(r.terminal) - money(r.openingBalance)
          : money(r.openingBalance + r.interest * f) - money(r.openingBalance),
      );
      if (p.due !== p.start) collect();
      if (i === s.n - 1 && c?.kind !== 'convert') {
        post(
          p.date,
          'Settle the lease at expiry',
          [a.return, w.returned],
          [a.cash, w.terminalCash],
          [a.investment, -r.terminal],
          [a.outcome, r.terminal - w.returned - w.terminalCash],
        );
      }
      adjustCredit(p.date, i === s.n - 1 ? 0 : (w.credit[i + 1] ?? allowance));
    }
    const service = () => pair(p.due, 'Collect the service component', a.cash, a.contract, p.service);
    if (p.due === p.start) service();
    if (p.service) accrue(p, 'Recognise service revenue', a.contract, a.service, (f) => p.service * f);
    if (p.due !== p.start) service();
    pair(p.date, 'Recognise variable rent', a.cash, a.variable, p.variable);
    pair(p.date, 'Settle index or rate change', a.cash, a.indexed, p.indexed);
  }
  if (w.change?.kind === 'convert')
    pair(w.change.date, 'Reinstate asset under IFRS 16.80(a)', a.asset, a.investment, w.change.before);
  log.sort((a, b) => a.date.localeCompare(b.date) || a.group - b.group);
  let last = 0,
    id = 0;
  for (const r of log) {
    if (last !== r.group) {
      last = r.group;
      id++;
    }
    r.group = id;
  }
  return log;
}
