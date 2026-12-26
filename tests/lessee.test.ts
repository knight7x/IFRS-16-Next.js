import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import { run, restore, blank, example, type Draft } from '../lib/workspace';
import { examples, lesseeExample } from '../lib/lesseeExamples';
import { eventPatch, series } from '../lib/lesseeInputs';
import { report } from '../lib/reporting';
import { tables } from '../lib/tables';
import { workbook } from '../lib/export';
import type { Schedule } from '../lib/types';

const draft = (key: string, patch: Draft = {}) => ({
  ...example('lessee', blank()),
  ...lesseeExample(key),
  ...patch,
});
const lease = (key: string, patch: Draft = {}) => run('lessee', draft(key, patch));
const near = (v: number, e: number, t = 0.005) => assert.ok(Math.abs(v - e) < t, v + ' differs from ' + e);
const line = (s: Schedule, date: string, label: string) => {
  const value = report(s, date)
    .sections.flatMap((g) => g.items)
    .find(([l]) => l === label);
  assert.ok(value, 'Line missing ' + label);
  return value[1];
};
const net = (s: Schedule, account: string, end = '9999-12-31') =>
  s.journalEntries
    .filter((j) => j.account === account && j.date <= end)
    .reduce((a, j) => a + Math.round(((j.debit || 0) - (j.credit || 0)) * 100), 0) / 100;
function balanced(s: Schedule) {
  let last = '';
  const totals = new Map<number, number>();
  for (const r of s.journalEntries) {
    assert.ok(r.date >= last);
    last = r.date;
    assert.ok(r.description && !!r.debit !== !!r.credit);
    totals.set(r.group, (totals.get(r.group) ?? 0) + Math.round(100 * ((r.debit ?? 0) - (r.credit ?? 0))));
  }
  for (const [group, total] of totals) assert.equal(total, 0, 'Journal ' + group);
  assert.equal(net(s, 'Lease liability'), 0);
  assert.equal(net(s, 'Right-of-use asset'), 0);
  assert.equal(net(s, 'Prepaid lease rent'), 0);
  assert.equal(net(s, 'Prepaid / accrued rent'), 0);
  assert.equal(net(s, 'Prepaid services'), 0);
  assert.equal(net(s, 'Services payable'), 0);
}

