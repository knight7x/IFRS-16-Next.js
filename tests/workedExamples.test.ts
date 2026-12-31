import test from 'node:test';
import assert from 'node:assert/strict';
import { directory, examplePath, findExample } from '../lib/examples/directory';
import { matchExamples } from '../lib/examples/search';
import { workExample } from '../lib/examples/workings';
import { formatNumber } from '../lib/formatters';
import { linkedScenario, scenarios } from '../lib/scenarios';
import { validationReport } from '../lib/validationReport';

test('each calculator preset has its own discoverable example and two related cases', () => {
  assert.equal(directory.length, 48);
  assert.equal(directory.length, scenarios.length);
  for (const key of ['title', 'slug', 'question'] as const) {
    assert.equal(new Set(directory.map((item) => item[key])).size, directory.length, key);
  }
  assert.equal(findExample('missing-example'), undefined);
  for (const item of directory) {
    assert.equal(findExample(item.slug), item);
    assert.match(examplePath(item), /^\/examples\/[a-z0-9]+(-[a-z0-9]+)*$/);
    const { href, guide } = workExample(item);
    const linked = linkedScenario(new URL(href, 'https://example.org').searchParams);
    assert.equal(linked?.mode, item.mode);
    assert.equal(linked?.key, item.key);
    assert.equal(new Set([item, ...guide.related]).size, 3);
  }
});

test('each worked answer has valid calculations, balanced journals on the selected date and a reconciling schedule', () => {
  let entries = 0,
    periods = 0;
  for (const item of directory) {
    const { steps, date, journal, schedule } = workExample(item);
    assert.equal(steps.length, 3);
    assert.ok(steps.every(([label, amount, text]) => label && Number.isFinite(amount) && text));
    assert.ok(journal.length && schedule.rows.length);
    for (const group of journal) {
      entries++;
      assert.ok(group.every((row) => row.date === date && row.group === group[0].group));
      const sum = (side: 'debit' | 'credit') =>
        group.reduce((n, r) => n + Math.round((r[side] ?? 0) * 100), 0);
      assert.equal(sum('debit'), sum('credit'), item.slug);
    }
    for (const row of schedule.rows) {
      periods++;
      const [opening, income, cash, closing] = row.values;
      assert.ok(Math.abs(opening + income - cash - closing) < 0.005, item.slug);
    }
  }
  assert.equal(entries, 98);
  assert.equal(periods, 320);
});

test('comparison links are only displayed for the matching published case', () => {
  const report = validationReport();
  assert.equal(directory.filter((item) => item.comparison).length, 14);
  assert.deepEqual(
    report.examples.map((e) => e.path),
    directory.map(examplePath),
  );
  for (const row of report.comparisons) {
    const item = directory.find((d) => d.comparison?.id === row.id);
    assert.ok(item);
    assert.equal(row.path, examplePath(item));
    assert.equal(item.comparison?.label, row.reference);
    assert.equal(workExample(item).differences, row.differences);
    assert.equal(item.key, row.key);
    assert.equal(item.mode, row.mode);
  }
});

test('search supports long accounting queries and opens the right headline amounts', () => {
  for (const [query, slug, answer] of [
    ['IFRS 16 scope decrease modification calculator', 'lease-modification-decrease-in-scope', '13,308.01'],
    ['IFRS 16 sale and leaseback below market terms example', 'sale-and-leaseback-below-market', '13,026.30'],
    [
      'IFRS 16 lessor manufacturer dealer calculator',
      'manufacturer-dealer-lessor-selling-profit',
      '18,736.29',
    ],
    [
      'IFRS 16 dismantling provision journal entries',
      'dismantling-restoration-provision-journal-entries',
      '29,855.37',
    ],
    ['IE 18', 'lease-modification-shorter-term-more-space', '6,733.44'],
    ['lease payments in advance', 'lease-payments-in-advance', '17,355.37'],
  ]) {
    const item = matchExamples(directory, query, 'all').find((d) => d.slug === slug);
    assert.ok(item, query);
    assert.equal(formatNumber(workExample(item).highlight[1]), answer);
  }
});

test('references and accounting filters work independently of punctuation and case', () => {
  for (const [area, total] of [
    ['lessee', 13],
    ['lessor', 19],
    ['saleandleaseback', 16],
  ] as const) {
    assert.equal(matchExamples(directory, '', area).length, total);
  }
  for (const query of ['ie18', 'IE 18', 'Illustrative Example 18']) {
    assert.deepEqual(
      matchExamples(directory, query, 'all').map((c) => c.key),
      ['shorter'],
    );
  }
  assert.equal(matchExamples(directory, 'ie 25', 'saleandleaseback').length, 2);
  assert.equal(matchExamples(directory, 'CPI', 'lessee').length, 1);
  assert.equal(matchExamples(directory, 'IFRS 16 lessor examples', 'all').length, 19);
  assert.ok(matchExamples(directory, 'rent free period journal entry', 'all').some((i) => i.key === 'step'));
  assert.ok(matchExamples(directory, 'lease payment in arrears', 'all').length);
  assert.equal(matchExamples(directory, 'IFRS 16 illustrative examples', 'all').length, 11);
  assert.equal(matchExamples(directory, 'IE14', 'lessor').length, 0);
  assert.equal(matchExamples(directory, 'missing search phrase', 'all').length, 0);
});
