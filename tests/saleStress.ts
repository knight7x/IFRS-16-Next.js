// Run with node --import tsx tests/saleStress.ts
import assert from 'node:assert/strict';
import { run, example, blank, type Draft } from '../lib/workspace';
import { report } from '../lib/reporting';
import { days } from '../lib/schedule';
import type { JournalEntry } from '../lib/types';

let seed = 391553;
function pick(n: number) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((seed * n) / 4294967296);
}
const stats = { scenarios: 0, reports: 0, groups: 0, negativeAssetGuards: 0 };
function balances(journal: JournalEntry[]) {
  const accounts = new Map<string, number>(),
    groups = new Map<number, number>();
  for (const r of journal) {
    const cents = Math.round(((r.debit || 0) - (r.credit || 0)) * 100);
    groups.set(r.group, (groups.get(r.group) || 0) + cents);
    accounts.set(r.account, (accounts.get(r.account) || 0) + cents);
  }
  for (const n of groups.values()) assert.equal(n, 0);
  stats.groups += groups.size;
  for (const account of [
    'Lease liability',
    'Right-of-use asset',
    'Financial liability',
    'Financial asset',
    'Net investment in lease',
    'Accrued / deferred rent',
  ])
    assert.equal(accounts.get(account) ?? 0, 0, account);
  return accounts.get('Cash / bank') || 0;
}
for (let i = 0; i < 2400; i++) {
  const n = 6 + pick(25),
    kind = i % 12;
  const flows = Array.from({ length: n }, () => String(3000 + pick(140000) / 100));
  const d: Draft = {
    ...example('saleandleaseback', blank()),
    timing: pick(2) ? 'advance' : 'arrears',
    frequency: ['Monthly', 'Quarterly', 'Semi-annually', 'Annually'][pick(4)],
    rateBasis: pick(2) ? 'effective' : 'nominal',
    termUnit: 'periods',
    term: String(n),
    marketIbr: String(pick(125) / 10),
    transDate: ['2024-02-29', '2025-01-31', '2026-04-30'][pick(3)],
    nbv: '135000.47',
    salePrice: ['195000', '200000', '205000'][pick(3)],
    fairValue: '200000',
    paymentPlan: 'series',
    salePayments: flows.join(','),
    reportingDate: '2026-06-19',
  };
  if (kind <= 1)
    Object.assign(d, {
      saleStatus: 'financing',
      salePrice: '15000',
      balloon: '1234.56',
      assetLife: '14',
      assetResidual: '2000',
    });
  if (kind === 2 || kind === 3)
    Object.assign(d, { salePrice: '205000', independentRate: 'true', loanRate: '7.6' });
  if (kind >= 2 && kind <= 5)
    Object.assign(d, { buyerMode: 'operating', buyerLife: '25', buyerResidual: '6000' });
  if (kind === 4 || kind === 5)
    Object.assign(d, {
      timing: 'arrears',
      variableSale: 'true',
      variableMethod: kind === 4 ? 'expected' : 'equal',
      expectedPayments: '111.35 x ' + n,
      actualPayments: '250,0,155',
    });
  if (kind === 6)
    Object.assign(d, { pricingBasis: 'rent', rentInput: 'series', marketPayments: '3500 x ' + n });
  if (kind === 7) Object.assign(d, { buyerMode: 'finance', buyerResidual: '192000' });
  if (kind >= 8)
    Object.assign(d, {
      saleChange: ['partial', 'full', 'rent', 'index'][kind - 8],
      scopePct: '33.33',
      changePeriod: String(pick(n - 1) + 2),
      newIBR: '7.25',
      revisedRent: '2550.37',
      changeFee: '100',
    });
  try {
    const s = run('saleandleaseback', d),
      w = s.sale!;
    const seller = balances(s.journalEntries);
    if (w.buyerJournal.length) assert.equal(seller + balances(w.buyerJournal), 0);
    const rows = s.classification === 'financing' ? s.financingRows! : w.original;
    const dates = [
      s.commencementDate,
      rows[0].date,
      rows.at(-1)!.date,
      days(rows[pick(n)].date, -pick(24)),
      d.reportingDate,
    ];
    if (w.change) dates.push(w.change.date, days(w.change.date, -1));
    for (const date of dates) {
      const result = report(s, date);
      for (const section of result.sections)
        for (const [, amount] of section.items) assert.ok(Number.isFinite(amount));
      stats.reports++;
    }
    stats.scenarios++;
  } catch (e) {
    if (e instanceof Error && e.message.includes('below zero')) {
      // Independently confirm the proposed non-termination adjustment breaches the asset floor.
      const base = run('saleandleaseback', { ...d, saleChange: 'none' });
      const i = Number(d.changePeriod) - 1;
      const r =
        kind === 11
          ? base.rate
          : d.rateBasis === 'effective'
            ? 1.0725 ** (1 / base.frequency) - 1
            : 0.0725 / base.frequency;
      const newPV = Array.from(
        { length: n - i },
        (_, j) => 2550.37 / (1 + r) ** (j + (d.timing === 'advance' ? 0 : 1)),
      ).reduce((a, b) => a + b, 0);
      const keep = kind === 8 ? 0.6667 : 1;
      assert.ok(newPV + (base.rouRows[i].opening - base.liabilityRows[i].openingBalance) * keep < 0);
      stats.negativeAssetGuards++;
      continue;
    }
    throw Error('Case ' + i + ' ' + JSON.stringify(d), { cause: e });
  }
}
console.log(stats);