// External benchmark: IFRS 16 Illustrative Examples 13–19 (IASB).
// https://beta.finance.gov.au/sites/default/files/2026-10/attachment-c-ifrs16-illustrative-examples-ie-01-16.pdf
// Published figures include whole-unit rounding between steps. Independently
// discount the payment sequences and check the paper's rounded balances.
const annuity = (p: number, r: number, n: number) => (p * (1 - (1 + r) ** -n)) / r;
test('IE 13: options add five higher rents and change the rate prospectively', () => {
  const s = lease('extension'),
    c = s.modData!;
  near(s.PV, 355391, 0.5);
  near(s.ROUAsset, 420391, 0.5);
  near(c.oldLiability, 186162, 0.5);
  const present = 1.06 * (annuity(50000, 0.06, 4) + annuity(55000, 0.06, 5) / 1.06 ** 4);
  near(c.beforeRent!, 378174, 0.5);
  near(c.beforeRent!, present, 1e-6);
  near(c.newROU, s.ROUAsset * 0.4 + present - 1.05 * annuity(50000, 0.05, 4));
  near(c.newLiability, present - 50000);
  assert.equal(s.n, 15);
});
test('IE 14A: CPI remeasurement is journalised before the advance payment', () => {
  const s = lease('index'),
    c = s.modData!;
  near(c.oldLiability, 339319, 0.5);
  near(c.beforeRent!, 366464, 0.5);
  near(c.remeasurement!, 27145, 0.5);
  near(c.newLiability, c.beforeRent! - 54000);
  near(c.rate, 0.05);
  const entries = s.journalEntries.filter((r) => r.account === 'Lease liability' && r.date === c.date);
  assert.equal(entries.length, 2);
  near(entries[0].credit!, 27145.49);
  assert.equal(entries[1].debit, 54000);
  assert.notEqual(entries[0].group, entries[1].group);
});
test('IE 14B: sales expense is recognised separately without revising initial PV', () => {
  const s = lease('sales');
  near(s.PV, 355391, 0.5);
  near(line(s, '2026-12-31', 'Variable lease expense'), 8000);
  near(line(s, '2026-12-31', 'Net lease cash outflow'), 58000);
  const unpaid = lease('sales', { variableSettlement: 'payable' });
  near(net(unpaid, 'Variable rent payable'), -8000);
  near(line(unpaid, '2026-12-31', 'Net lease cash outflow'), 50000);
});
test('IE 15 principle: start the additional lease on availability and preserve the original', () => {
  const s = lease('added'),
    a = s.additionalLeaseData!;
  assert.equal(a.commencementDate, '2031-07-01');
  assert.equal(a.n, 9);
  assert.equal(a.liabilityRows.at(-1)!.date, '2035-12-31');
  assert.deepEqual(s.liabilityRows, lease('added', { modified: 'false' }).liabilityRows);
  assert.equal(a.journalEntries[0].date, '2031-07-01');
  balanced(a);
});
test('IE 16: longer contractual term with unchanged rent', () => {
  const c = lease('longer').modData!;
  near(c.oldLiability, 346511, 0.5);
  near(c.beforeRent!, 597130, 0.5);
  near(c.remeasurement!, 250619, 0.5);
  near(c.gainLoss, 0);
});
test('IE 17: removal of half the physical area precedes remeasurement', () => {
  const c = lease('space').modData!;
  near(c.removedLiability!, 105309, 0.5);
  near(c.removedAsset!, 92001, 0.5);
  near(c.gainLoss, 13308, 0.5);
  near(c.beforeRent!, 129884, 0.5);
  near(c.remeasurement!, 24575, 0.5);
});
test('IE 18: lost time uses old discounted tail, physical reduction is a separate input', () => {
  const s = lease('shorter'),
    c = s.modData!;
  near(c.removedLiability!, 100000 / 1.06 ** 4 + 100000 / 1.06 ** 5);
  near(c.removedAsset!, 147202, 0.5);
  near(c.beforeRent!, 393647, 0.5);
  near(c.gainLoss, 6733.44);
  near(c.newROU, c.oldROU * 0.6 + annuity(150000, 0.07, 3) - annuity(100000, 0.06, 3));
  assert.equal(c.termLost, 2);
  near(c.scope, 0.4);
  near(line(s, '2031-12-31', 'Change gain / (loss)'), 6733.44);
  assert.equal(net(s, 'Termination gain / loss'), -6733.44);
  const entries = s.journalEntries.filter((r) => r.date === c.date && r.account === 'Lease liability');
  assert.equal(entries[0].debit, 153935.18);
  assert.equal(entries.length, 3);
  near(c.retainedRateEffect!, annuity(100000, 0.07, 3) - annuity(100000, 0.06, 3));
  assert.equal(entries[1].debit, 4869.59);
  assert.equal(entries[2].credit, 131215.8);
  assert.equal(new Set(entries.map((r) => r.group)).size, 3);
  assert.equal(net(s, 'Lease liability', c.date), -393647.41);
  assert.equal(net(s, 'Right-of-use asset', c.date), 347148.82);
});
test('IE 19: a price-only reduction adjusts ROU without a termination gain', () => {
  const c = lease('discount').modData!;
  near(c.oldLiability, 421236, 0.5);
  near(c.newLiability, 389519, 0.5);
  near(c.remeasurement!, annuity(95000, 0.07, 5) - annuity(100000, 0.06, 5));
  near(c.gainLoss, 0);
});
test('All sample cases reconcile to cents at expiry and at every scheduled close', () => {
  for (const key of Object.keys(examples)) {
    const s = lease(key);
    balanced(s);
    for (const row of s.liabilityRows) {
      near(net(s, 'Lease liability', row.date), -row.closingBalance);
      near(line(s, row.date, 'Lease liability'), row.closingBalance);
      near(net(s, 'Right-of-use asset', row.date), line(s, row.date, 'Closing carrying amount'));
    }
  }
});
test('First rent, earlier prepayment, direct costs, guarantee and contractual exit penalty', () => {
  const s = lease('basic', {
    extraPrepaid: '1000',
    prepaymentDate: '2025-12-15',
    grv: '4000',
    endPenalty: '500',
    lesseeIdc: '90',
    lesseeIncentives: '200',
    lesseeDismantling: '300',
  });
  near(s.PV, annuity(10000, 0.1, 2) + 4500 / 1.1 ** 3);
  near(s.ROUAsset, s.PV + 11190);
  near(net(s, 'Prepaid lease rent', '2025-12-31'), 1000);
  near(line(s, '2026-12-31', 'Net lease cash outflow'), 9800);
  near(line(s, '2028-12-31', 'Net lease cash outflow'), 14500);
  balanced(s);
});
test('Rent holidays, credits and fixed annual increases go into initial PV', () => {
  const s = lease('basic', {
    leaseTerm: '18',
    termUnit: 'months',
    frequency: 'Monthly',
    paymentPlan: 'increase',
    freePeriods: '2',
    annualStep: '10',
    creditsOn: 'true',
    creditSeries: '0 x 2, 1000, 0 x 15',
  });
  const rents = [0, 0, 9000, ...Array(9).fill(10000), ...Array(6).fill(11000)];
  near(
    s.PV,
    rents.reduce((v, c, i) => v + c / (1 + 0.1 / 12) ** i, 0),
  );
  near(s.upfront, 0);
  balanced(s);
  const t = lease('step');
  assert.equal(t.liabilityRows[3].payment, 10000);
  near(t.liabilityRows[35].payment, 12000);
});
test('Components allocate by standalone prices or are combined under the election', () => {
  const options = { leasePrice: '4', servicePrice: '1', leasePayment: '12500' };
  const s = lease('basic', { ...options, allocation: 'split' });
  near(s.PV, lease('basic').PV);
  near(line(s, '2026-12-31', 'Separate service expense'), 2500);
  near(line(s, '2026-12-31', 'Net lease cash outflow'), 10000);
  near(lease('basic', { ...options, allocation: 'combine' }).PV, s.PV * 1.25);
  balanced(s);
});
test('Multiple rate resets preserve reporting forecasts, rates and terminal cash flows', () => {
  const d = {
    modified: 'true',
    modType: 'reassessment_floating',
    modDate: '2027-01-01',
    newPayment: '11000',
    newIBR: '7',
    leaseTerm: '5',
    grv: '500',
  };
  const s = lease('basic', {
    ...d,
    eventCount: '3',
    event2modType: 'reassessment_grv',
    event2modDate: '2028-01-01',
    event2revisedGuarantee: '2000',
    event3modType: 'reassessment_cpi',
    event3modDate: '2029-01-01',
    event3paymentMode: 'index',
    event3oldIndex: '100',
    event3newIndex: '110',
  });
  assert.equal(s.work!.changes.length, 3);
  assert.deepEqual(report(s, '2027-12-31'), report(lease('basic', d), '2027-12-31'));
  near(s.work!.changes[1].rate, 0.07);
  near(s.work!.changes[1].remeasurement!, 1500 / 1.07 ** 3);
  near(s.work!.changes[2].beforeRent!, 12100 + 12100 / 1.07 + 2000 / 1.07 ** 2);
  near(line(s, '2027-12-31', 'Undiscounted payments'), 33500);
  near(line(s, '2028-12-31', 'Undiscounted payments'), 24000);
  balanced(s);
});
test('Reassessment reduction in excess of ROU goes to profit or loss', () => {
  const s = lease('basic', {
    timing: 'arrears',
    lesseeIncentives: '20000',
    modified: 'true',
    modType: 'reassessment_cpi',
    modDate: '2027-01-01',
    newPayment: '0',
  });
  const c = s.modData!;
  near(c.newROU, 0);
  near(c.gainLoss, c.oldLiability - c.oldROU);
  near(net(s, 'Remeasurement gain'), -c.gainLoss);
  balanced(s);
});
test('Ownership transfers net book value to PPE and depreciation continues to residual', () => {
  const s = lease('basic', { purchaseOption: '6000', usefulLife: '5', residualAsset: '3000' });
  near(line(s, '2028-12-31', 'Closing carrying amount'), 0);
  near(line(s, '2028-12-31', 'Carrying amount of owned asset'), s.rouRows[2].closing);
  near(net(s, 'Owned asset'), 3000);
  balanced(s);
});
test('Restoration provision uses its own discount rate and settlement difference', () => {
  const s = lease('company');
  near(s.work!.provision[2].opening, 2500 * 1.05 ** 2);
  near(net(s, 'Restoration provision'), 0);
  near(net(s, 'Restoration finance cost'), 2500 * (1.05 ** 3 - 1));
  near(net(s, 'Restoration settlement loss / gain'), 2900 - 2500 * 1.05 ** 3);
});
test('IAS 36 reversals are capped by the depreciated amount without impairment', () => {
  const s = lease('basic', { valueOn: 'true', valueSeries: '1=12000, 2=20000R' });
  near(s.rouRows[1].depreciation, 6000);
  near(s.rouRows[1].closing, s.ROUAsset / 3);
  near(s.rouRows[1].pnl!, s.ROUAsset / 3 - 6000);
  balanced(s);
});
test('IAS 16 surplus is used first, IAS 40 fair value has no depreciation', () => {
  const a = lease('basic', { assetModel: 'revaluation', valueOn: 'true', valueSeries: '1=22000, 2=5000' });
  near(a.rouRows[0].oci!, 22000 - (a.ROUAsset * 2) / 3);
  near(net(a, 'Revaluation surplus (OCI)'), 0);
  const b = lease('basic', { assetModel: 'fair', valueSeries: '1=26000, 2=17000, 3=0' });
  near(b.rouRows[1].depreciation, 0);
  near(b.rouRows[1].pnl!, -9000);
  balanced(a);
  balanced(b);
});
test('Short-term and low-value elections spread net stepped rent and reject a purchase option', () => {
  const patch = {
    termUnit: 'months',
    leaseTerm: '12',
    frequency: 'Monthly',
    paymentPlan: 'custom',
    leasePayments: '0 x 2, 1200 x 10',
    extraPrepaid: '300',
    lesseeIncentives: '600',
    exemptionType: 'shortterm',
  };
  const s = lease('basic', patch);
  near(s.kpis.periodicExpense, 975);
  near(line(s, '2026-12-31', 'Rent expense'), 11700);
  near(s.PV, 0);
  balanced(s);
  balanced(lease('basic', { ...patch, exemptionType: 'lowvalue' }));
  assert.throws(() => lease('basic', { ...patch, hasOption: 'true' }), /purchase option/);
});
test('Interim accounting splits postings at both report boundaries without changing contract totals', () => {
  const s = lease('basic', { reportingDate: '2026-06-30', reportFrom: '2026-04-01' });
  const end = report(s, '2026-06-30');
  assert.equal(end.from, '2026-04-01');
  near(line(s, end.date, 'Interest expense'), (s.PV * 0.1 * 91) / 365);
  near(line(s, end.date, 'Lease liability'), -net(s, 'Lease liability', end.date));
  near(line(s, end.date, 'Closing carrying amount'), net(s, 'Right-of-use asset', end.date));
  balanced(s);
});
test('Late full termination removes both balances and future maturities', () => {
  const s = lease('index', {
    eventCount: '2',
    event2modType: 'termination',
    event2modDate: '2030-01-01',
    event2scopePct: '100',
    event2penalty: '750',
  });
  near(line(s, '2030-01-01', 'Lease liability'), 0);
  near(line(s, '2030-01-01', 'Closing carrying amount'), 0);
  near(line(s, '2030-01-01', 'Undiscounted payments'), 0);
  near(line(s, '2030-12-31', 'Net lease cash outflow'), 750);
  balanced(s);
});
test('Saved inputs and Excel carry changes and journals without duplicating the advance', () => {
  const s = run('lessee', restore(JSON.parse(JSON.stringify(draft('index')))));
  const wb = workbook(s, 'Company', '2028-12-31');
  const data = XLSX.read(XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' }));
  for (const table of tables(s)) assert.ok(data.Sheets[table.title], table.title);
  near(data.Sheets.Changes.D5.v, 366464.16);
  near(data.Sheets['Initial measurement'].B6.v, 355391.08);
  assert.ok(data.Sheets.Extracts);
});
test('Invalid terms, overlapping changes, unsupported combinations and malformed inputs fail explicitly', () => {
  const bad: Draft[] = [
    { extraPrepaid: '50', prepaymentDate: '2027-01-01' },
    { allocation: 'split', servicePrice: '10', leasePrice: '0' },
    { paymentPlan: 'custom', leasePayments: '12,0' },
    { valueOn: 'true', valueSeries: '1=100R' },
    { reportFrom: '2027-02-01' },
    { modified: 'true', modDate: '2026-04-01', newTerm: '1', newIBR: '5', newPayment: '35' },
    {
      modified: 'true',
      modDate: '2027-01-01',
      newTerm: '2',
      newIBR: '6',
      newPayment: '35',
      eventCount: '2',
      event2modDate: '2027-01-01',
      event2modType: 'reassessment_grv',
      event2revisedGuarantee: '300',
    },
  ];
  for (const p of bad) assert.throws(() => lease('basic', p));
  assert.throws(() => series('5 x 100000000', 'rent'));
  assert.throws(() => series('10,,20', 'rent'));
  const a = draft('index', {
    eventCount: '2',
    event2modType: 'termination',
    event2modDate: '2029-01-01',
    event2scopePct: '100',
  });
  const b = { ...a, ...eventPatch(a, 'removeEvent', '0') };
  assert.equal(run('lessee', b).modData!.scope, 1);
});
test('Lease identification and enforceable term checks include only assessed optional periods', () => {
  const options = {
    checkScope: 'true',
    inScope: 'yes',
    identified: 'yes',
    benefits: 'yes',
    directs: 'yes',
    termOptions: 'true',
    afterBreak: '2',
    avoidBreak: 'true',
    extensionTerm: '4',
  };
  assert.equal(lease('basic', options).n, 5);
  assert.equal(lease('basic', { ...options, exerciseExtension: 'true' }).n, 9);
  assert.equal(lease('basic', { ...options, avoidBreak: 'false' }).n, 3);
  assert.throws(() => lease('basic', { ...options, directs: 'no' }), /directs/);
  assert.throws(
    () => lease('basic', { ...options, exerciseExtension: 'true', avoidBreak: 'false' }),
    /break/,
  );
  assert.throws(() => lease('basic', { exemptionType: 'lowvalue', ineligibleLow: 'true' }), /low-value/);
});
test('Legacy scope data must be reassessed before recalculating a surrender', () => {
  const original = draft('space');
  delete original.scopeVersion;
  const saved = restore(original);
  assert.throws(() => run('lessee', saved), /physical percentage/);
  near(run('lessee', { ...saved, reviewOldScope: 'false' }).modData!.gainLoss, 13308, 0.5);
});
test('Semi-annual payments, stepped interest, purchase reassessment and residual removal', () => {
  const s = lease('basic', {
    termUnit: 'months',
    leaseTerm: '30',
    frequency: 'Semi-annually',
    timing: 'arrears',
    grv: '1200',
    modified: 'true',
    modType: 'reassessment_term',
    modDate: '2027-01-01',
    newTerm: '18',
    newTermUnit: 'months',
    newPayment: '9000',
    newIBR: '8',
    revisedGuarantee: '0',
    revisedOption: '4000',
    revisedLife: '4',
  });
  near(s.modData!.newLiability, annuity(9000, 0.04, 3) + 4000 / 1.04 ** 3);
  assert.equal(s.n, 5);
  assert.equal(s.rouRows.length, 10);
  balanced(s);
});

test('Appendix A: derive the rate from lessor inputs while measuring only expected guarantee payments', () => {
  const s = lease('implied');
  const r = s.rate;
  near(annuity(10000, r, 3) + 5000 / (1 + r) ** 3, 28500, 1e-7);
  near(s.PV, annuity(10000, r, 3) + 800 / (1 + r) ** 3, 1e-7);
  const lower = lease('implied', { grv: '0' });
  near(lower.rate, r, 1e-10);
  near(s.PV - lower.PV, 800 / (1 + r) ** 3);
  assert.throws(() => lease('implied', { grv: '4500' }), /total guaranteed/);
  assert.throws(() => lease('implied', { lessorDirectCosts: '' }), /lessor/);
  assert.throws(() => lease('implied', { allocation: 'combine' }), /Separate/);
  assert.throws(() => lease('implied', { underlyingFairValue: '60000' }), /non-negative rate/);
  const advance = lease('implied', {
    timing: 'advance',
    lesseeIncentives: '200',
    extraPrepaid: '100',
    allocation: 'split',
    leasePrice: '4',
    servicePrice: '1',
    leasePayment: '12500',
  });
  near(annuity(10000, advance.rate, 2) + 10000 - 200 + 100 + 5000 / (1 + advance.rate) ** 3, 28500, 1e-7);
  balanced(advance);
});

test('Interim posted balances agree to cents for partial periods and a leap day', () => {
  for (const timing of ['advance', 'arrears']) {
    for (const reportingDate of ['2024-02-29', '2024-04-07', '2025-05-16', '2026-09-24']) {
      const s = lease('company', {
        timing,
        commencementDate: '2024-01-31',
        reportingDate,
        leasePayment: '10449.37',
        ibr: '7.65',
        valueOn: 'false',
      });
      near(line(s, reportingDate, 'Closing carrying amount'), net(s, 'Right-of-use asset', reportingDate));
      near(line(s, reportingDate, 'Lease liability'), -net(s, 'Lease liability', reportingDate));
      near(line(s, reportingDate, 'Closing provision'), -net(s, 'Restoration provision', reportingDate));
      balanced(s);
    }
  }
});

test('An exempt short-term head lease can have a sublease, low value cannot', () => {
  const d = {
    leaseTerm: '1',
    exemptionType: 'shortterm',
    subletOn: 'true',
    subletSeries: '3000',
    creditsOn: 'true',
    creditSeries: '1000',
    allocation: 'split',
    leasePrice: '3',
    servicePrice: '1',
  };
  const s = lease('basic', d);
  near(line(s, '2026-12-31', 'Operating sublease income'), 3000);
  near(line(s, '2026-12-31', 'Rent expense'), 6500);
  assert.deepEqual(
    tables(s)
      .find((t) => t.title === 'Allocation')!
      .rows[0].slice(1),
    [10000, 2500, 7500, 1000, 6500],
  );
  assert.throws(() => lease('basic', { ...d, exemptionType: 'lowvalue' }), /sublet/);
  balanced(s);
});

test('An investment property extract requires a fair value at the specified reporting date', () => {
  const d = { assetModel: 'fair', valueSeries: '2=8000,3=0' };
  assert.throws(() => lease('basic', d), /fair value/);
  const s = lease('basic', { ...d, reportingDate: '' });
  assert.throws(() => report(s, '2026-12-31'), /fair value/);
  near(line(s, '2027-12-31', 'Closing carrying amount'), 8000);
});
