import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { prepareDisclosure, comparison } from '../lib/disclosures';
import { scenarios, scenarioDraft } from '../lib/scenarios';
import { run, type Draft } from '../lib/workspace';
import { workpaper, disclosurePaper } from '../lib/workpapers';
import { bytes } from '../lib/workpapers/output';
import type { Mode } from '../lib/types';

function fixture(mode: Mode, key: string, patch: Draft = {}) {
  const item = scenarios.find((x) => x.mode === mode && x.key === key)!;
  const draft = { ...scenarioDraft(item), ...patch };
  return { id: item.key, mode, draft };
}
function paper(mode: Mode, key: string, patch: Draft = {}) {
  const { draft } = fixture(mode, key, patch);
  return workpaper(run(mode, draft), '=Demo & Partners', draft.reportingDate, '+Example');
}
function reopen(w: XLSX.WorkBook) {
  return XLSX.read(bytes(w), { type: 'array', cellFormula: true, cellNF: true });
}

test('Excel workpapers keep the calculation and user text separate, including sign-like names', () => {
  const original = paper('lessee', 'basic');
  const { Sheets: s, SheetNames: names } = reopen(original);
  assert.equal(names[0], 'Overview');
  assert.equal(s.Overview.C5.v, '=Demo & Partners');
  assert.equal(s.Overview.C6.v, '+Example');
  assert.ok(!s.Overview.C5.f && !s.Overview.C6.f);
  assert.equal(s.Summary.B1.t, 's');
  assert.equal(s.Summary.B4.t, 'n');
  assert.equal(s.Inputs.C2.v, 0.1);
  assert.equal(s.Inputs.D2.v, 10000);
  assert.equal(s['Payment inputs'].C2.f, "'Inputs'!$D$2");
  assert.equal(s['Payment inputs'].H2.v, 10000);
  assert.equal(s['Payment inputs'].I2.v, 0);
  assert.equal(s.Inputs.G2.f, "'Payment inputs'!K2");
  assert.equal(s['Payment inputs'].K2.f, '(K3+D2)/(1+F2)+C2-H2');
  assert.equal(s['PV workings'].E5.f, 'SUM(E2:E4)');
  assert.equal(s['Lease liability'].C2.f, "'Inputs'!G2");
  assert.equal(s['Lease liability'].E3.f, "(C3-D3)*'Payment inputs'!F3");
  assert.equal(s.Summary.B9.f, "'Initial measurement'!B6");
  assert.equal(s.Overview.C8.f, "'Summary'!B9");
  assert.equal(s.Overview.C8.v.toFixed(2), '17355.37');
  assert.equal(s.Overview.C9.v.toFixed(2), '27355.37');
  assert.equal(s.Summary.B11.v, 30000);
  assert.equal(s.Summary.B12.v.toFixed(2), '2644.63');
  assert.match(s.Checks.F2.f, /ISNUMBER/);
  assert.match(s.Checks.F2.f, /^IFERROR\(.+,"Review"\)$/);
  assert.match(s['Journal checks'].G2.f, /^IFERROR\(.+,"Review"\)$/);
  assert.ok(!original.Sheets['Payment inputs']['!paper'].input.has('D4'));
  assert.equal(s.Overview.C14.v, 0);
  assert.ok(s.Overview.B14.l.Target.includes('Checks'));
});

