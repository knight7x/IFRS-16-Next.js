import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { prepareDisclosure, comparison } from '../lib/disclosures';
import { disclosureWorkbook } from '../lib/disclosureExport';
import { savedSource, filterHistory, wouldReplace, selectionIssue, type Source } from '../lib/history';
import { annualStart, priorYearEnd } from '../lib/schedule';
import { run, example, blank, type Draft } from '../lib/workspace';
import { money } from '../lib/lesseeJournal';
import { examples, lesseeExample } from '../lib/lesseeExamples';
import { lessorExamples, lessorExample } from '../lib/lessorExamples';
import { saleExamples, saleExample } from '../lib/saleExamples';
import type { Mode } from '../lib/types';

function source(mode: Mode, key: string, patch: Draft = {}, id = '1'): Source {
  const pick = mode === 'lessee' ? lesseeExample : mode === 'lessor' ? lessorExample : saleExample;
  return {
    mode,
    id,
    draft: { ...example(mode, blank()), ...pick(key), entityName: 'Textiles Ltd', ...patch },
  };
}
const cut = { date: '2027-12-31', compare: true };
const lease = source('lessee', 'basic', { assetClass: 'Offices' });
const line = (note: ReturnType<typeof prepareDisclosure>, title: string, label: string) => {
  const row = comparison(note)
    .find((g) => g.title === title)
    ?.rows.find(([key]) => key === label);
  assert.ok(row, 'Missing ' + title + ' / ' + label);
  return row.slice(1);
};
test('All 48 examples generate two periods, with numeric results in the four-sheet workbooks', () => {
  let count = 0;
  for (const [m, samples] of [
    ['lessee', examples],
    ['lessor', lessorExamples],
    ['saleandleaseback', saleExamples],
  ] as const) {
    for (const k of Object.keys(samples)) {
      const s = source(m, k),
        d = s.draft;
      const note = prepareDisclosure([s], { date: d.reportingDate, from: d.reportFrom, compare: true });
      assert.ok(note.prior);
      const wb = XLSX.read(
        XLSX.write(disclosureWorkbook(note, '=Text only'), { type: 'buffer', bookType: 'xlsx' }),
        { type: 'buffer' },
      );
      assert.deepEqual(wb.SheetNames, [
        'Disclosure note',
        'Lease register',
        'Contract detail',
        'Review notes',
      ]);
      const summary = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Disclosure note'], { header: 1 });
      const values = summary.filter((row) => typeof row[3] === 'number');
      assert.deepEqual(
        values,
        comparison(note).flatMap((g) => g.rows.map((row) => [g.book, g.title, ...row])),
      );
      const notes = wb.Sheets['Review notes'];
      assert.ok(Object.values(notes).some((c) => c.v === '=Text only' && c.t === 's' && !c.f));
      count++;
    }
  }
  assert.equal(count, 48);
});
test('Lessee expense amounts agree with 429 period postings including partial periods', () => {
  let count = 0;
  for (const key of Object.keys(examples)) {
    for (let i = 0; i < 11; i++) {
      const date = 2026 + i + '-06-30';
      const src = source('lessee', key, { reportingDate: date, reportFrom: 2026 + i + '-02-11' });
      const schedule = run('lessee', src.draft);
      const note = prepareDisclosure([src], { date, from: src.draft.reportFrom, compare: false });
      const amounts = new Map(
        note.current.contracts[0].groups.filter((g) => g.book === 'Lessee').flatMap((g) => g.items),
      );
      for (const [label, account, sign] of [
        ['Interest expense', 'Lease interest expense', 1],
        ['Depreciation', 'ROU depreciation expense', -1],
        ['Separate service expense', 'Service expense', 1],
      ] as const) {
        const cents = schedule.journalEntries
          .filter((j) => j.account === account && j.date <= date && j.date >= src.draft.reportFrom)
          .reduce((v, j) => v + Math.round(100 * ((j.debit || 0) - (j.credit || 0))), 0);
        assert.equal(amounts.get(label) || 0, (sign * cents) / 100 || 0);
        count++;
      }
    }
  }
  assert.equal(count, 429);
});
test('Two leases add cents by asset class and compare prior balances without changing drafts', () => {
  const second = source('lessee', 'basic', { assetClass: 'Offices', leasePayment: '20000' }, '2');
  const copy = structuredClone([lease, second]);
  const note = prepareDisclosure([lease, second], cut);
  assert.deepEqual(line(note, 'Lessee amounts · IFRS 16.53', 'Lease liability'), [30000, 57272.73]);
  assert.deepEqual(
    line(note, 'Lease maturities · IFRS 16.58', 'Undiscounted fixed payments'),
    [30000, 60000],
  );
  assert.deepEqual(line(note, 'Right of use by class · Offices', 'Additions'), [0, 82066.11]);
  assert.deepEqual([lease, second], copy);
});
test('Comparisons use annual February closes and custom interim openings', () => {
  assert.equal(priorYearEnd('2025-02-28'), '2024-02-29');
  assert.equal(annualStart('2025-02-28'), '2024-03-01');
  assert.equal(annualStart('2024-02-29'), '2023-03-01');
  const note = prepareDisclosure([lease], { date: '2027-06-30', compare: true, from: '2027-04-01' });
  assert.equal(note.prior?.from, '2026-04-01');
  assert.equal(note.prior?.date, '2026-06-30');
});
test('Invalid dates, overlapping periods and missing investment property valuations stop reporting', () => {
  assert.throws(() => prepareDisclosure([lease], { ...cut, date: '2027-02-29' }), /calendar/);
  assert.throws(() => prepareDisclosure([lease], { ...cut, from: '2028-01-01' }), /reporting start/);
  assert.throws(() => prepareDisclosure([lease], { ...cut, from: '2026-01-01' }), /turn off/);
  assert.throws(
    () => prepareDisclosure([source('lessor', 'property')], { ...cut, date: '2027-02-28' }),
    /fair value/,
  );
});
test('Prepayments are counted when paid, before commencement, with no premature liability', () => {
  const s = source('lessee', 'basic', { extraPrepaid: '425', prepaymentDate: '2025-12-01' });
  const n = prepareDisclosure([s], { ...cut, date: '2026-12-31' });
  assert.deepEqual(line(n, 'Lessee amounts · IFRS 16.53', 'Net lease cash outflow'), [10000, 425]);
  assert.deepEqual(line(n, 'Before commencement', 'Prepaid rent at close'), [0, 425]);
  assert.equal(n.prior?.contracts[0].status, 'Before commencement');
  assert.equal(
    n.prior?.groups.some((g) => g.title === 'Lease liability'),
    false,
  );
});
test('Linked assets enter only when available for use', () => {
  const note = prepareDisclosure([source('lessee', 'added')], { ...cut, date: '2031-12-31' });
  assert.equal(note.current.contracts.length, 2);
  assert.equal(note.current.contracts[1].status, 'Included');
  assert.equal(note.prior?.contracts[1].status, 'Before commencement');
  assert.equal(note.prior?.contracts[1].groups.length, 0);
});
test('Exemptions do not enter recognised liability maturities', () => {
  const sources = ['shortterm', 'lowvalue'].map((t, i) =>
    source('lessee', 'basic', { leaseTerm: '1', exemptionType: t, leaseReference: t }, String(i)),
  );
  const note = prepareDisclosure(sources, { ...cut, date: '2026-12-31' });
  for (const label of ['Short-term lease expense', 'Low-value lease expense'])
    assert.deepEqual(line(note, 'Lessee amounts · IFRS 16.53', label), [10000, 0]);
  assert.equal(
    note.current.groups.some((g) => g.title.startsWith('Lease maturities')),
    false,
  );
});
test('Buyer fixed receipts under Example 24 exclude the loan payment', () => {
  const note = prepareDisclosure([source('saleandleaseback', 'example24')], cut);
  const annual = 120000 - money((200000 * 0.045) / (1 - 1.045 ** -18));
  assert.deepEqual(line(note, 'Buyer · operating maturities · IFRS 16.97', 'Within one year'), [
    annual,
    annual,
  ]);
  assert.ok(note.current.groups.some((g) => g.title === 'Financing maturities'));
});
test('Finance buyer shows residual separately and reconciles to net investment', () => {
  const n = prepareDisclosure([source('saleandleaseback', 'finance')], cut);
  const maturity = 'Buyer · finance maturities · IFRS 16.94';
  assert.deepEqual(line(n, maturity, 'Undiscounted payments'), [67500, 90000]);
  const amounts = new Map(n.current.groups.find((g) => g.title === maturity)!.items);
  assert.ok(amounts.get('Unguaranteed residual')! > 0);
  assert.equal(
    money(67500 + amounts.get('Unguaranteed residual')! + amounts.get('Less unearned income on payments')!),
    amounts.get('Net investment before loss allowance'),
  );
});
test('Forecast amounts are flagged while failed transfers stay outside lessee totals', () => {
  const n = prepareDisclosure([source('saleandleaseback', 'usage', { actualPayments: '11000' })], cut);
  assert.equal(n.current.estimated, true);
  assert.equal(n.prior?.estimated, false);
  assert.ok(n.current.contracts[0].warnings.some((w) => w.includes('forecast')));
  const fail = prepareDisclosure([source('saleandleaseback', 'noSale')], cut);
  assert.ok(!fail.current.groups.some((g) => g.book === 'Lease summary'));
});
test('Selection rejects mismatched entities, currencies, repeated references and copied terms', () => {
  const a = source('lessee', 'basic', { leaseReference: 'ABC' });
  const b = source('lessee', 'basic', { reportingDate: '2028-12-31' }, '2');
  assert.match(selectionIssue([a, b]), /terms match/);
  b.draft.leaseReference = '  abc  ';
  assert.match(selectionIssue([a, b]), /one version/);
  b.draft.leaseReference = 'DEF';
  assert.equal(selectionIssue([a, b]), '');
  b.draft.entityName = 'other';
  assert.match(selectionIssue([a, b]), /entity/);
  b.draft.entityName = a.draft.entityName;
  b.draft.currency = 'PKR';
  assert.match(selectionIssue([a, b]), /currency/);
  assert.throws(() => prepareDisclosure([a, b], cut), /currency/);
});
test('History restores legacy sale entries and filters by reference, mode, currency and reporting date', () => {
  const row = {
    id: 7,
    calcType: 'slb',
    createdAt: new Date(0),
    entityName: 'Orchard',
    currency: 'PKR',
    inputs: { ...source('saleandleaseback', 'fair').draft, leaseReference: 'Depot A' },
  };
  const first = savedSource(row)!;
  assert.equal(first.mode, 'saleandleaseback');
  assert.equal(first.draft.currency, 'PKR');
  assert.equal(savedSource({ ...row, calcType: 'unknown' }), undefined);
  const second = savedSource({ ...row, id: 8, calcType: 'lessee', inputs: lease.draft })!;
  assert.deepEqual(filterHistory([first, second], 'dEpot PKR', 'saleandleaseback', 'latest'), [first]);
  assert.deepEqual(filterHistory([first, second], '', '', 'latest'), [second, first]);
  assert.deepEqual(filterHistory([first, second], '', 'lessee', 'date'), [second]);
});
test('Opening a different calculation protects edited terms without flagging a blank form', () => {
  assert.equal(wouldReplace(blank(), lease.draft), false);
  assert.equal(wouldReplace(lease.draft, { ...lease.draft }), false);
  assert.equal(wouldReplace({ ...blank(), leasePayment: '123' }, lease.draft), true);
});
test('Seller totals combine without netting separate buyers or unrelated financing', () => {
  const both = prepareDisclosure(
    [
      source('saleandleaseback', 'fair', { leaseReference: 'Building' }),
      source('saleandleaseback', 'example24', { leaseReference: 'Warehouse' }, '2'),
    ],
    cut,
  );
  const buyerBooks = new Set(
    both.current.groups.filter((g) => g.book.startsWith('Buyer')).map((g) => g.book),
  );
  assert.equal(buyerBooks.size, 2);
  const one = prepareDisclosure([source('saleandleaseback', 'fair')], cut);
  const two = prepareDisclosure([source('saleandleaseback', 'example24')], cut);
  const liability = (n: typeof both) => Number(line(n, 'Lessee amounts · IFRS 16.53', 'Lease liability')[0]);
  assert.equal(liability(both), money(liability(one) + liability(two)));
});
