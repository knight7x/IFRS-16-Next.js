// Deterministic stress cases. Run with node --import tsx tests/lessorStress.ts.
import assert from 'node:assert/strict';
import type { Schedule } from '../lib/types';
import { run, blank, example } from '../lib/workspace';
import { report } from '../lib/reporting';
import { days } from '../lib/schedule';

// Seeded linear congruential sequence for repeatable financial test data.
let seed = 28023;
function rand(n: number) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((n * seed) / 4294967296);
}
const money = (v: number) => String((rand(v) + 101) / 100);
const counts = { groups: 0, reports: 0, scenarios: 0, schedules: 0, failures: 0 };
function checkSchedule(s: Schedule) {
  counts.schedules++;
  const groups = new Map<number, number>(),
    balances: Record<string, number> = {};
  for (const r of s.journalEntries) {
    const v = Math.round(((r.debit || 0) - (r.credit || 0)) * 100);
    groups.set(r.group, (groups.get(r.group) || 0) + v);
    balances[r.account] = (balances[r.account] || 0) + v;
  }
  for (const v of groups.values()) assert.equal(v, 0);
  counts.groups += groups.size;
  for (const a of [
    'Capitalised initial direct costs',
    'Net investment in lease',
    'Accrued / deferred rental income',
    'Service contract balance',
    'Loss allowance',
  ])
    assert.equal(balances[a] || 0, 0, a);
  const w = s.lessor!;
  const dates = [
    w.flows[0].start,
    w.flows[0].date,
    w.flows.at(-1)!.date,
    w.flows[rand(s.n)].date,
    days(w.flows[rand(s.n)].date, -rand(25)),
  ];
  if (w.change && w.change.date <= w.flows.at(-1)!.date) dates.push(w.change.date, days(w.change.date, -1));
  for (const date of dates) {
    const r = report(s, date);
    counts.reports++;
    const get = (name: string) => r.sections.flatMap((g) => g.items).find((x) => x[0] === name)![1];
    if (!s.rentalRows) {
      const residual = get('Unguaranteed residual'),
        pv = get('Undiscounted payments') + residual + get('Less unearned income on payments');
      assert.ok(Math.abs(pv - get('Net investment')) < 0.001);
      assert.ok(Math.abs(get('Current') + get('Non-current') - get('Net investment')) < 0.001);
      const row = s.liabilityRows.find((a) => a.date === date);
      if (row)
        assert.ok(
          Math.abs(row.closingBalance - get('Net investment')) < 0.00501,
          'Journal differs from the scheduled net investment',
        );
    }
  }
}
for (let i = 0; i < 2400; i++) {
  const op = i % 3 === 0,
    m = rand(7),
    n = rand(23) + 4;
  const d = {
    ...example('lessor', blank()),
    classification: op ? 'operating' : 'finance',
    paymentAmount: money(1000000),
    frequency: ['Annually', 'Monthly', 'Quarterly', 'Semi-annually'][rand(4)],
    termUnit: 'periods',
    term: String(n),
    timing: rand(2) ? 'advance' : 'arrears',
    implicitRate: String(rand(260) / 10),
    rateBasis: rand(2) ? 'effective' : 'nominal',
    commencementDate: ['2023-01-31', '2024-02-29', '2024-04-30', '2025-09-01'][rand(4)],
    idc: '0.10',
    leaseIncentives: '0.20',
    grv: money(800000),
    urv: money(600000),
    assetCost: money(20000000),
    residualValue: '0',
    usefulLife: String(rand(25) + 1),
    operatingIdc: money(70000),
    changePeriod: String(rand(n - 1) + 2),
    changePayment: money(800000),
    changeCount: String(rand(30) + 1),
    rentEscalation: String(rand(8)),
    reportingDate: '2026-07-17',
  };
  if (i % 3 === 1)
    Object.assign(d, {
      lessorType: 'dealer',
      marketRate: '6.35',
      fairValue: '1000000',
      dealerCost: '750000',
    });
  if (i % 5 === 0) Object.assign(d, { allocation: 'split', leasePrice: '7', servicePrice: '3' });
  if (m === 0 || m === 1) Object.assign(d, { lessorChange: op ? 'operating' : 'finance' });
  if (!op && m === 2) Object.assign(d, { lessorChange: 'residual', revisedUrv: '0' });
  if (!op && m === 3) Object.assign(d, { lessorChange: 'convert', extraLife: '15' });
  if (!op && m === 4) Object.assign(d, { lessorChange: 'separate', extraRate: '4.5' });
  if (op && m === 3) Object.assign(d, { depreciationMethod: 'Reducing Balance' });
  if (op && m === 4) Object.assign(d, { depreciationMethod: 'Land' });
  if (op && m >= 2) Object.assign(d, { recoverable: '1=8000, 3=200000' });
  if (!op && m === 5) Object.assign(d, { endAction: 'purchase', exercise: money(600000) });
  try {
    const s = run('lessor', d);
    checkSchedule(s);
    for (const extra of s.separateLeases || []) checkSchedule(extra);
    counts.scenarios++;
  } catch (e) {
    counts.failures++;
    console.error('Scenario', i, e);
  }
}
console.log(counts);
if (counts.failures > 0) process.exit(1);
