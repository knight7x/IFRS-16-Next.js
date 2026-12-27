import type { JournalEntry, Schedule, Period, AmortizationRow } from './types';
import { check, days, months, sum, type Line } from './schedule';
import { money, elapsed } from './lesseeJournal';

export const accounts = {
  cash: 'Cash / bank',
  asset: 'Underlying asset',
  rou: 'Right-of-use asset',
  lease: 'Lease liability',
  debt: 'Financial liability',
  gain: 'Gain / loss on rights transferred',
  interest: 'Lease interest expense',
  finance: 'Financing interest expense',
  variable: 'Variable lease expense',
  dep: 'ROU depreciation expense',
  costDep: 'Depreciation expense',
  accum: 'Accumulated depreciation',
  exit: 'Termination gain / loss',
  fee: 'Termination charge',
  receivable: 'Financial asset',
  credit: 'Financing interest income',
  rent: 'Rental income',
  accrued: 'Accrued / deferred rent',
  usage: 'Variable rent income',
  investment: 'Net investment in lease',
  income: 'Finance lease income',
  returned: 'Returned asset',
};

export const saleFrom = (s: Schedule, to: string) => s.sale!.reportFrom || days(months(to, -12), 1);

function book(cuts: string[]) {
  const entries: JournalEntry[] = [];
  let group = 0;
  function post(date: string, description: string, ...items: Line[]) {
    const cents = items.map(([, value]) => Math.round(money(value) * 100));
    const diff = sum(cents);
    check(Math.abs(diff) <= 3, 'The entry for ' + description + ' does not balance. Check the figures.');
    if (diff) {
      items.push(['Rounding difference', -diff / 100]);
      cents.push(-diff);
    }
    if (!cents.some(Boolean)) return;
    group++;
    items.forEach(([account], i) => {
      const v = cents[i] / 100;
      if (v)
        entries.push({
          date,
          group,
          description,
          account,
          debit: v > 0 ? v : null,
          credit: v < 0 ? -v : null,
        });
    });
  }
  const pair = (date: string, note: string, debit: string, credit: string, v: number) =>
    post(date, note, [debit, v], [credit, -v]);
  function accrue(p: Period, note: string, debit: string, credit: string, target: (f: number) => number) {
    let previous = 0;
    for (const end of [...cuts.filter((d) => d >= p.start && d < p.date), p.date]) {
      const value = money(target(elapsed(p, end)));
      pair(end, note, debit, credit, value - previous);
      previous = value;
    }
  }
  function finish() {
    let prev = 0,
      seq = 0;
    entries.sort((a, b) => a.date.localeCompare(b.date) || a.group - b.group);
    for (const r of entries) {
      if (prev !== r.group) {
        prev = r.group;
        seq++;
      }
      r.group = seq;
    }
    return entries;
  }
  return { post, pair, accrue, finish };
}

export function postedInterest(row: AmortizationRow, applied: number) {
  return money(money(row.closingBalance) + applied + money(row.terminal) - money(row.openingBalance));
}

