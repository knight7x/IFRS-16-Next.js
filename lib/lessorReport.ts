import type { Schedule } from './types';
import type { Report, ReportSection } from './reporting';
import type { Amounts } from './lessorTypes';
import { check, days, months, sum } from './schedule';
import { elapsed, money } from './lesseeJournal';
import { acc as a, fromDate, lessorJournal } from './lessorJournal';

function maturities(s: Schedule, date: string, carrying: number): ReportSection {
  const w = s.lessor!,
    ends = Array.from({ length: 5 }, (_, i) => months(date, 12 * (i + 1)));
  const buckets = [0, 0, 0, 0, 0, 0];
  const add = (due: string, value: number) => {
    if (due <= date) return;
    const ix = ends.findIndex((end) => due <= end);
    buckets[ix < 0 ? 5 : ix] += value;
  };
  const original = w.change && w.change.date > date;
  let residual = 0;
  if (s.rentalRows) {
    for (const r of original ? w.originalRent! : s.rentalRows) add(r.paymentDate, r.cash);
  } else {
    const rows = original ? w.original : w.change?.kind === 'convert' ? [] : s.liabilityRows;
    const urv = original ? s.URV! : w.residual;
    for (const [i, r] of rows.entries()) {
      add(r.paymentDate, r.payment + r.upfront);
      if (r.terminal) add(r.date, r.terminal - urv);
      if (date >= r.start && date <= r.date && date < rows.at(-1)!.date)
        residual = (urv / (1 + s.rate) ** (rows.length - i)) * (1 + s.rate * elapsed(r, date));
    }
  }
  const items: Amounts = [
    'Within one year',
    'One to two years',
    'Two to three years',
    'Three to four years',
    'Four to five years',
    'After five years',
  ].map((key, i) => [key, money(buckets[i])]);
  const total = money(sum(buckets));
  items.push(['Undiscounted payments', total]);
  if (!s.rentalRows)
    items.push(
      ['Less unearned income on payments', money(carrying - money(residual) - total)],
      ['Unguaranteed residual', money(residual)],
      ['Net investment before loss allowance', carrying],
    );
  return {
    title: s.rentalRows
      ? 'Contractual maturities · IFRS 16.97'
      : 'Maturities and discounted residual · IFRS 16.94',
    items,
  };
}

// Contractual principal recoverable in the next 12 months, excluding future
// finance income. Carry interest over periods with no settlement.
function current(s: Schedule, date: string, balance: number) {
  const w = s.lessor!,
    horizon = months(date, 12);
  let unpaid = 0,
    principal = 0;
  function receive(due: string, value: number) {
    if (due > date && due <= horizon && value) {
      const applied = Math.min(unpaid, value);
      unpaid -= applied;
      principal += value - applied;
    }
  }
  const rows = w.change && w.change.date > date ? w.original : s.liabilityRows;
  for (const r of rows) {
    if (r.date <= date) continue;
    if (r.paymentDate === r.start) receive(r.start, r.payment);
    unpaid += r.interest * (1 - elapsed(r, date));
    if (r.paymentDate !== r.start) receive(r.date, r.payment);
    receive(r.date, r.terminal);
  }
  return money(Math.max(0, Math.min(principal, balance)));
}

