import test from 'node:test';
import assert from 'node:assert/strict';
import { metricSource } from '../lib/dashboard';
import { money } from '../lib/lesseeJournal';
import { balanceSeries } from '../lib/plot';
import { previewMetrics } from '../lib/preview';
import { scenarios, scenarioDraft, starter } from '../lib/scenarios';
import { tables, labels } from '../lib/tables';
import type { Schedule } from '../lib/types';
import { run } from '../lib/workspace';

function checkCards(schedule: Schedule) {
  const grid = tables(schedule);
  const series = balanceSeries(schedule);
  const metrics = previewMetrics(schedule);
  assert.equal(metrics.length, 4);
  for (const [key, value] of metrics) {
    assert.ok(labels[key], key);
    const detail = metricSource(schedule, key, series);
    if ('selection' in detail) {
      const line = series.find((item) => item.kind === detail.selection.kind);
      assert.ok(line, key);
      assert.equal(detail.selection.point, 0);
      assert.equal(line.points[0].value, money(value));
      assert.ok(
        grid.some((t) => t.title === line.table),
        line.table,
      );
    } else {
      assert.ok(
        grid.some((t) => t.title === detail.table),
        detail.table,
      );
      assert.ok(detail.lines.length, key);
      const sum = detail.lines.reduce((total, [, amount]) => total + amount, 0);
      assert.ok(Math.abs(sum - value) < 0.005, key + ' breakdown ' + sum + ' versus ' + value);
    }
  }
}

test('Each worked example has four cards linked to matching balances or reconciling schedule amounts', () => {
  for (const sample of scenarios) checkCards(run(sample.mode, scenarioDraft(sample)));
});

test('Exempt lease cards lead with rent and link to expense rather than a liability balance', () => {
  for (const exemptionType of ['lowvalue', 'shortterm']) {
    const s = run('lessee', { ...scenarioDraft(starter.lessee), leaseTerm: '1', exemptionType });
    checkCards(s);
    assert.equal(previewMetrics(s)[0][0], 'exemptExpense');
    const source = metricSource(s, 'initialLiability', balanceSeries(s));
    assert.ok('table' in source && source.table === 'Rent expense');
  }
});

test('Advance rent appears in cash payments and not in the opening liability', () => {
  const s = run('lessee', scenarioDraft(starter.lessee));
  const source = metricSource(s, 'totalPayments', balanceSeries(s));
  assert.ok('lines' in source);
  assert.deepEqual(
    source.lines.map(([, v]) => v),
    [20000, 10000],
  );
  assert.equal(source.table, 'Cash flows');
  assert.equal(money(s.kpis.initialLiability), 17355.37);
  assert.equal(money(s.kpis.totalInterest), 2644.63);
});