export function saleJournals(s: Schedule, to = s.sale!.reportDate) {
  const w = s.sale!,
    a = accounts,
    day = s.commencementDate;
  const cuts = to ? [days(saleFrom(s, to), -1), to] : [],
    seller = book(cuts),
    buyer = book(cuts);
  const failed = s.classification === 'financing',
    b = w.buyer !== 'none';
  const advance = s.timing === 'advance';
  const prepaid = money(s.prepayment || 0),
    loanAdvance = advance ? w.financeCash[0] : 0;
  const first = advance && !failed ? w.leaseCash[0] : 0;
  if (failed) {
    seller.pair(day, 'Receive financing proceeds', a.cash, a.debt, w.cash);
    buyer.pair(day, 'Advance funds to the seller', a.receivable, a.cash, w.cash);
  } else {
    seller.post(
      day,
      'Recognise only the rights transferred',
      [a.cash, w.cash],
      [a.rou, s.ROUAsset],
      [a.asset, -w.carrying],
      [a.lease, -(money(s.PV) + first)],
      [a.debt, -(money(s.financialLiability!) + loanAdvance)],
      [a.gain, -s.profitLoss!],
    );
    if (b) {
      buyer.post(
        day,
        'Acquire asset and separate off-market terms',
        [a.asset, w.fair],
        [a.receivable, money(s.financialLiability!) + loanAdvance],
        [a.cash, -w.cash],
        [a.accrued, -prepaid],
      );
      if (w.buyerInvestment)
        buyer.post(
          day,
          'Recognise net investment in finance lease',
          [a.investment, money(w.buyerInvestment[0].openingBalance) + first],
          [a.accrued, prepaid],
          [a.asset, -w.fair],
        );
    }
  }
  // Advances settle before interest. Allocate cents using the movement in
  // rounded carrying amounts so both books close even after interim postings.
  function interest(row: AmortizationRow, applied: number, kind: 'lease' | 'finance' | 'buyer') {
    const total = postedInterest(row, applied);
    const target = (f: number) =>
      f === 1 ? total : money(row.openingBalance + row.interest * f) - money(row.openingBalance);
    if (kind === 'lease') seller.accrue(row, 'Accrue lease interest', a.interest, a.lease, target);
    if (kind === 'finance') {
      seller.accrue(row, 'Accrue financing expense', a.finance, a.debt, target);
      if (b) buyer.accrue(row, 'Accrue financing income', a.receivable, a.credit, target);
    }
    if (kind === 'buyer') buyer.accrue(row, 'Accrue finance lease income', a.investment, a.income, target);
  }
  for (let i = 0; i < s.n; i++) {
    const forecast = w.variable && i >= w.supplied;
    const c = w.change,
      lease = s.liabilityRows[i],
      loan = s.financingRows?.[i],
      asset = s.rouRows[i];
    if (c && i === c.period - 1) {
      const old = w.originalAsset[i].opening;
      const removedDebt = money(c.prior) - money(c.prior - c.removedDebt);
      const removedAsset = money(old) - money(old - c.removedAsset);
      seller.post(
        c.date,
        'Derecognise surrendered rights',
        [a.lease, removedDebt],
        [a.rou, -removedAsset],
        [a.exit, removedAsset - removedDebt],
      );
      seller.pair(c.date, 'Pay the termination charge', a.fee, a.cash, c.fee);
      const next = money(lease?.openingBalance ?? 0) + (advance ? w.leaseCash[i] : 0);
      seller.post(
        c.date,
        'Remeasure the continuing right',
        [a.rou, money(asset?.opening ?? 0) - money(old - c.removedAsset)],
        [a.lease, money(c.prior - c.removedDebt) - next],
      );
    }
    if (lease) {
      const applied = w.variable ? money(lease.payment) : w.leaseCash[i];
      const collect = () =>
        seller.post(
          lease.paymentDate,
          forecast
            ? 'Forecast · lease payment and variance'
            : w.variable
              ? 'Settle rent and recognise payment variance'
              : 'Pay leaseback rent',
          [a.lease, applied],
          [a.variable, w.leaseCash[i] - applied],
          [a.cash, -w.leaseCash[i]],
        );
      if (advance) collect();
      interest(lease, advance && (i === 0 || c?.date === lease.start) ? 0 : applied, 'lease');
      if (!advance) collect();
    }
    if (loan) {
      const paid = w.financeCash[i];
      const repay = () => {
        seller.pair(loan.paymentDate, 'Service the financing', a.debt, a.cash, paid);
        if (b) buyer.pair(loan.paymentDate, 'Receive financing instalment', a.cash, a.receivable, paid);
      };
      if (advance) repay();
      interest(loan, advance && i === 0 ? 0 : paid, 'finance');
      if (!advance) repay();
      seller.pair(loan.date, 'Pay the final balloon', a.debt, a.cash, loan.terminal);
      if (b) buyer.pair(loan.date, 'Receive the final balloon', a.cash, a.receivable, loan.terminal);
    }
    if (asset)
      seller.accrue(
        asset,
        failed ? 'Continue depreciation of the retained asset' : 'Depreciate the retained right',
        failed ? a.costDep : a.dep,
        failed ? a.accum : a.rou,
        (f) => money(asset.opening) - money(f === 1 ? asset.closing : asset.opening - asset.depreciation * f),
      );
    const r = w.buyerRent?.[i],
      d = w.buyerAsset?.[i],
      l = w.buyerInvestment?.[i];
    if (r && d) {
      buyer.pair(r.paymentDate, 'Receive fixed rent', a.cash, a.accrued, r.cash);
      buyer.accrue(
        r,
        'Recognise income including prepaid rent',
        a.accrued,
        a.rent,
        (f) =>
          (f === 1
            ? money(r.closing) + r.cash
            : money(r.opening + r.income * f - (advance ? r.cash : 0)) + (advance ? r.cash : 0)) -
          money(r.opening),
      );
      buyer.accrue(
        d,
        'Depreciate purchased asset',
        a.costDep,
        a.accum,
        (f) => money(d.opening) - money(f === 1 ? d.closing : d.opening - d.depreciation * f),
      );
    }
    if (l) {
      const paid = money(l.payment + l.upfront);
      const receipt = () =>
        buyer.pair(l.paymentDate, 'Receive finance lease rent', a.cash, a.investment, paid);
      if (advance) receipt();
      interest(l, advance && i === 0 ? 0 : paid, 'buyer');
      if (!advance) receipt();
      buyer.pair(l.date, 'Receive residual asset in kind', a.returned, a.investment, l.terminal);
    }
    if (l || r)
      buyer.pair(
        (l || r)!.date,
        forecast ? 'Forecast · contingent rent' : 'Receive contingent rent',
        a.cash,
        a.usage,
        w.actual[i],
      );
  }
  return { seller: seller.finish(), buyer: buyer.finish() };
}
