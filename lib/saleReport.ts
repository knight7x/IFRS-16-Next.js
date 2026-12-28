import type { AmortizationRow, JournalEntry, Schedule } from './types';
import type { Report, ReportSection } from './reporting';
import { check, months, sum } from './schedule';
import { money, elapsed } from './lesseeJournal';
import { accounts as a, saleFrom, saleJournals, postedInterest } from './saleJournal';

type Items = [string, number][];
function totals(log: JournalEntry[], from: string, date: string) {
  const initial = new Map<string, number>(),
    period = new Map<string, number>();
  for (const j of log) {
    if (j.date > date) break;
    const bucket = j.date < from ? initial : period;
    bucket.set(
      j.account,
      (bucket.get(j.account) || 0) + Math.round(((j.debit || 0) - (j.credit || 0)) * 100),
    );
  }
  const opening = (key: string) => (initial.get(key) || 0) / 100;
  const dr = (key: string) => (period.get(key) || 0) / 100;
  return { opening, dr, end: (key: string) => money(opening(key) + dr(key)) };
}

function maturity(
  rows: AmortizationRow[],
  date: string,
  balance: number,
  scheduled: number[],
  variable = false,
) {
  const ends = Array.from({ length: 5 }, (_, i) => months(date, (i + 1) * 12));
  const bands = [0, 0, 0, 0, 0, 0];
  let current = 0,
    unpaid = 0,
    minimum = 0;
  const collect = (day: string, v: number, contract: number) => {
    if (day <= date) return;
    const ix = ends.findIndex((d) => d >= day);
    bands[ix < 0 ? 5 : ix] += contract;
    minimum += contract;
    if (ix === 0 && v > 0) {
      const interest = Math.min(unpaid, v);
      unpaid -= interest;
      current += v - interest;
    }
  };
  for (const [i, r] of rows.entries()) {
    if (r.date <= date) continue;
    if (r.paymentDate === r.start) collect(r.paymentDate, r.payment, scheduled[i]);
    unpaid += r.interest * (1 - elapsed(r, date));
    if (r.paymentDate !== r.start) collect(r.paymentDate, r.payment, scheduled[i]);
    collect(r.date, r.terminal, r.terminal);
  }
  const items: Items = [
    'Within one year',
    'One to two years',
    'Two to three years',
    'Three to four years',
    'Four to five years',
    'After five years',
  ].map((k, i) => [k, bands[i]]);
  items.push(['Undiscounted fixed commitments', minimum]);
  let signed = minimum;
  if (variable) {
    signed = sum(rows.map((r) => (r.paymentDate > date ? money(r.payment) : 0)));
    items.push(['Additional modelled repayments', signed - minimum], ['Total scheduled reductions', signed]);
  }
  items.push(['Less unaccrued interest', balance - signed], ['Closing balance', balance]);
  return { items, current: money(Math.max(0, Math.min(current, balance))) };
}

