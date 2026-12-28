import { saleReport } from './saleReport';
import { lessorReport } from './lessorReport';
import { elapsed, openingDate, lesseeJournal } from './lesseeJournal';
import type { AmortizationRow, Period, Schedule } from './types';
import { annualStart, check, days, months, sum, validDate } from './schedule';

export interface ReportSection {
  title: string;
  items: [string, number][];
}
export type Report = { title: string; sections: ReportSection[]; from: string; date: string };

const inPeriod = (date: string, from: string, to: string) => date >= from && date <= to;
const fraction = (row: Period, date: string) =>
  date < row.start
    ? 0
    : date >= row.date
      ? 1
      : (Date.parse(date) - Date.parse(row.start) + 86400000) /
        (Date.parse(row.date) - Date.parse(row.start) + 86400000);

function balanceAt(rows: AmortizationRow[], date: string, from: string, urv = 0) {
  const horizon = months(date, 12);
  let balance = 0,
    current = 0,
    expense = 0,
    paid = 0,
    futureInterest = 0;
  const flows: [string, number][] = [];
  const previous = days(from, -1);
  for (const row of rows) {
    const progress = fraction(row, date);
    expense += row.interest * (progress - fraction(row, previous));
    if (inPeriod(row.paymentDate, from, date)) paid += row.payment + row.upfront;
    if (inPeriod(row.date, from, date)) paid += row.terminal - (row.terminal ? urv : 0);
    if (inPeriod(date, row.start, row.date)) {
      balance =
        date === row.date
          ? row.closingBalance
          : row.openingBalance + row.interest * progress - (row.paymentDate <= date ? row.payment : 0);
    }
    if (row.date <= date) continue;
    // Allocate only interest accruing after the cut-off, through the next settlement.
    if (row.paymentDate === row.date) futureInterest += row.interest * (1 - progress);
    if (row.paymentDate > date && row.payment) {
      flows.push([row.paymentDate, row.payment]);
      if (row.paymentDate <= horizon) {
        current += row.payment - futureInterest;
        futureInterest = 0;
      }
    }
    if (row.paymentDate !== row.date) futureInterest += row.interest * (1 - progress);
    if (row.terminal) {
      flows.push([row.date, row.terminal - urv]);
      if (row.date <= horizon) current += row.terminal - futureInterest;
    }
  }
  current = Math.max(0, Math.min(balance, current));
  return { balance, current, nonCurrent: balance - current, expense, paid, flows };
}

function maturity(flows: [string, number][], date: string, carrying?: number, residual = 0): ReportSection {
  const ends = Array.from({ length: 5 }, (_, i) => months(date, 12 * (i + 1)));
  const bands = [0, 0, 0, 0, 0, 0];
  for (const [due, amount] of flows) {
    const i = ends.findIndex((end) => due <= end);
    bands[i < 0 ? 5 : i] += amount;
  }
  const total = sum(bands);
  const items: [string, number][] = [
    'Within one year',
    'One to two years',
    'Two to three years',
    'Three to four years',
    'Four to five years',
    'After five years',
  ].map((label, i) => [label, bands[i]]);
  items.push(['Undiscounted payments', total]);
  if (residual) items.push(['Unguaranteed residual', residual]);
  if (carrying !== undefined) {
    items.push(['Less future finance charges', carrying - total - residual], ['Carrying amount', carrying]);
  }
  return { title: 'Contractual maturities', items };
}

