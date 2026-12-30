import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../lib/workspace';
import { scenarios, scenarioDraft, starter } from '../lib/scenarios';
import { balanceSeries } from '../lib/plot';
import { tables } from '../lib/tables';
import { formatDisplayDate } from '../lib/formatters';
import { calculation, journalGroups, pointOnDate, journalSelection, destinationRow } from '../lib/inspection';
import type { Mode } from '../lib/types';

function example(mode: Mode, key: string) {
  const sample = scenarios.find((x) => x.mode === mode && x.key === key)!;
  return run(mode, scenarioDraft(sample));
}

test('every plotted movement ties to its engine balance and links to the corresponding table row', () => {
  for (const sample of scenarios) {
    const schedule = run(sample.mode, scenarioDraft(sample));
    for (const s of [schedule, ...(schedule.separateLeases ?? [])]) {
      const grid = tables(s);
      const lines = balanceSeries(s);
      assert.ok(lines.length);
      for (const series of lines) {
        for (const [i, point] of series.points.entries()) {
          const context = sample.mode + ' ' + sample.key + ' ' + series.label + ' ' + i;
          const result = calculation(s, series, i, grid);
          assert.ok(result.lines.length, context);
          const sum = result.lines.reduce((total, [, value]) => total + value, 0);
          // A modified opening may start from the prior displayed balance.
          assert.ok(Math.abs(sum - point.value) < 0.011, context);
          assert.doesNotMatch(result.note, /NaN|undefined|Infinity/);
          const table = grid.find((t) => t.title === result.table.table)!;
          const row = destinationRow(table, result.table);
          assert.ok(row >= 0, context);
          if (i && !point.event) {
            assert.equal(row, i - 1, context);
            assert.equal(table.rows[row][0], formatDisplayDate(point.date), context);
          } else if (!i && table.title === 'Initial measurement') {
            assert.ok(Math.abs(Number(table.rows[row][1]) - point.value) < 0.006, context);
          }
        }
      }
    }
  }
});

test('periods partition each book in date order without splitting, repeating or losing entries', () => {
  for (const sample of scenarios) {
    const schedule = run(sample.mode, scenarioDraft(sample));
    for (const s of [schedule, ...(schedule.separateLeases ?? [])]) {
      const lines = balanceSeries(s);
      for (const ledger of [s.journalEntries, s.sale?.buyerJournal ?? []]) {
        for (const series of lines) {
          const groups = series.points.flatMap((_, i) => journalGroups(ledger, series, i));
          assert.deepEqual(
            groups.flatMap((g) => g.lines),
            ledger.filter((e) => e.date <= series.points.at(-1)!.date),
          );
          assert.equal(new Set(groups.map((g) => g.lines[0].group)).size, groups.length);
          for (const group of groups) {
            assert.equal(group.debit, group.credit);
            assert.equal(group.lines[0], ledger[group.first]);
            assert.equal(
              Math.round(group.debit * 100),
              Math.round(group.lines.reduce((sum, e) => sum + (e.debit ?? 0), 0) * 100),
            );
          }
        }
        for (const e of ledger) {
          const target = journalSelection(lines, e, ledger === s.sale?.buyerJournal);
          if (!target) {
            assert.ok(lines.every((a) => a.points.at(-1)!.date < e.date));
            continue;
          }
          const series = lines.find((a) => a.kind === target.kind)!;
          const linked = journalGroups(ledger, series, target.point);
          assert.ok(linked.some((g) => g.lines.includes(e)));
          assert.equal(target.buyer, ledger === s.sale?.buyerJournal);
        }
      }
    }
  }
});