export function saleReport(s: Schedule, date: string): Report {
  const w = s.sale!,
    from = saleFrom(s, date),
    start = s.commencementDate,
    failed = s.classification === 'financing',
    c = w.change;
  check(from <= date, 'Choose a reporting period start on or before the reporting date.');
  const during = (d: string) => d >= from && d <= date;
  const initial = during(start),
    changed = c && during(c.date);
  const sections: ReportSection[] = [];
  const add = (title: string, items: Items) =>
    sections.push({ title, items: items.map(([label, value]) => [label, money(value)]) });
  const { seller, buyer } =
    date === w.reportDate ? { seller: s.journalEntries, buyer: w.buyerJournal } : saleJournals(s, date);
  const t = totals(seller, from, date);
  const before = c && date < c.date;
  const current = before ? w.original : s.liabilityRows;
  const projected = w.variable && w.original.some((r, i) => i >= w.supplied && during(r.paymentDate));
  let rent = 0,
    applied = 0,
    financing = 0;
  for (const [i, row] of s.liabilityRows.entries()) {
    if (!during(row.paymentDate)) continue;
    rent += w.leaseCash[i];
    applied += w.variable ? money(row.payment) : w.leaseCash[i];
  }
  for (const [i, r] of (s.financingRows || []).entries()) {
    if (during(r.paymentDate)) financing += w.financeCash[i];
    if (during(r.date)) financing += r.terminal;
  }
  // A period's interest accrual can differ from interest paid, especially
  // on advance instalments, during rent holidays and at interim cut-offs.
  function allocation(rows: AmortizationRow[], cash: number[], lease: boolean) {
    let unpaid = 0,
      interest = 0,
      principal = 0,
      advance = 0,
      excess = 0,
      shortfall = 0;
    const settle = (day: string, due: number, paid: number) => {
      const charges = Math.min(unpaid, due);
      unpaid = money(unpaid - charges);
      if (!during(day)) return;
      const allocated = Math.min(due, paid),
        paidInterest = Math.min(allocated, charges);
      interest += paidInterest;
      principal += allocated - paidInterest;
      excess += paid - allocated;
      shortfall += due - allocated;
    };
    for (const [i, row] of rows.entries()) {
      if (row.start > date) break;
      const event = lease && c?.date === row.start ? c : undefined;
      if (event) unpaid = money(Math.min(event.beforeRent, unpaid * (1 - event.scope)));
      const upfront = s.timing === 'advance' && (i === 0 || !!event);
      const due = lease && w.variable ? money(row.payment) : cash[i];
      if (s.timing === 'advance') {
        if (lease && i === 0) {
          if (during(row.start)) advance += cash[i];
        } else settle(row.start, due, cash[i]);
      }
      if (row.date > date) break;
      unpaid = money(Math.max(0, unpaid + postedInterest(row, upfront ? 0 : due)));
      if (s.timing === 'arrears') settle(row.date, due, cash[i]);
      if (row.terminal) settle(row.date, row.terminal, row.terminal);
    }
    check(
      Math.abs(interest + principal + advance + excess - (lease ? rent : financing)) < 0.005,
      'Principal and interest do not reconcile to cash.',
    );
    return { interest, principal, advance, excess, shortfall };
  }
  const termination = changed ? c.fee : 0;
  const checkCash = (initial ? w.cash : 0) - rent - financing - termination;
  check(Math.abs(t.dr(a.cash) - checkCash) < 0.005, 'Seller cash does not reconcile.');
  const position: Items = [];
  const bands: ReportSection[] = [];
  function debt(account: string, rows: AmortizationRow[], payments: number[], isLease: boolean) {
    const label = isLease ? 'Lease liability' : 'Financial liability';
    const close = -t.end(account);
    const m = maturity(rows, date, close, payments, isLease && w.variable);
    position.push(
      [label + ' · current', m.current],
      [label + ' · non-current', close - m.current],
      [label, close],
    );
    bands.push({ title: isLease ? 'Lease commitments' : 'Financing maturities', items: m.items });
    const original = initial
      ? isLease
        ? money(s.PV) + (s.timing === 'advance' ? w.leaseCash[0] : 0)
        : money(s.financialLiability!) + (s.timing === 'advance' ? w.financeCash[0] : 0)
      : 0;
    const lines: Items = [
      ['Opening balance', -t.opening(account)],
      ['Recognised before advances', original],
      [isLease ? 'Lease interest' : 'Financing interest', t.dr(isLease ? a.interest : a.finance)],
    ];
    if (isLease && changed)
      lines.push([
        'Reduction and remeasurement',
        money(rows[c.period - 1]?.openingBalance ?? 0) +
          (s.timing === 'advance' ? w.leaseCash[c.period - 1] : 0) -
          money(c.prior),
      ]);
    lines.push([
      isLease ? 'Scheduled lease payments' : 'Repayments including balloon',
      -(isLease ? applied : financing),
    ]);
    check(Math.abs(sum(lines.map(([, v]) => v)) - close) < 0.005, label + ' does not reconcile.');
    add(label + ' movement', [...lines, ['Closing balance', close]]);
  }
  if (!failed) {
    const fixed = w.variable || before ? w.fixed.map((v, i) => money(v - w.financeCash[i])) : w.leaseCash;
    debt(a.lease, current, fixed, true);
    const closing = t.end(a.rou);
    const change = changed
      ? money(s.rouRows[c.period - 1]?.opening ?? 0) - money(w.originalAsset[c.period - 1].opening)
      : 0;
    const asset: Items = [
      ['Opening right of use', t.opening(a.rou)],
      ['Retained cost at commencement', initial ? money(s.ROUAsset) : 0],
      ['Scope and remeasurement', change],
      ['Less depreciation', -t.dr(a.dep)],
    ];
    check(Math.abs(sum(asset.map(([, v]) => v)) - closing) < 0.005, 'Right of use does not reconcile.');
    add('Right of use · ' + w.assetClass, [...asset, ['Closing ROU asset', closing]]);
    add('Seller-lessee result · IFRS 16.53 and 102A', [
      ['Gain / (loss) on rights transferred', -t.dr(a.gain)],
      ['Interest expense', t.dr(a.interest)],
      ['ROU depreciation', t.dr(a.dep)],
      [projected ? 'Modelled variable expense / (credit)' : 'Variable expense / (credit)', t.dr(a.variable)],
      ['Termination result after fees', -t.dr(a.exit) - t.dr(a.fee)],
    ]);
  } else {
    const asset: Items = [
      ['Carrying amount retained at transfer', w.carrying],
      ['Disposal gain or loss', 0],
    ];
    if (s.rouRows.length && date <= s.rouRows.at(-1)!.date)
      asset.push(
        ['Continuing depreciation', t.dr(a.costDep)],
        ['Closing original asset', w.carrying + t.end(a.accum)],
      );
    add('No sale · original asset', asset);
  }
  if (s.financingRows) debt(a.debt, s.financingRows, w.financeCash, false);
  sections.unshift({ title: 'Seller · financial position', items: position.map(([k, v]) => [k, money(v)]) });
  for (const group of bands) add(group.title, group.items);
  add(projected ? 'Seller cash including estimates' : 'Seller cash movements', [
    ['Cash proceeds', initial ? w.cash : 0],
    ['Additional borrowing included', initial ? (failed ? w.cash : w.extra) : 0],
    ['Lease payments including advances', rent],
    ['Financing repayments', financing],
    ['Termination fees', termination],
    ['Net seller cash movement', t.dr(a.cash)],
  ]);
  if (!failed) {
    const flow = allocation(s.liabilityRows, w.leaseCash, true);
    const paid: Items = [
      ['Lease advance at commencement', flow.advance],
      ['Lease principal paid', flow.principal],
      ['Lease interest paid', flow.interest],
    ];
    if (w.variable) paid.push(['Cash above scheduled payments', flow.excess]);
    paid.push(['Total rent paid', rent]);
    if (w.variable) paid.push(['Scheduled amount settled without cash', flow.shortfall]);
    add(projected ? 'Lease cash allocation including estimates' : 'Lease cash allocation', paid);
  }
  if (s.financingRows) {
    const flow = allocation(s.financingRows, w.financeCash, false);
    add('Financing cash allocation', [
      ['Financing principal paid', flow.principal],
      ['Financing interest paid', flow.interest],
      ['Total financing paid', financing],
    ]);
  }
  if (w.variable)
    add(projected ? 'Payments under paragraph 102A including estimates' : 'Payments under paragraph 102A', [
      ['Liability reductions', applied],
      ['Lease cash for the period', rent],
      ['Difference in profit or loss', t.dr(a.variable)],
    ]);
  if (w.buyer !== 'none') {
    const b = totals(buyer, from, date);
    check(Math.abs(b.dr(a.cash) + t.dr(a.cash)) < 0.005, 'The two cash books do not reconcile.');
    const lines: Items = [
      ['Purchase at adjusted value', initial ? w.fair : 0],
      ['Financial asset before allowance', b.end(a.receivable)],
      ['Financing income', -b.dr(a.credit)],
    ];
    if (w.buyer === 'operating') {
      lines.push(['Fixed rental income', -b.dr(a.rent)], ['Accrued / (deferred) rent', b.end(a.accrued)]);
      if (date <= w.buyerAsset!.at(-1)!.date)
        lines.push(
          ['Buyer depreciation', b.dr(a.costDep)],
          ['Carrying amount of asset', b.end(a.asset) + b.end(a.accum)],
        );
    }
    if (w.buyer === 'finance')
      lines.push(
        ['Net investment', b.end(a.investment)],
        ['Finance lease income', -b.dr(a.income)],
        ['Returned asset', b.dr(a.returned)],
      );
    if (w.variable) lines.push(['Variable rent income', -b.dr(a.usage)]);
    lines.push(['Net buyer cash movement', b.dr(a.cash)]);
    add(failed ? 'Buyer · lender' : projected ? 'Buyer-lessor including estimates' : 'Buyer-lessor', lines);
    // Contractual receipts exclude the separate loan, turnover rent and
    // any residual recovered in kind. Keep the buyer in a separate book.
    const receipts = w.buyerRent ?? w.buyerInvestment;
    if (receipts) {
      const bands: Items = [
        'Within one year',
        'One to two years',
        'Two to three years',
        'Three to four years',
        'Four to five years',
        'After five years',
      ].map((k) => [k, 0]);
      const ends = bands.slice(0, 5).map((_, i) => months(date, 12 * (i + 1)));
      for (const row of receipts) {
        if (row.paymentDate <= date) continue;
        const ix = ends.findIndex((end) => row.paymentDate <= end);
        bands[ix < 0 ? 5 : ix][1] += money('cash' in row ? row.cash : row.payment + row.upfront);
      }
      const total = money(sum(bands.map(([, v]) => v)));
      bands.push(['Undiscounted payments', total]);
      if (w.buyerInvestment) {
        const rows = w.buyerInvestment;
        const i = rows.findIndex((r) => r.date > date);
        const rate = w.buyerRate!;
        const residual =
          i < 0
            ? 0
            : money(
                (rows.at(-1)!.terminal / (1 + rate) ** (rows.length - i)) *
                  (1 + rate * elapsed(rows[i], date)),
              );
        const net = b.end(a.investment);
        bands.push(
          ['Less unearned income on payments', net - total - residual],
          ['Unguaranteed residual', residual],
          ['Net investment before loss allowance', net],
        );
      }
      add(
        w.buyerInvestment
          ? 'Buyer · finance maturities · IFRS 16.94'
          : 'Buyer · operating maturities · IFRS 16.97',
        bands,
      );
    }
  }
  return { title: s.title, sections, from, date };
}