// A rolling annual extract. Use calendar anniversaries and allocate only
// partial periods by actual days. No future modification is applied early.
export function report(s: Schedule, date: string): Report {
  validDate(date);
  check(date >= s.commencementDate, 'The reporting date is before commencement.');
  if (s.work) return lesseeReport(s, date);
  if (s.sale) return saleReport(s, date);
  if (s.lessor) return lessorReport(s, date);
  const from = annualStart(date);
  const prior = days(from, -1);
  const sections: ReportSection[] = [];
  const add = (title: string, ...items: [string, number][]) => sections.push({ title, items });
  const mod = s.modData && date >= s.modData.date ? s.modData : undefined;
  const rows = !mod && s.modData ? s.modData.originalRows : s.liabilityRows;
  const assetRows = !mod && s.modData ? s.modData.originalROU : s.rouRows;
  const operating = s.classification === 'operating';
  if (operating)
    check(
      date <= assetRows[assetRows.length - 1].date,
      'Use a reporting date within the operating lease. Depreciation after expiry needs a separate asset schedule.',
    );
  const finance = s.classification === 'finance';
  const atStart = s.commencementDate >= from;
  const modThisYear = mod && mod.date >= from;
  if (rows.length) {
    const result = balanceAt(rows, date, from, s.URV);
    const label = finance ? 'Net investment' : 'Lease liability';
    add(label, ['Current', result.current], ['Non-current', result.nonCurrent], [label, result.balance]);
    const flows: [string, number][] = [
      [finance ? 'Finance income' : 'Interest expense', result.expense],
      [finance ? 'Lease receipts' : 'Lease payments including advances', result.paid],
    ];
    if (!finance && atStart && s.incentives) flows.push(['Incentives received', s.incentives]);
    if (modThisYear && mod) flows.push(['Change gain / (loss)', mod.gainLoss], ['Penalty paid', mod.penalty]);
    if (atStart && s.profitLoss !== undefined) flows.push(['Gain / (loss) on sale', s.profitLoss]);
    if (atStart && s.dealerProfit !== undefined) flows.push(['Selling profit', s.dealerProfit]);
    add('Income, expenses and cash flows', ...flows);
    const residual = (rows.at(-1)?.date ?? '') > date ? s.URV : 0;
    sections.push(maturity(result.flows, date, result.balance, residual));
  }
  if (s.financingRows) {
    const b = balanceAt(s.financingRows, date, from);
    add(
      'Separate financing',
      ['Current financing', b.current],
      ['Non-current financing', b.nonCurrent],
      ['Financial liability', b.balance],
      ['Financing interest', b.expense],
      ['Repayments', b.paid],
    );
    sections.push({ ...maturity(b.flows, date, b.balance), title: 'Financing maturities' });
  }
  if (s.rentalRows) {
    let balance = 0,
      income = 0,
      cash = 0,
      incentive = 0;
    const future: [string, number][] = [];
    for (const row of s.rentalRows) {
      income += row.income * (fraction(row, date) - fraction(row, prior));
      if (inPeriod(row.paymentDate, from, date)) cash += row.cash;
      if (inPeriod(row.start, from, date)) incentive += row.incentive;
      if (row.paymentDate > date) future.push([row.paymentDate, row.cash]);
      if (inPeriod(date, row.start, row.date)) {
        balance =
          row.opening +
          row.incentive +
          row.income * fraction(row, date) -
          (date >= row.paymentDate ? row.cash : 0);
      }
    }
    add(
      operating ? 'Operating lease' : 'Recognition exemption',
      [operating ? 'Rental income' : 'Rent expense', income],
      [operating ? 'Rent received' : 'Rent paid', cash],
      [operating ? 'Incentive paid' : 'Incentive received', incentive],
      [operating ? 'Accrued income / (deferred income)' : 'Accrued rent / (prepayment)', balance],
    );
    sections.push(maturity(future, date));
  }
  if (assetRows.length) {
    const initialCost = assetRows[0].opening;
    const changed = mod ? mod.newROU - mod.oldROU : 0;
    const accumulated = (asOf: string, idc = false) =>
      sum(assetRows.map((r) => fraction(r, asOf) * (idc ? r.idcExpense : r.depreciation)));
    const opening = atStart
      ? 0
      : initialCost - accumulated(prior) - accumulated(prior, true) + (modThisYear ? 0 : changed);
    const dep = accumulated(date) - accumulated(prior);
    const costs = accumulated(date, true) - accumulated(prior, true);
    const closing = initialCost + changed - accumulated(date) - accumulated(date, true);
    add(
      operating ? 'Underlying asset' : 'Right-of-use asset',
      ['Opening carrying amount', opening],
      ['Additions', atStart ? initialCost : 0],
      ['Modification adjustment', modThisYear ? changed : 0],
      ['Depreciation', -dep],
      ...(operating ? [['Direct costs expensed', -costs] as [string, number]] : []),
      ['Closing carrying amount', closing],
    );
  }
  return { date, from, title: s.title, sections };
}
function lesseeReport(s: Schedule, date: string): Report {
  const w = s.work!;
  const from = openingDate(s, date);
  check(from <= date, 'Choose a reporting start on or before the reporting date.');
  const prior = days(from, -1);
  const during = (d: string) => inPeriod(d, from, date);
  const portion = (r: Period) => elapsed(r, date) - elapsed(r, prior);
  const sections: ReportSection[] = [];
  const add = (title: string, ...items: [string, number][]) => sections.push({ title, items });
  // Use the same split postings as the journal. Rounding an independently
  // prorated charge can differ by a cent at either reporting boundary.
  const ledger = date === w.reportDate ? s.journalEntries : lesseeJournal(s, date);
  const posted = new Map<string, number>();
  for (const line of ledger) {
    if (!during(line.date)) continue;
    const cents = Math.round(((line.debit || 0) - (line.credit || 0)) * 100);
    posted.set(line.account, (posted.get(line.account) || 0) + cents);
  }
  const dr = (account: string) => (posted.get(account) || 0) / 100;
  const start = during(s.commencementDate);
  if (w.model === 'fair' && date <= s.rouRows.at(-1)!.date)
    check(
      s.rouRows.some((r) => r.date === date && r.assessed),
      'A reporting-date IAS 40 fair value is required.',
    );
  const changes = w.changes.filter((c) => during(c.date));
  // Use the forecast in force on each cut-off. A future modification must
  // never enter an earlier maturity analysis or an opening carrying amount.
  const at = (day: string) => w.changes.find((c) => c.date > day)?.originalRows ?? s.liabilityRows;
  const extra = during(w.prepaymentDate) ? w.upfrontExtra : 0;
  const received = start ? s.incentives || 0 : 0;
  const rows = s.rentalRows ?? s.liabilityRows;
  const variable = dr('Variable lease expense');
  const sublet = -dr('Sublease income');
  const fees = dr('Service expense');
  const serviceCash = sum(rows.map((r, i) => (during(r.paymentDate) ? w.services[i] || 0 : 0)));
  const variableCash = w.payable ? 0 : variable;
  const penalty = sum(changes.map((c) => c.penalty));
  let cash = 0,
    interestPaid = 0,
    principal = 0;
  if (s.rentalRows) {
    const rent = s.rentalRows;
    const expense = dr('Rent expense');
    cash = sum(rent.map((r) => (during(r.paymentDate) ? r.cash : 0)));
    const thisPeriod = rent.find((r) => inPeriod(date, r.start, r.date));
    const balance = thisPeriod
      ? thisPeriod.opening +
        thisPeriod.incentive +
        thisPeriod.income * elapsed(thisPeriod, date) -
        (thisPeriod.paymentDate <= date ? thisPeriod.cash : 0)
      : 0;
    add(
      w.exemption + ' exemption',
      ['Rent expense', expense],
      ['Rent paid', cash + extra],
      ['Incentive received', received],
      ['Accrued rent / (prepayment)', balance],
      ['Remaining fixed commitments', sum(rent.map((r) => (r.paymentDate > date ? r.cash : 0)))],
    );
  } else {
    const b = balanceAt(at(date), date, from);
    const open = start ? 0 : balanceAt(at(prior), prior, from).balance;
    const change = sum(changes.map((c) => c.beforeRent! - c.oldLiability));
    const payments = b.paid - (start ? s.upfront : 0);
    cash = b.paid;
    check(
      Math.abs(open + (start ? s.PV : 0) + b.expense + change - payments - b.balance) < 0.02,
      'The liability movement does not reconcile. Check the period.',
    );
    add(
      'Lease liability',
      ['Current', b.current],
      ['Non-current', b.nonCurrent],
      ['Lease liability', b.balance],
    );
    add(
      'Liability movements',
      ['Opening lease liability', open],
      ['New liabilities', start ? s.PV : 0],
      ['Interest expense', dr('Lease interest expense')],
      ['Remeasurements and terminations', change],
      ['Payments against liability', -payments],
      ['Closing lease liability', b.balance],
    );
    sections.push(maturity(b.flows, date, b.balance));
    // Allocate cash against accrued finance charges first. Unpaid interest
    // rolls forward during payment holidays and is reduced on surrender.
    let unpaid = 0;
    const settle = (day: string, value: number) => {
      const paid = Math.min(Math.max(0, value), unpaid);
      unpaid -= paid;
      if (during(day)) interestPaid += paid;
    };
    for (const r of s.liabilityRows) {
      if (r.start > date) break;
      const c = w.changes.find((v) => v.date === r.start);
      if (c) unpaid = Math.max(0, Math.min(c.beforeRent!, unpaid * (1 - c.scope)));
      if (r.paymentDate === r.start) settle(r.start, r.payment + (c ? r.upfront : 0));
      if (r.date > date) break;
      unpaid += r.interest;
      if (r.paymentDate !== r.start) settle(r.date, r.payment);
      settle(r.date, r.terminal);
    }
    principal = payments - interestPaid;
    const asset = s.rouRows.filter((r) => !r.postPurchase);
    const transfer = w.purchases ? asset.find((r) => r.period === s.n) : undefined;
    const valueAt = (day: string) => {
      const r = asset.find((r) => inPeriod(day, r.start, r.date));
      if (!r || (transfer && day >= transfer.date)) return 0;
      return day === r.date ? r.closing : r.opening - r.depreciation * elapsed(r, day);
    };
    const depreciation = sum(asset.map((r) => r.depreciation * portion(r)));
    const movements = sum(changes.map((c) => c.newROU - c.oldROU));
    const recognised = sum(asset.map((r) => (during(r.date) ? r.adjustment || 0 : 0)));
    const moved = transfer && during(transfer.date) ? transfer.closing : 0;
    const close = valueAt(date);
    check(
      Math.abs(
        valueAt(prior) + (start ? s.ROUAsset : 0) + movements - depreciation + recognised - moved - close,
      ) < 0.02,
      'The asset movement does not reconcile. Check the remaining useful life.',
    );
    add(
      'Right-of-use asset · ' + w.assetClass,
      ['Opening carrying amount', valueAt(prior)],
      ['Additions', start ? s.ROUAsset : 0],
      ['Modification adjustment', movements],
      ['Depreciation', -dr('ROU depreciation expense')],
      ['Impairment or valuation change', recognised],
      ['Transfer to owned asset', -moved],
      ['Closing carrying amount', close],
    );
    if (transfer && date >= transfer.date) {
      const after = s.rouRows.filter((r) => r.postPurchase);
      add(
        'Owned asset',
        ['Depreciation after transfer', dr('Owned asset depreciation')],
        [
          'Carrying amount of owned asset',
          transfer.closing +
            sum(
              after.map(
                (r) => (date >= r.date ? (r.adjustment ?? 0) : 0) - elapsed(r, date) * r.depreciation,
              ),
            ),
        ],
      );
    }
    add(
      'Other income and expenses',
      ['Change gain / (loss)', -dr('Termination gain / loss') - dr('Remeasurement gain')],
      [
        'Asset valuation gain / (loss)',
        -dr('Impairment loss / reversal') - dr('Fair value gain / loss') - dr('Revaluation gain / loss'),
      ],
      ['Revaluation in OCI', -dr('Revaluation surplus (OCI)')],
    );
    if (w.provision.length) {
      const current = w.provision.find((r) => inPeriod(date, r.start, r.date));
      const liability = current
        ? current.date === date
          ? current.closing
          : current.opening + elapsed(current, date) * current.interest
        : w.provision.at(-1)!.closing;
      add(
        'Restoration obligation',
        ['Finance cost', dr('Restoration finance cost')],
        ['Settlement paid', sum(w.provision.map((r) => (during(r.date) ? r.settled : 0)))],
        ['Closing provision', liability],
      );
    }
  }
  const cf: [string, number][] = [];
  if (!s.rentalRows)
    cf.push(
      ['Principal paid · financing', principal],
      ['Interest paid · apply IAS 7', interestPaid],
      ['First rent paid at commencement', start ? s.upfront : 0],
    );
  else cf.push(['Exempt rent paid · operating', cash]);
  cf.push(
    ['Other prepaid rent paid', extra],
    ['Penalty paid', penalty],
    ['Variable rent paid · operating', variableCash],
    ['Lease payments including advances', cash + extra],
    ['Incentives received', received],
    ['Net lease cash outflow', cash + extra + penalty + variableCash - received],
  );
  add('Cash flows · IFRS 16.50 and 53', ...cf);
  add(
    'Additional amounts',
    ['Variable lease expense', variable],
    ['Operating sublease income', sublet],
    ['Separate service expense', fees],
    ['Service cash paid', serviceCash],
  );
  return { date, from, title: s.title, sections };
}