export function lessorReport(s: Schedule, date: string): Report {
  const w = s.lessor!,
    from = fromDate(s, date),
    prior = days(from, -1);
  check(from <= date, 'Choose a reporting start on or before the reporting date.');
  if (s.rentalRows)
    check(
      date <= s.rouRows.at(-1)!.date,
      'Use a reporting date within the operating lease. Depreciation after expiry needs a separate asset schedule.',
    );
  if (w.fair)
    check(
      s.rouRows.some((r) => r.date === date && r.assessed),
      'A period-end IAS 40 fair value is required for this reporting date.',
    );
  const during = (d: string) => d >= from && d <= date;
  const sections: ReportSection[] = [];
  const add = (title: string, items: Amounts) =>
    sections.push({ title, items: items.map(([label, v]) => [label, money(v)]) });
  const journal = date === w.reportDate ? s.journalEntries : lessorJournal(s, date);
  const opening = new Map<string, number>(),
    movement = new Map<string, number>();
  for (const r of journal) {
    if (r.date > date) break;
    const book = r.date < from ? opening : movement;
    book.set(r.account, (book.get(r.account) || 0) + Math.round(((r.debit || 0) - (r.credit || 0)) * 100));
  }
  const initial = (account: string) => (opening.get(account) || 0) / 100;
  const dr = (account: string) => (movement.get(account) || 0) / 100;
  const cr = (account: string) => -dr(account);
  const close = (account: string) => money(initial(account) + dr(account));
  const start = during(s.commencementDate),
    last = w.flows.at(-1)!,
    c = w.change;
  const settled = !s.rentalRows && c?.kind !== 'convert' && during(last.date);
  const invoices = sum(w.flows.map((r) => (during(r.due) ? r.fixed : 0)));
  const incentives = sum(w.flows.map((r) => (during(r.start) ? r.incentive : 0))),
    costs = sum(w.flows.map((r) => (during(r.start) ? r.costs : 0)));
  const services = sum(w.flows.map((r) => (during(r.due) ? r.service : 0)));
  const rent = cr(a.rent),
    variable = cr(a.variable),
    indexed = cr(a.indexed);
  const terminal = settled ? w.terminalCash : 0;
  if (!s.rentalRows) {
    const gross = close(a.investment),
      due = current(s, date, gross);
    const transferred = c?.kind === 'convert' && during(c.date) ? money(c.before) : 0;
    const end = settled ? money(s.liabilityRows.at(-1)!.terminal) : 0;
    const applied = invoices - (start ? s.upfront : 0);
    const gain = cr(a.change),
      loss = dr(a.review),
      interest = cr(a.interest);
    const movement: Amounts = [
      ['Opening net investment', initial(a.investment)],
      ['New investment after advance', start ? money(s.PV) : 0],
      ['Finance income', interest],
      ['Modification gain / (loss)', gain],
      ['Reduction of residual estimate', -loss],
      ['Rents applied', -applied],
      ['Terminal amount settled', -end],
      ['Transfer to operating lease', -transferred],
    ];
    check(
      Math.abs(sum(movement.map(([, x]) => x)) - gross) < 0.005,
      'The net investment does not reconcile with the ledger.',
    );
    add('Net investment · IFRS 16.93', [...movement, ['Closing net investment', gross]]);
    add('Financial position', [
      ['Current', due],
      ['Non-current', gross - due],
      ['Net investment', gross],
      ['Less expected credit losses', close(a.ecl)],
      ['Carrying amount', gross + close(a.ecl)],
    ]);
    add('Finance lease income · IFRS 16.90', [
      ...(w.sale
        ? ([
            ['Sales revenue', cr(a.sales)],
            ['Cost of sales', -dr(a.cogs)],
            ['Selling profit', cr(a.sales) - dr(a.cogs)],
            ['Selling costs', -dr(a.selling)],
          ] as Amounts)
        : ([['Gain / (loss) on transfer', cr(a.disposal)]] as Amounts)),
      ['Finance income for the period', interest],
      ['Usage or sales income', variable],
      ['Index or rate differences', indexed],
      ['Total variable income outside investment', variable + indexed],
      ['Change and residual adjustments', gain - loss],
      ['Settlement gain / (loss)', cr(a.outcome)],
      ['Credit impairment / (reversal)', dr(a.loss)],
    ]);
    if (Object.keys(w.credit).length)
      add('Expected credit losses · IFRS 9', [
        ['Opening allowance', -initial(a.ecl)],
        ['Expense / (release)', dr(a.loss)],
        ['Closing allowance', -close(a.ecl)],
      ]);
    if (settled && (w.exposure || w.returned))
      add('Return of asset', [
        ['Expected residual', w.exposure],
        ['Asset received in kind', w.returned],
        ['Guarantee top-up in cash', Math.max(0, s.GRV! - w.returned)],
      ]);
  } else {
    const value = (d: string) => {
      const r = s.rouRows.find((p) => d >= p.start && d <= p.date);
      if (!r) return 0;
      return money(d === r.date ? r.closing : r.opening - (r.depreciation + r.idcExpense) * elapsed(r, d));
    };
    const before = value(prior),
      after = value(date);
    const openingAsset = start ? money(w.carrying) : 0;
    check(
      Math.abs(
        before +
          openingAsset +
          costs -
          dr(a.dep) -
          dr(a.expense) -
          dr(a.impairment) -
          dr(a.valuation) -
          after,
      ) < 0.005,
      'The underlying asset movement does not reconcile.',
    );
    add('Operating lease income · IFRS 16.90', [
      ['Rental income', rent],
      ['Index or rate differences', indexed],
      ['Variable income unrelated to an index or rate', variable],
      ['Total lease income', rent + variable + indexed],
    ]);
    add('Rental balance · positive means accrued', [
      ['Opening accrued / (deferred) rent', initial(a.accrual)],
      ['Income recognised', rent],
      ['Incentive paid', incentives],
      ['Receipts applied', -invoices],
      ['Accrued income / (deferred income)', close(a.accrual)],
    ]);
    add('Leased asset · ' + w.assetClass, [
      ['Opening carrying amount', before],
      [w.transfer ? 'Transfer from finance lease' : 'Asset entering the schedule', openingAsset],
      ['Capitalised direct costs', costs],
      ['Depreciation', -dr(a.dep)],
      ['Direct costs expensed', -dr(a.expense)],
      [
        w.fair ? 'Fair value gain / (loss)' : 'Impairment / reversal',
        w.fair ? cr(a.valuation) : -dr(a.impairment),
      ],
      ['Closing carrying amount', after],
    ]);
  }
  sections.push(maturities(s, date, close(a.investment)));
  const leaseCash = invoices + terminal + variable + indexed - incentives;
  check(
    Math.abs(leaseCash + services - costs - dr(a.cash)) < 0.005,
    'Cash does not reconcile to the journal.',
  );
  add('Cash movements', [
    ['Fixed rent collected', invoices],
    ['Cash at expiry', terminal],
    ['Lease receipts', invoices + terminal],
    ['Variable cash including index changes', variable + indexed],
    ['Incentives paid', -incentives],
    ['Net lease receipts', leaseCash],
    ['Service cash', services],
    ['Direct or selling costs paid', -costs],
    ['Net cash movement', dr(a.cash)],
  ]);
  if (w.flows.some((r) => r.service))
    add('Distinct services · IFRS 15', [
      ['Service revenue', cr(a.service)],
      ['Service receivable / (deferred)', close(a.contract)],
    ]);
  return { date, from, sections, title: s.title };
}
