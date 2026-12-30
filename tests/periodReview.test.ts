import test from 'node:test';
import assert from 'node:assert/strict';
import { periodReview } from '../lib/periodReview';
import { balanceSeries } from '../lib/plot';
import { tables } from '../lib/tables';
import { scenarios, scenarioDraft, starter } from '../lib/scenarios';
import { run } from '../lib/workspace';

test('Closing breakdown follows the liability and links every posting in the selected period', () => {
  const schedule = run('lessee', scenarioDraft(starter.lessee));
  const line = balanceSeries(schedule)[0];
  const grid = tables(schedule);
  const result = periodReview(schedule, line, 1, grid);
  assert.deepEqual(result, {
    title: 'Closing balance',
    date: '2026-12-31',
    value: 19090.91,
    movements: [
      { label: 'Opening balance', amount: 17355.37 },
      { label: 'Interest', amount: 1735.54 },
    ],
    rounded: false,
    entryCount: 2,
    firstGroup: 2,
  });
  const next = periodReview(schedule, line, 2, grid);
  assert.deepEqual(
    next.movements.map((m) => m.amount),
    [19090.91, -10000, 909.09],
  );
  assert.equal(next.value, 10000);
  assert.equal(next.firstGroup, 4);
  assert.equal(next.entryCount, 3);
});

test('The review uses recorded balances and keeps journal dates separate for every worked schedule', () => {
  let rounded = 0;
  let events = 0;
  for (const sample of scenarios) {
    const main = run(sample.mode, scenarioDraft(sample));
    for (const s of [main, ...(main.separateLeases ?? [])]) {
      const grid = tables(s);
      for (const series of balanceSeries(s)) {
        const table = grid.find((t) => t.title === series.table)!;
        assert.ok(table.headers.includes('Closing'));
        for (const [index, point] of series.points.entries()) {
          const review = periodReview(s, series, index, grid);
          const start = series.points[index - 1]?.date;
          const entries = s.journalEntries.filter(
            (entry) => (!start || entry.date > start) && entry.date <= point.date,
          );
          assert.equal(review.firstGroup, entries[0]?.group);
          assert.equal(review.entryCount, new Set(entries.map((entry) => entry.group)).size);
          assert.equal(review.value, point.value);
          assert.equal(review.date, point.date);
          const sum = review.movements.reduce((n, item) => n + item.amount, 0);
          assert.equal(review.rounded, Math.abs(sum - review.value) > 0.005);
          if (review.rounded) rounded++;
          if (point.event) {
            events++;
            assert.equal(review.value, 0);
            assert.equal(review.title, 'Balance after ' + point.event.toLowerCase());
          } else assert.equal(review.title, index ? 'Closing balance' : 'Opening balance');
        }
      }
    }
  }
  assert.ok(rounded > 0);
  assert.ok(events > 0);
});

test('No invented journal link for a period with no postings', () => {
  const s = run('lessee', scenarioDraft(starter.lessee));
  const empty = periodReview({ ...s, journalEntries: [] }, balanceSeries(s)[0], 1, tables(s));
  assert.equal(empty.firstGroup, undefined);
  assert.equal(empty.entryCount, 0);
});

test('An exercised purchase distinguishes the ROU balance from the asset transferred to ownership', () => {
  const s = run('lessee', { ...scenarioDraft(starter.lessee), purchaseOption: '5000', usefulLife: '5' });
  const asset = balanceSeries(s).find((line) => line.kind === 'asset')!;
  const result = periodReview(s, asset, s.n, tables(s));
  assert.ok(s.rouRows[s.n - 1].closing > 0);
  assert.equal(result.title, 'ROU balance after transfer');
  assert.equal(result.value, 0);
  assert.equal(result.movements.at(-1)?.label, 'Transferred to owned asset');
});
