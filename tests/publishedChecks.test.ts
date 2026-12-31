import test from 'node:test';
import assert from 'node:assert/strict';
import { compareExample, publishedChecks } from '../lib/publishedChecks';
import { linkedScenario, scenarioDraft } from '../lib/scenarios';
import { run } from '../lib/workspace';

// Independent cash-flow sums keep the reference comparisons separate from the engine.
const pv = (payment: number, years: number, rate: number) =>
  Array.from({ length: years }, (_, i) => payment / (1 + rate) ** (i + 1)).reduce((a, b) => a + b, 0);

for (const item of publishedChecks) {
  test(item.source + ' agrees with the cited table, cash flows and modification journal', () => {
    const sample = linkedScenario(new URLSearchParams({ tab: 'lessee', example: item.key }));
    assert.ok(sample);
    const draft = scenarioDraft(sample);
    const result = run(sample.mode, draft);
    const short = item.key === 'shorter';
    const rate = short ? 0.06 : 0.07;
    const asset = pv(100000, 10, rate) * (short ? 0.5 : 0.4);
    const removedLiability = short ? 100000 / 1.06 ** 4 + 100000 / 1.06 ** 5 : 0.25 * pv(100000, 4, rate);
    const removedAsset = asset * (short ? 2 / 5 : 0.25);
    const expected = {
      removedLiability,
      removedAsset,
      gainLoss: removedLiability - removedAsset,
      newLiability: short ? pv(150000, 3, 0.07) : pv(75000, 4, 0.08),
    };
    const rows = compareExample(item);
    assert.equal(rows.length, 4);
    for (const row of rows) {
      assert.ok(Math.abs(row.value - expected[row.key]) < 1e-6, row.label);
      assert.equal(row.matches, true, row.label);
      assert.equal(row.published, Math.round(expected[row.key]));
    }
    const entry = result.journalEntries.find((j) => j.account === 'Termination gain / loss');
    assert.equal(entry?.date, short ? '2031-01-01' : '2032-01-01');
    assert.equal(entry?.credit, short ? 6733.44 : 14444.47);
    assert.equal(entry?.credit, Number(expected.gainLoss.toFixed(2)));
    const group = result.journalEntries.filter((j) => j.group === entry?.group);
    const cents = group.reduce(
      (n, j) => n + Math.round(100 * (j.debit ?? 0)) - Math.round(100 * (j.credit ?? 0)),
      0,
    );
    assert.equal(cents, 0);
  });
}

test('links accept only matching calculator examples and ignore arbitrary input values', () => {
  for (const url of [
    'tab=lessee',
    'example=shorter',
    'tab=lessor&example=shorter',
    'tab=lessee&example=constructor',
    'tab=history&example=shorter',
  ]) {
    assert.equal(linkedScenario(new URLSearchParams(url)), undefined);
  }
  const sample = linkedScenario(new URLSearchParams('tab=lessee&example=quarterSpace&ibr=0&leasePayment=1'));
  assert.ok(sample);
  const draft = scenarioDraft(sample);
  assert.equal(draft.ibr, '7');
  assert.equal(draft.leasePayment, '100000');
});
