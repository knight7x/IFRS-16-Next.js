// Run with node --import tsx tests/disclosureStress.ts
import assert from 'node:assert/strict';
import { prepareDisclosure } from '../lib/disclosures';
import { blank, example, run } from '../lib/workspace';
import type { Source } from '../lib/history';
import { money } from '../lib/lesseeJournal';

let seed = 161653;
function pick(max: number) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((seed * max) / 4294967296);
}
const stats = { reports: 0, contracts: 0, comparatives: 0, checks: 0 };
for (let i = 0; i < 1200; i++) {
  const sources: Source[] = Array.from({ length: 2 + pick(4) }, (_, j) => ({
    id: String(j),
    mode: 'lessee',
    draft: {
      ...example('lessee', blank()),
      entityName: 'Factory',
      assetClass: 'Buildings',
      leaseReference: 'Branch ' + j,
      commencementDate: ['2023-01-01', '2023-01-31', '2024-02-29', '2024-03-31'][pick(4)],
      frequency: ['Annually', 'Semi-annually', 'Quarterly', 'Monthly'][pick(4)],
      timing: pick(2) ? 'advance' : 'arrears',
      leaseTerm: String(3 + pick(6)),
      leasePayment: (100 + pick(990000) / 100).toFixed(2),
      ibr: (pick(2400) / 100).toFixed(2),
    },
  }));
  const date = ['2026-06-30', '2026-12-31', '2026-03-17', '2026-02-28'][pick(4)];
  const note = prepareDisclosure(sources, { date, compare: true });
  stats.reports++;
  stats.contracts += sources.length;
  assert.ok(note.prior);
  stats.comparatives++;
  for (const p of [note.current, note.prior]) {
    const posted = new Map<string, number>();
    let future = 0;
    for (const { mode, draft } of sources) {
      const s = run(mode, { ...draft, reportingDate: p.date, reportFrom: p.from });
      for (const j of s.journalEntries) {
        if (j.date > p.date) break;
        if (j.date < p.from && !['Lease liability', 'Right-of-use asset'].includes(j.account)) continue;
        posted.set(
          j.account,
          (posted.get(j.account) || 0) + Math.round(((j.debit || 0) - (j.credit || 0)) * 100),
        );
      }
      for (const row of s.liabilityRows)
        if (row.paymentDate > p.date) future += Math.round(row.payment * 100);
    }
    const dr = (name: string) => (posted.get(name) || 0) / 100;
    const totals = new Map(p.groups.filter((g) => g.book === 'Lease summary').flatMap((g) => g.items));
    const expected: [string, number][] = [
      ['Lease liability', -dr('Lease liability')],
      ['Closing carrying amount', dr('Right-of-use asset')],
      ['Interest expense', dr('Lease interest expense')],
      ['Depreciation charge', dr('ROU depreciation expense')],
      ['Undiscounted fixed payments', future / 100],
      ['Net lease cash outflow', -dr('Cash / bank') - dr('Cash / bank – advance rent')],
    ];
    for (const [key, n] of expected) {
      assert.equal(totals.get(key), money(n) || 0, key + ' at ' + p.date + ' in scenario ' + i);
      stats.checks++;
    }
  }
}
console.log(stats);
