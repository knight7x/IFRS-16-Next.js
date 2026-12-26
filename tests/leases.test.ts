import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { report } from '../lib/reporting';
import { blank, run, example, numeric, restore } from '../lib/workspace';
import { workbook } from '../lib/export';
import { calendar, days } from '../lib/schedule';
import { tables } from '../lib/tables';
import type { Schedule } from '../lib/types';

const lessee = example('lessee', blank());
const lessor = example('lessor', blank());
const sale = example('saleandleaseback', blank());
const close = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' ≠ ' + expected);
const calc = (values: Record<string, string> = {}) => run('lessee', { ...lessee, ...values });
const extract = (s: Schedule, date: string, label: string) => {
  const item = report(s, date)
    .sections.flatMap((g) => g.items)
    .find(([name]) => name === label);
  assert.ok(item, 'Missing line ' + label);
  return item[1];
};
function reconcile(s: Schedule) {
  const groups = new Map<number, number>();
  for (const line of s.journalEntries) {
    assert.ok(line.account && line.date && !!line.debit !== !!line.credit);
    groups.set(
      line.group,
      (groups.get(line.group) ?? 0) + Math.round(100 * ((line.debit ?? 0) - (line.credit ?? 0))),
    );
  }
  for (const n of groups.values()) assert.equal(n, 0);
  for (const rows of [s.liabilityRows, s.financingRows ?? []]) {
    if (!rows.length) continue;
    for (const [i, r] of rows.entries()) {
      close(r.openingBalance + r.interest - r.payment - r.terminal, r.closingBalance);
      if (i && s.modData?.date !== r.start) close(rows[i - 1].closingBalance, r.openingBalance);
      assert.ok(r.closingBalance >= 0 && r.interest >= 0 && r.paymentDate <= r.date);
    }
    if (!s.modData?.scope || s.modData.scope !== 1) close(rows.at(-1)!.closingBalance, 0);
  }
  for (const r of s.rouRows) close(r.opening - r.depreciation - r.idcExpense, r.closing);
}
test('advance excludes paid rent from liability and includes it once in ROU cost', () => {
  const s = calc({ lesseeIdc: '500', lesseeIncentives: '1000', lesseeDismantling: '200' });
  close(s.PV, 10000 / 1.1 + 10000 / 1.21);
  close(s.ROUAsset, s.PV + 9700);
  close(s.kpis.totalInterest, 30000 - 10000 - s.PV);
  close(s.liabilityRows[0].interest, s.PV * 0.1);
  close(extract(s, '2026-12-31', 'Current'), 10000);
  close(extract(s, '2026-12-31', 'Non-current'), 10000 / 1.1);
  reconcile(s);
});
test('zero rates and a single advance payment', () => {
  const s = calc({ ibr: '0', leaseTerm: '1' });
  assert.equal(s.PV, 0);
  assert.equal(s.ROUAsset, 10000);
  assert.equal(s.kpis.totalInterest, 0);
  reconcile(s);
});
test('arrears settle the guarantee once, on the final date', () => {
  const s = calc({ timing: 'arrears', grv: '2,000' });
  close(s.PV, 10000 / 1.1 + 10000 / 1.21 + 12000 / 1.331);
  assert.equal(s.liabilityRows.length, 3);
  assert.equal(s.liabilityRows.at(-1)!.terminal, 2000);
  assert.equal(s.kpis.totalPayments, 32000);
  reconcile(s);
});
test('ownership, option and shorter useful life control depreciation', () => {
  const s = calc({ purchaseOption: '5000', usefulLife: '5' });
  assert.equal(s.rouRows.length, 5);
  assert.equal(s.rouRows.at(-1)!.date, '2030-12-31');
  close(s.rouRows[0].depreciation, s.ROUAsset / 5);
  assert.equal(calc({ usefulLife: '2' }).rouRows.length, 2);
  assert.throws(() => calc({ ownershipTransfer: 'true' }));
  reconcile(s);
});
test('calendar is timezone independent and returns to the original anchor', () => {
  const p = calendar('2024-01-31', 3, 12);
  assert.equal(p[1].start, '2024-02-29');
  assert.equal(p[2].start, '2024-03-31');
  assert.equal(p[2].date, '2024-04-29');
  assert.equal(calendar('2024-01-01', 2, 12)[1].date, '2024-02-29');
});
test('reject invalid dates, fractional periods, malformed amounts and invalid exemptions', () => {
  const invalid: Record<string, string>[] = [
    { leaseTerm: '1.5' },
    { commencementDate: '2025-02-29' },
    { leaseTerm: '10000' },
    { leasePayment: '-20' },
    { leasePayment: '20xyz' },
    { ibr: '' },
    { exemptionType: 'shortterm' },
    { purchaseOption: '500', grv: '30' },
  ];
  for (const x of invalid) assert.throws(() => calc(x));
  assert.throws(() => numeric('1,23', 'amount'));
  assert.equal(numeric('12,345.678', 'amount'), 12345.678);
});
test('short-term exemption records expense, prepaid rent and zero liability', () => {
  const s = calc({ leaseTerm: '1', exemptionType: 'shortterm', lesseeIncentives: '500', ibr: '' });
  assert.equal(s.PV, 0);
  assert.equal(s.kpis.exemptExpense, 9500);
  assert.equal(s.rentalRows![0].closing, 0);
  assert.equal(extract(s, '2026-12-31', 'Rent expense'), 9500);
  reconcile(s);
});
const modification = {
  modified: 'true',
  modDate: '2027-01-01',
  newTerm: '2',
  newPayment: '9000',
  newIBR: '0',
};
test('a modification replaces old future periods and preserves prior extracts', () => {
  const s = calc(modification);
  close(s.modData!.newLiability, 9000);
  close(s.modData!.oldLiability, calc().liabilityRows[0].closingBalance);
  assert.deepEqual(report(s, '2026-12-31'), report(calc(), '2026-12-31'));
  assert.equal(s.kpis.totalPayments, 28000);
  assert.equal(s.liabilityRows.length, 3);
  close(extract(s, '2027-12-31', 'Closing carrying amount'), s.rouRows[1].closing);
  reconcile(s);
});
test('CPI holds original rate, floating changes use the new rate', () => {
  for (const modType of [
    'reassessment_cpi',
    'reassessment_floating',
    'reassessment_term',
    'scope_increase_modify',
  ]) {
    const s = calc({ ...modification, modType });
    close(s.modData!.rate, modType === 'reassessment_cpi' ? 0.1 : 0);
    reconcile(s);
  }
});
test('partial and full termination, separate lease', () => {
  const s = calc({ ...modification, modType: 'termination', scopePct: '100', penalty: '200' });
  assert.equal(s.liabilityRows.length, 1);
  close(s.modData!.gainLoss, s.modData!.oldLiability - s.modData!.oldROU - 200);
  close(extract(s, '2027-01-01', 'Lease liability'), 0);
  close(extract(s, '2027-01-01', 'Closing carrying amount'), 0);
  reconcile(s);
  reconcile(calc({ ...modification, modType: 'mixed_modification', scopePct: '30' }));
  const add = calc({ ...modification, modType: 'scope_increase_separate' });
  assert.deepEqual(add.liabilityRows, calc().liabilityRows);
  reconcile(add.additionalLeaseData!);
});
test('finance lessor uses actual stepped receipts, terminal residual and implied rate', () => {
  const s = run('lessor', {
    ...lessor,
    timing: 'advance',
    term: '2',
    useCustomSchedule: 'true',
    customPayments: '100, 200',
    grv: '10',
    urv: '20',
    implicitRate: '0',
    idc: '10',
    fairValue: '320',
  });
  assert.equal(s.PV, 230);
  assert.equal(s.kpis.grossInvestment, 230);
  close(extract(s, '2026-12-31', 'Undiscounted payments'), 210);
  close(extract(s, '2026-12-31', 'Unguaranteed residual'), 20);
  reconcile(s);
  const implied = run('lessor', {
    ...lessor,
    term: '1',
    paymentAmount: '110',
    idc: '10',
    fairValue: '90',
    urv: '0',
    rateMode: 'solve',
  });
  close(implied.rate, 0.1);
  assert.throws(() => run('lessor', { ...lessor, useCustomSchedule: 'true', customPayments: '100,200' }));
});
test('operating lessor accounts for escalation by year, incentives, costs and salvage', () => {
  const s = run('lessor', {
    ...lessor,
    classification: 'operating',
    frequency: 'Monthly',
    term: '2',
    paymentAmount: '100',
    assetCost: '6000',
    usefulLife: '1',
    residualValue: '500',
    operatingIdc: '120',
    leaseIncentives: '60',
    rentEscalation: '10',
  });
  close(s.rentalRows![12].cash, 110);
  close(s.rentalRows!.at(-1)!.closing, 0);
  close(extract(s, '2027-12-31', 'Rental income'), 1230);
  close(extract(s, '2027-12-31', 'Depreciation'), 0);
  close(s.rouRows.at(-1)!.closing, 500);
  reconcile(s);
});
test('dealer entries balance when the fair value cap binds', () => {
  const s = run('lessor', {
    ...lessor,
    lessorType: 'dealer',
    fairValue: '90000',
    marketRate: '6',
    dealerCost: '75000',
    idc: '500',
  });
  close(s.dealerProfit!, 90000 - 75000 + 5000 / 1.06 ** 5);
  reconcile(s);
});
test('sale and leaseback covers both sides of fair value, advance and arrears', () => {
  for (const salePrice of ['90000', '100000', '110000'])
    for (const timing of ['advance', 'arrears']) {
      const s = run('saleandleaseback', { ...sale, salePrice, timing });
      const gross = (10000 * (timing === 'advance' ? 1.1 : 1) * (1 - 1.1 ** -3)) / 0.1;
      const retained = (gross + 100000 - Number(salePrice)) / 100000;
      close(s.ROUAsset, 80000 * retained);
      close(s.profitLoss!, 20000 * (1 - retained));
      close(s.PV + s.financialLiability!, gross - (timing === 'advance' ? 10000 : 0));
      reconcile(s);
    }
});
test('failed sale retains the asset and recognises financing only', () => {
  const s = run('saleandleaseback', { ...sale, saleStatus: 'financing', salePrice: '24000' });
  assert.equal(s.ROUAsset, 0);
  assert.equal(s.kpis.profitLoss, 0);
  close(s.financialLiability!, 24000);
  reconcile(s);
});
test('monthly current split covers twelve principal payments, including accrued interest', () => {
  const s = calc({ timing: 'arrears', frequency: 'Monthly', ibr: '12', leasePayment: '100' });
  const end = '2026-12-31';
  const balance = s.liabilityRows[11].closingBalance;
  close(extract(s, end, 'Lease liability'), balance);
  close(extract(s, end, 'Non-current'), s.liabilityRows[23].closingBalance);
  close(extract(s, end, 'Within one year'), 1200);
  close(extract(s, '2027-01-15', 'Lease liability'), balance * (1 + (0.01 * 15) / 31));
  close(extract(s, '2028-12-31', 'Lease liability'), 0);
  assert.throws(() => report(s, '2025-12-31'));
});
test('history conversion and exported workbook use the same revised schedule', () => {
  const d = restore({ ...lessee, modification: { ...modification, newIBR: 0 } });
  const s = run('lessee', d);
  const w = workbook(s, '=Example', '2027-12-31');
  const result = XLSX.read(XLSX.write(w, { bookType: 'xlsx', type: 'buffer' }));
  assert.equal(result.Sheets.Summary.B1.t, 's');
  assert.ok(result.Sheets.Extracts);
  assert.equal(XLSX.utils.sheet_to_json(result.Sheets['Lease liability']).length, tables(s)[0].rows.length);
  assert.equal(result.Sheets['Lease liability'].C3.v, 9000);
});
test('independent discounted cash flows across frequencies, timings, terms and rate conventions', () => {
  for (const [frequency, f] of [
    ['Monthly', 12],
    ['Quarterly', 4],
    ['Annually', 1],
  ] as const)
    for (const timing of ['advance', 'arrears'])
      for (const rateBasis of ['nominal', 'effective'])
        for (const rate of [0, 0.00001, 4.5, 25])
          for (const years of [1, 3, 12]) {
            const s = calc({
              frequency,
              timing,
              rateBasis,
              leaseTerm: String(years),
              ibr: String(rate),
              grv: '3200',
            });
            const r = rateBasis === 'nominal' ? rate / 100 / f : (1 + rate / 100) ** (1 / f) - 1;
            let expected = 3200 / (1 + r) ** (years * f);
            for (let i = 1; i <= years * f - (timing === 'advance' ? 1 : 0); i++)
              expected += 10000 / (1 + r) ** i;
            close(s.PV, expected, 1e-4);
            assert.equal(days(s.liabilityRows.at(-1)!.date, 1), 2026 + years + '-01-01');
            reconcile(s);
          }
});
test('reject a retained right above fair value and unsupported financing', () => {
  assert.throws(() => run('saleandleaseback', { ...sale, payment: '55000' }), /retained right/);
  assert.throws(() => run('saleandleaseback', { ...sale, salePrice: '140000' }), /Financing exceeds/);
  assert.throws(() => run('saleandleaseback', { ...sale, saleStatus: 'financing' }), /non-negative rate/);
});
test('operating lease extracts stop before any unmodelled post-lease depreciation', () => {
  const s = run('lessor', { ...lessor, classification: 'operating', assetCost: '50000', usefulLife: '10' });
  close(extract(s, '2030-12-31', 'Closing carrying amount'), 25000);
  assert.throws(() => report(s, '2031-06-30'), /after expiry/);
  const wb = workbook(s, 'Company', '2031-06-30');
  assert.match(wb.Sheets.Extracts.B2.v, /after the lease/);
});
test('the first advance and subsequent payments enter cash flow exactly once', () => {
  const s = calc();
  close(extract(s, '2026-12-31', 'Lease payments including advances'), 10000);
  close(extract(s, '2026-12-31', 'Current'), 10000);
  close(extract(s, '2026-12-31', 'Non-current'), 10000 / 1.1);
  close(extract(s, '2027-12-31', 'Lease payments including advances'), 10000);
  close(extract(s, '2028-12-31', 'Lease payments including advances'), 10000);
});