test('commencement, prepayments, interim splits and next-day advances use distinct cutoffs', () => {
  const s = run('lessee', {
    ...scenarioDraft(starter.lessee),
    extraPrepaid: '900',
    prepaymentDate: '2025-11-01',
    reportingDate: '2026-06-30',
  });
  const [liability, asset] = balanceSeries(s);
  const dates = (i: number) => [
    ...new Set(journalGroups(s.journalEntries, liability, i).map((g) => g.lines[0].date)),
  ];
  assert.deepEqual(dates(0), ['2025-11-01', '2026-01-01']);
  assert.deepEqual(dates(1), ['2026-06-30', '2026-12-31']);
  assert.deepEqual(dates(2), ['2027-01-01', '2027-12-31']);
  assert.equal(liability.points[0].value, 17355.37);
  const payments = calculation(s, liability, 0, tables(s)).lines;
  assert.deepEqual(
    payments.map(([date, value]) => [date, value.toFixed(2)]),
    [
      ['01-Jan-2027', '9090.91'],
      ['01-Jan-2028', '8264.46'],
    ],
  );
  assert.equal(asset.points[0].value, 28255.37);
  assert.equal(liability.points[1].value, 19090.91);
  assert.deepEqual(
    calculation(s, liability, 2).lines.map(([label]) => label),
    ['Opening balance', 'Rent applied', 'Interest'],
  );
});

test('termination, replacement leases and continued financing have their own closing points', () => {
  const s = example('saleandleaseback', 'full');
  const series = balanceSeries(s);
  const liability = series.find((a) => a.kind === 'liability')!;
  assert.equal(liability.points.at(-1)?.event, 'Termination');
  assert.equal(liability.points.at(-1)?.value, 0);
  const finalEntry = s.journalEntries.at(-1)!;
  assert.equal(pointOnDate(liability, finalEntry.date), undefined);
  assert.equal(journalSelection(series, finalEntry, false)?.kind, 'financing');
  const lessor = example('lessor', 'replace');
  const [investment] = balanceSeries(lessor);
  assert.equal(investment.points.at(-1)?.event, 'Transfer');
  const { table } = calculation(lessor, investment, investment.points.length - 1);
  assert.equal(table.changeDate, lessor.lessor!.change!.date);
  assert.equal(destinationRow(tables(lessor).find((t) => t.title === 'Changes')!, table), 0);
});

test('a purchase transfers the remaining right of use and excludes later owned-asset postings', () => {
  const s = run('lessee', { ...scenarioDraft(starter.lessee), purchaseOption: '5000', usefulLife: '5' });
  const series = balanceSeries(s);
  const asset = series.find((line) => line.kind === 'asset')!;
  assert.equal(asset.points.length, 4);
  assert.equal(asset.points[3].value, 0);
  assert.equal(calculation(s, asset, 3).lines.at(-1)![1], -s.rouRows[2].closing);
  assert.equal(journalSelection(series, s.journalEntries.at(-1)!, false), undefined);
});

test('buyer asset postings open the buyer book without selecting the seller’s retained asset', () => {
  const s = example('saleandleaseback', 'fair');
  const [entry] = s.sale!.buyerJournal;
  const link = journalSelection(balanceSeries(s), entry, true);
  assert.deepEqual(link, { kind: 'liability', point: 0, group: entry.group, buyer: true });
});

test('revised terms, low-value leases and operating accruals use their own movements', () => {
  const s = example('lessee', 'shorter');
  const [debt, asset] = balanceSeries(s);
  assert.deepEqual(
    calculation(s, debt, 6).lines.map(([label]) => label),
    ['Previous closing balance', 'Liability removed', 'Liability remeasurement', 'Interest', 'Rent applied'],
  );
  assert.ok(calculation(s, asset, 6).lines.some(([label]) => label === 'Asset removed'));
  const exempt = run('lessee', {
    ...scenarioDraft(starter.lessee),
    exemptionType: 'lowvalue',
    extraPrepaid: '600',
  });
  const [expense] = balanceSeries(exempt);
  assert.equal(expense.points[0].value, -600);
  assert.deepEqual(calculation(exempt, expense, 0).table, { table: 'Rent expense', row: 0 });
  const operating = example('lessor', 'stepped');
  const rent = balanceSeries(operating).find((a) => a.kind === 'rent')!;
  assert.deepEqual(calculation(operating, rent, 0).table, { table: 'Rental income', row: 0 });
});
