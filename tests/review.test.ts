import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tableIndex, findRows, findColumn } from '../lib/tableSearch';
import { sampleLeases } from '../lib/reviewExamples';
import { byLease, comparison, prepareDisclosure } from '../lib/disclosures';
import { selectionIssue, filterHistory } from '../lib/history';
import { scenarioDraft, scenarios } from '../lib/scenarios';

test('find in table matches formatted and ISO dates, signed amounts, and multi-word account names', () => {
  const rows = [
    ['31-Dec-2027', 'Interest expense', -23456.7],
    ['31-Jan-2028', 'Liability', 23456.7],
    ['30-Jun-2028', 'Interest expense', 0],
  ];
  const before = JSON.stringify(rows);
  const index = tableIndex({ title: 'Journal entries', headers: ['Date', 'Account', 'Debit'], rows });
  assert.deepEqual(findRows(index, '  2027-12-31    interest '), [0]);
  assert.deepEqual(findRows(index, '31 Jan 2028'), [1]);
  assert.equal(findColumn(index[1], '2028-01-31 23456.70'), 2);
  assert.deepEqual(findRows(index, '2027-02-29'), []);
  assert.deepEqual(findRows(index, '2028-01-01'), []);
  assert.deepEqual(findRows(index, 'expense INTEREST'), [0, 2]);
  assert.deepEqual(findRows(index, '(23,456.70)'), [0]);
  assert.deepEqual(findRows(index, '-23456.70'), [0]);
  assert.deepEqual(findRows(index, '23,456.70'), [0, 1]);
  assert.deepEqual(findRows(index, 'not a match'), []);
  assert.deepEqual(findRows(index, ' '), []);
  assert.equal(JSON.stringify(rows), before);
});

test('example history supports all three calculators and combines without using calculator drafts', () => {
  const before = JSON.stringify(sampleLeases);
  assert.equal(selectionIssue(sampleLeases), '');
  assert.equal(new Set(sampleLeases.map((c) => c.mode)).size, 3);
  assert.equal(filterHistory(sampleLeases, 'VAN-004 usd', 'lessee', 'latest').length, 1);
  assert.equal(filterHistory(sampleLeases, 'warehouse', 'lessor', 'oldest').length, 0);
  const note = prepareDisclosure(sampleLeases, { date: '2027-12-31', compare: true });
  const summary = comparison(note).find((g) => g.title === 'Lessee amounts · IFRS 16.53')!;
  const shares = byLease(note, summary, 'Interest expense');
  assert.equal(shares.length, 3);
  assert.equal(shares.find((r) => r.reference.startsWith('OFF-001'))!.current, 909.09);
  assert.equal(shares.find((r) => r.reference.startsWith('OFF-001'))!.prior, 1735.54);
  for (const g of comparison(note).filter((g) => g.book.startsWith('Buyer'))) {
    for (const [label] of g.rows)
      assert.ok(byLease(note, g, label).every((r) => r.reference.startsWith('WH-003')));
  }
  assert.equal(JSON.stringify(sampleLeases), before);
});

test('every example note line can be traced by book, section, lease and period to the reported cents', () => {
  const sets = [
    sampleLeases,
    ...scenarios.map((s, i) => [{ mode: s.mode, id: String(i), draft: scenarioDraft(s) }]),
  ];
  for (const sources of sets) {
    for (const compare of [true, false]) {
      const note = prepareDisclosure(sources, {
        date: sources[0].draft.reportingDate || '2027-12-31',
        compare,
      });
      for (const g of comparison(note)) {
        for (const [label, current, prior] of g.rows) {
          const shares = byLease(note, g, label);
          assert.ok(shares.length);
          assert.equal(
            shares.reduce((sum, p) => sum + Math.round(p.current * 100), 0),
            Math.round(current * 100),
          );
          assert.equal(
            shares.reduce((sum, p) => sum + Math.round(p.prior * 100), 0),
            Math.round(prior * 100),
          );
        }
      }
    }
  }
});

test('the breakdown keeps a prepayment that only exists in the comparative year', () => {
  const source = sampleLeases[0];
  const draft = { ...source.draft, extraPrepaid: '600', prepaymentDate: '2025-11-01' };
  const note = prepareDisclosure([{ ...source, draft }], { date: '2026-12-31', compare: true });
  const line = comparison(note).find((g) => g.title === 'Before commencement')!;
  const [part] = byLease(note, line, 'Prepaid rent at close');
  assert.equal(part.current, 0);
  assert.equal(part.prior, 600);
});
