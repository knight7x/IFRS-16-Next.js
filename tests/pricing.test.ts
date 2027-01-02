import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import { existsSync } from 'node:fs';
import { proposed, monthlyEquivalent, yearlySaving, sampleUrl, sampleFilename } from '../lib/pricing';
import { officeSample } from '../lib/workpapers/sample';
import { GET, dynamic } from '../app/samples/ifrs-16-office-lease.xlsx/route';
import sitemap from '../app/sitemap';

test('the pricing preview uses one USD price list and shows the annual saving against twelve months', () => {
  assert.deepEqual(proposed, { single: 15, monthly: 29, annual: 290 });
  assert.equal(yearlySaving, 58);
  assert.equal(monthlyEquivalent, '24.17');
  assert.equal(proposed.annual, proposed.monthly * 10);
  assert.ok(!sitemap().some((p) => new URL(p.url).pathname === '/pricing'));
});

test('the public sample is a static attachment with only the fixed fictional lease', async () => {
  assert.ok(existsSync('app' + sampleUrl + '/route.ts'));
  assert.equal(dynamic, 'force-static');
  const response = GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="' + sampleFilename + '"');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  assert.match(response.headers.get('content-type')!, /spreadsheetml\.sheet/);
  const book = XLSX.read(await response.arrayBuffer(), { type: 'array', cellFormula: true });
  assert.equal(book.Sheets.Overview.C5.v, 'Orchard Limited');
  assert.equal(book.Sheets.Overview.C6.v, 'OFF-001 · Head office');
  assert.equal(book.Sheets.Overview.C14.v, 0);
  assert.ok(book.Sheets['Journal checks'].G2.f);
  assert.equal(book.Sheets['Journal checks'].G2.v, 'OK');
  assert.ok(book.Sheets['Lease liability'].G2.f);
  assert.equal(book.Sheets.Inputs.D2.v, 10000);
  assert.deepEqual(book.SheetNames, officeSample().book.SheetNames);
});

test('amounts in the interactive sample agree to the exported liability and ROU worksheets', () => {
  const { book, schedule: s } = officeSample();
  assert.equal(s.PV.toFixed(2), '17355.37');
  assert.equal(s.ROUAsset.toFixed(2), '27355.37');
  assert.equal(s.upfront, 10000);
  assert.equal(s.n, 3);
  assert.equal(s.rate, 0.1);
  assert.equal(s.frequency, 1);
  assert.equal(s.timing, 'advance');
  assert.deepEqual(
    s.liabilityRows.map((row) => row.payment),
    [0, 10000, 10000],
  );
  for (const [i, row] of s.liabilityRows.entries()) {
    const n = i + 2,
      asset = s.rouRows[i];
    const values = (sheet: string, cols: string) => Array.from(cols, (c) => book.Sheets[sheet][c + n].v);
    assert.deepEqual(values('Lease liability', 'DEG'), [row.payment, row.interest, row.closingBalance]);
    assert.deepEqual(values('ROU asset', 'BCD'), [asset.opening, asset.depreciation, asset.closing]);
    assert.equal(row.date, asset.date);
  }
});
