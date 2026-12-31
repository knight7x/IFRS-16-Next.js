import { benchmarks } from './benchmarks';
import { scenarios, scenarioDraft, type Scenario } from './scenarios';
import { run } from './workspace';
import type { AmortizationRow, JournalEntry, RentalRow, Schedule } from './types';

function presetId({ mode, key }: Pick<Scenario, 'mode' | 'key'>) {
  return mode + '-' + key;
}

const cents = (value: number) => Math.round(value * 100);
const withinCent = (difference: number) => Number.isFinite(difference) && Math.abs(difference) < 0.005;

// Each book has its own group numbering. Never offset an error in one entry,
// separate lease or buyer journal against another.
export function checkSchedule(root: Schedule) {
  let entries = 0;
  let rows = 0;
  const issues: string[] = [];

  function journal(book: JournalEntry[], title: string) {
    const groups = new Map<number, { date: string; debit: number; credit: number }>();
    if (!book.length) issues.push(title + ' has no entries.');
    for (const line of book) {
      const { group, date, account } = line;
      const debit = line.debit ?? 0;
      const credit = line.credit ?? 0;
      const current = groups.get(group) ?? { date, debit: 0, credit: 0 };
      if (
        !date ||
        current.date !== date ||
        !account ||
        !Number.isInteger(group) ||
        ![debit, credit].every((n) => Number.isFinite(n) && n >= 0) ||
        debit > 0 === credit > 0
      )
        issues.push(title + ' has an invalid posting in entry ' + group + '.');
      current.debit += cents(debit);
      current.credit += cents(credit);
      groups.set(group, current);
    }
    for (const [id, totals] of groups) {
      entries++;
      if (totals.debit !== totals.credit || !totals.debit || !Number.isSafeInteger(totals.debit)) {
        issues.push(title + ' entry ' + id + ' does not balance.');
      }
    }
  }

  function flow(list: AmortizationRow[] | RentalRow[] | undefined, name: string, end = 0) {
    if (!list?.length) return;
    for (const row of list) {
      rows++;
      const gap =
        'openingBalance' in row
          ? row.openingBalance + row.interest - row.payment - row.terminal - row.closingBalance
          : row.opening + row.income + row.incentive - row.cash - row.closing;
      if (!withinCent(gap)) issues.push(name + ' does not reconcile in period ' + row.period + '.');
    }
    const last = list[list.length - 1];
    const closing = 'closingBalance' in last ? last.closingBalance : last.closing;
    if (!withinCent(closing - end)) issues.push(name + ' has an unexpected closing balance.');
  }

  function check(s: Schedule, name: string) {
    const before = rows;
    journal(s.journalEntries, name);
    if (s.sale && s.sale.buyer !== 'none') journal(s.sale.buyerJournal, 'Buyer journal');
    // These two events end a schedule before the next scheduled payment.
    // Check the closing balance against the amount transferred or removed.
    const transfer = s.lessor?.change?.kind === 'convert';
    const closed = s.sale?.change?.kind === 'full';
    const end = transfer ? s.separateLeases?.[0]?.assetCost : closed ? s.sale?.change?.removedDebt : 0;
    if (end === undefined) issues.push(name + ' has no matching transfer or removal.');
    flow(s.liabilityRows, name, end);
    flow(s.financingRows, 'Financing');
    flow(s.rentalRows, 'Rental income');
    flow(s.sale?.buyerInvestment, 'Buyer investment');
    flow(s.sale?.buyerRent, 'Buyer rental income');
    if (rows === before) issues.push(name + ' has no payment or rental rows.');
    for (const other of s.separateLeases ?? []) check(other, 'Separate lease');
  }
  check(root, 'Primary schedule');
  return { entries, rows, issues };
}

// Run against the same presets as the calculator, once per static site build.
// Only the public results reach the client. No user drafts or history are read.
export function validationReport() {
  const schedules = new Map<string, Schedule>();
  const examples = scenarios.map((sample) => {
    const schedule = run(sample.mode, scenarioDraft(sample));
    const id = presetId(sample);
    schedules.set(id, schedule);
    return { ...sample, id, ...checkSchedule(schedule) };
  });
  const comparisons = benchmarks.map(({ read, ...source }) => {
    const schedule = schedules.get(presetId(source));
    if (!schedule) throw new Error('No calculator preset for ' + source.id);
    const readings = read(schedule).map(([label, published, actual]) => {
      if (actual === undefined || !Number.isFinite(actual) || !Number.isSafeInteger(published)) {
        throw new Error('Missing or invalid amount for ' + source.id + ' / ' + label);
      }
      // Compare full precision with the source's whole units, independently
      // of the two decimal places that will be printed in the browser.
      return { label, published, actual, difference: Math.round(actual) - published };
    });
    return { ...source, readings, differences: readings.filter((r) => r.difference !== 0).length };
  });
  return {
    comparisons,
    examples,
    figures: comparisons.reduce((sum, item) => sum + item.readings.length, 0),
    differences: comparisons.reduce((sum, item) => sum + item.differences, 0),
    rows: examples.reduce((sum, item) => sum + item.rows, 0),
    entries: examples.reduce((sum, item) => sum + item.entries, 0),
    flagged: examples.filter((sample) => sample.issues.length > 0).length,
  };
}

export type ValidationReport = ReturnType<typeof validationReport>;
