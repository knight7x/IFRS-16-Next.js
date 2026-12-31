import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blank, restore, run, type Draft } from '../lib/workspace';
import { scenarios, scenarioDraft, starter, hasTerms, matchesScenario } from '../lib/scenarios';
import { balanceSeries } from '../lib/plot';
import { inputForError } from '../lib/validation';
import type { Mode } from '../lib/types';

test('every example runs with the original identity and plots dated schedule amounts', () => {
  const current = {
    ...blank(),
    currency: 'PKR — Pakistani Rupee',
    leaseReference: 'Asset A',
    entityName: 'Company A',
    reportingDate: '2025-05-31',
    oldDraft: '1',
  };
  assert.equal(scenarios.length, 48);
  for (const sample of scenarios) {
    const draft = scenarioDraft(sample, current);
    assert.equal(draft.entityName, current.entityName);
    assert.equal(draft.leaseReference, current.leaseReference);
    assert.equal(draft.currency, current.currency);
    assert.equal(draft.oldDraft, undefined);
    assert.ok(hasTerms(draft));
    const result = run(sample.mode, draft);
    const series = balanceSeries(result);
    assert.ok(series.length);
    for (const { points } of series) {
      assert.ok(points.length >= 2);
      assert.equal(points[0].date, result.commencementDate);
      for (const [index, p] of points.entries()) {
        assert.ok(Number.isFinite(p.value));
        if (index) assert.ok(p.date >= points[index - 1].date, sample.label);
      }
    }
    if (result.liabilityRows.length) {
      const row = result.liabilityRows[0];
      assert.ok(Math.abs(series[0].points[0].value - row.openingBalance) <= 0.00501);
      assert.ok(Math.abs(series[0].points[1].value - row.closingBalance) <= 0.00501);
      assert.equal(series[0].points.at(-1)?.value, 0);
    }
  }
});
test('search supports standard numbers, multi-word queries and a different calculator', () => {
  const find = (q: string) => scenarios.filter((s) => matchesScenario(s, q)).map((s) => s.key);
  assert.deepEqual(find('IE18'), ['shorter']);
  assert.deepEqual(find('  ie  18 '), ['shorter']);
  assert.deepEqual(find('lessor return'), ['residual']);
  assert.deepEqual(find('not-a-real-example'), []);
  assert.equal(
    find('sale and leaseback').length,
    scenarios.filter((s) => s.mode === 'saleandleaseback').length,
  );
});
test('draft replacement is guarded for partial edits, including reporting dates', () => {
  assert.equal(hasTerms(restore(blank())), false);
  assert.equal(hasTerms({ ...blank(), leaseReference: 'A', entityName: 'Test', currency: 'PKR' }), false);
  for (const k of ['reportingDate', 'leaseTerm', 'rateMode', 'term', 'salePrice'])
    assert.equal(hasTerms({ ...blank(), [k]: '1' }), true);
});
test('termination, transfer to operating and failed sales use distinct chart series', () => {
  for (const [mode, key, event] of [
    ['lessor', 'replace', 'Transfer'],
    ['saleandleaseback', 'full', 'Termination'],
  ] as const) {
    const d = scenarioDraft(scenarios.find((s) => s.mode === mode && s.key === key)!);
    const t = run(mode, d),
      lines = balanceSeries(t);
    assert.equal(lines[0].points.at(-1)?.event, event);
    assert.equal(lines[0].points.at(-1)?.date, t.lessor?.change?.date ?? t.sale?.change?.date);
    if (mode === 'saleandleaseback') {
      assert.equal(lines[1].points.at(-1)?.value, 0);
      assert.equal(lines[2].points.at(-1)?.event, undefined);
    }
  }
  const noSale = scenarios.find((s) => s.key === 'noSale')!;
  assert.deepEqual(
    balanceSeries(run(noSale.mode, scenarioDraft(noSale))).map((t) => t.label),
    ['Financing balance', 'Underlying asset'],
  );
});
test('validation identifies dates, control assessment and invalid numeric fields', () => {
  function issue(mode: Mode, draft: Draft) {
    try {
      run(mode, draft);
    } catch (e) {
      return inputForError(mode, e);
    }
    assert.fail('Expected invalid draft');
  }
  assert.equal(issue('saleandleaseback', blank()), 'saleStatus');
  assert.equal(issue('lessee', blank()), 'commencementDate');
  assert.equal(issue('lessor', blank()), 'commencementDate');
  for (const field of ['ibr', 'leaseTerm', 'leasePayment', 'reportingDate']) {
    assert.equal(issue('lessee', { ...scenarioDraft(starter.lessee), [field]: 'abc' }), field);
  }
});
