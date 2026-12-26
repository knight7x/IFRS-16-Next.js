import type { AmortizationRow, Period, Schedule } from './types';
import { check, days, months, sum, validDate } from './schedule';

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
  const from = days(months(date, -12), 1);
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