test('all 48 packages preserve website totals, sheet references and every independent journal group', () => {
  for (const sample of scenarios) {
    const d = scenarioDraft(sample),
      s = run(sample.mode, d);
    const b = reopen(workpaper(s, 'Synthetic', d.reportingDate));
    const ledgers = [s, ...(s.separateLeases ?? [])].flatMap((x) => [
      x.journalEntries,
      x.sale?.buyerJournal ?? [],
    ]);
    const count = ledgers.reduce((n, lines) => n + new Set(lines.map((e) => e.group)).size, 0);
    const checks = b.Sheets['Journal checks'];
    assert.equal(XLSX.utils.decode_range(checks['!ref']!).e.r, count, sample.key);
    for (let i = 2; i <= count + 1; i++) {
      assert.equal(checks['F' + i].v, 0);
      assert.equal(checks['G' + i].v, 'OK');
      assert.ok(checks['G' + i].f);
    }
    for (const [i, n] of Object.values(s.kpis).entries())
      assert.equal(b.Sheets.Overview['C' + (i + 8)].v, n === 0 ? 0 : n);
    for (const [name, sheet] of Object.entries(b.Sheets)) {
      for (const [addr, cell] of Object.entries(sheet)) {
        if (!cell?.f) continue;
        const id = [sample.mode, sample.key, name, addr].join(' / ');
        assert.ok(cell.v !== undefined && cell.t !== 'e', id);
        assert.doesNotMatch(cell.f, /#REF!|undefined|\bNaN\b|\[|https?:/i, id);
        for (const match of cell.f.matchAll(/'([^']+)'!/g)) assert.ok(b.Sheets[match[1]], id);
      }
    }
  }
});

test('separate leases, altered cash flows, loans and buyer ledgers have their own inputs and checks', () => {
  const added = paper('lessee', 'added').Sheets;
  assert.equal(added['Extra Lease liability'].C2.f, "'Extra Inputs'!G2");
  const change = paper('lessee', 'index').Sheets;
  assert.equal(change['Lease liability'].C4.f, "'Inputs'!G3");
  assert.equal(change['Payment inputs'].H12.v, 54000);
  const lessor = paper('lessor', 'residual').Sheets;
  assert.equal(lessor['Payment inputs'].D3.f, "SUM('Initial measurement'!B12:B14)");
  assert.equal(lessor['Payment inputs'].D3.v, 5000);
  const sale = paper('saleandleaseback', 'example24').Sheets;
  assert.equal(sale.Financing.C2.f, "'Inputs'!G3");
  assert.ok(sale.Discounting.F2.f && sale.Discounting.G2.f);
  const buyer = paper('saleandleaseback', 'finance').Sheets;
  assert.ok(Object.values(buyer['Journal checks']).some((c) => c.f?.includes("'Buyer journal'!")));
  assert.ok(buyer['Buyer investment'].H2.f);
  const exempt = paper('lessee', 'basic', {
    termUnit: 'months',
    leaseTerm: '12',
    frequency: 'Monthly',
    paymentPlan: 'custom',
    leasePayments: '0 x 2, 1200 x 10',
    extraPrepaid: '300',
    lesseeIncentives: '600',
    exemptionType: 'shortterm',
  }).Sheets;
  assert.equal(exempt['Rent expense'].D2.v, 975);
  assert.match(exempt['Rent expense'].D2.f, /SUM/);
});

test('disclosure lines sum contract amounts by period and unique line ID without using user text in formulas', () => {
  const leases = [
    fixture('lessee', 'basic', { entityName: 'Synthetic', assetClass: 'A?*', leaseReference: 'A1' }),
    fixture('lessee', 'company', { entityName: 'Synthetic', assetClass: 'a?*', leaseReference: 'A2' }),
  ];
  for (const compare of [true, false]) {
    const note = prepareDisclosure(leases, { date: '2027-12-31', compare });
    const book = reopen(disclosurePaper(note, '=This is literal narrative'));
    const sh = book.Sheets['Disclosure note'];
    const top = Object.keys(sh)
      .find((a) => a.startsWith('A') && sh[a]?.v === 'Book')!
      .slice(1);
    const rows = comparison(note).flatMap((g) => g.rows);
    rows.forEach(([label, amount, last], idx) => {
      const n = Number(top) + idx + 1;
      assert.equal(sh['C' + n].v, label);
      assert.equal(sh['D' + n].v, amount);
      assert.match(sh['D' + n].f, /^SUMIFS\('Contract detail'!/);
      assert.equal(sh[(compare ? 'F' : 'E') + n].v, idx + 1);
      if (compare) assert.equal(sh['E' + n].v, last);
    });
    assert.equal(book.Sheets['Contract detail'].H2.f, 'ROUND(F2,2)');
    assert.ok(
      Object.values(book.Sheets['Review notes']).some((c) => !c.f && c.v === '=This is literal narrative'),
    );
  }
});

test('the downloaded file includes calculation settings, frozen headings, internal links and print layout', () => {
  const data = bytes(paper('lessee', 'basic'));
  const zip = XLSX.CFB.read(data, { type: 'array' });
  const part = (name: string) => new TextDecoder().decode(XLSX.CFB.find(zip, name).content);
  assert.match(part('workbook.xml'), /calcMode="auto" fullCalcOnLoad="1"/);
  assert.match(part('workbook.xml'), /_xlnm\.Print_Titles/);
  assert.match(part('sheet1.xml'), /state="frozen"/);
  assert.match(part('sheet1.xml'), /<hyperlinks>.*<\/hyperlinks><printOptions/);
  assert.match(part('sheet1.xml'), /fitToWidth="1"/);
  assert.match(part('styles.xml'), /0\.000000%/);
});
