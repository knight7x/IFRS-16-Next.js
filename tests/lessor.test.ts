import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { run, example, blank, restore, type Draft } from '../lib/workspace';
import { lessorExamples, lessorExample } from '../lib/lessorExamples';
import { report } from '../lib/reporting';
import { tables } from '../lib/tables';
import { workbook } from '../lib/export';
import { money } from '../lib/lesseeJournal';
import type { Schedule } from '../lib/types';

function calc(patch: Draft = {}, key = 'basic') {
  return run('lessor', { ...example('lessor', blank()), ...lessorExample(key), ...patch });
}
const near = (a: number, b: number, precision = 0.000001) =>
  assert.ok(Math.abs(a - b) < precision, a + ' differs from ' + b);
function line(s: Schedule, label: string, cut = '2026-12-31') {
  const result = report(s, cut)
    .sections.flatMap((x) => x.items)
    .find(([k]) => k === label);
  assert.ok(result, 'Missing ' + label);
  return result[1];
}
function ledger(s: Schedule, name: string, through = '9999-12-31') {
  return money(
    s.journalEntries
      .filter((r) => r.account === name && r.date <= through)
      .reduce((t, r) => t + (r.debit ?? 0) - (r.credit ?? 0), 0),
  );
}

test('IFRS 16.94 separates payment finance income and discounted unguaranteed residual', () => {
  const s = calc({}, 'residual');
  near(s.PV, 10000 / 1.1 + 15000 / 1.1 ** 2);
  near(line(s, 'Undiscounted payments'), 13000);
  near(line(s, 'Less unearned income on payments'), -1181.82);
  near(line(s, 'Unguaranteed residual'), 1818.18);
  near(line(s, 'Net investment before loss allowance'), 13636.36);
  near(line(s, 'Unguaranteed residual', '2027-12-31'), 0);
  near(line(s, 'Undiscounted payments', '2027-12-31'), 0);
});

test('The terminal guarantee pays only the shortfall. An asset return is non-cash', () => {
  for (const [value, cash, gain] of [
    ['', 0, 0],
    ['2000', 1000, -2000],
    ['0', 3000, -2000],
    ['6000', 0, 1000],
  ] as const) {
    const s = calc({ returnedValue: value }, 'residual');
    near(line(s, 'Lease receipts', '2027-12-31'), 10000 + cash);
    near(line(s, 'Settlement gain / (loss)', '2027-12-31'), gain);
    near(ledger(s, 'Net investment in lease'), 0);
    near(ledger(s, 'Returned asset'), Number(value || 5000));
    near(ledger(s, 'Cash / bank'), 20000 + cash);
  }
});

test('IFRS 16.70 distinguishes option exercise, title transfer and termination', () => {
  const purchase = calc(
    { term: '1', exercise: '2500', leaseIncentives: '0', urv: '1200', grv: '330' },
    'purchase',
  );
  near(purchase.PV, 27500 / 1.08);
  near(line(purchase, 'Cash at expiry'), 2500);
  near(ledger(purchase, 'Returned asset'), 0);
  const transfer = calc({ term: '1', endAction: 'transfer' });
  near(transfer.PV, 25000 / 1.08);
  const penalty = calc({ term: '1', endAction: 'penalty', endPenalty: '1500' });
  near(penalty.PV, 31500 / 1.08);
  near(line(penalty, 'Cash at expiry'), 1500);
  near(ledger(penalty, 'Returned asset'), 5000);
});

test('A financier solves the implicit rate after upfront incentives and direct costs', () => {
  const s = calc({ carrying: '92000' }, 'advance');
  near(s.PV, 100000 + 600 + 900 - 9500);
  near(
    s.PV,
    Array.from({ length: 11 }, (_, i) => 9500 / (1 + s.rate) ** (i + 1)).reduce((a, b) => a + b, 0) +
      4000 / (1 + s.rate) ** 12,
  );
  near(ledger(s, 'Gain / loss on transfer'), -8000);
  near(ledger(s, 'Cash / bank', s.commencementDate), 8000);
  assert.throws(() => calc({ fairValue: '45000' }), /implies fair value/);
});

test('IFRS 16.71–74 dealer uses market-rate revenue when lower, expenses selling costs once', () => {
  const s = calc({ fairValue: '160000' }, 'dealer');
  const revenue = (25000 * (1 - 1.06 ** -5)) / 0.06;
  near(s.lessor!.sale!.revenue, revenue);
  near(s.dealerProfit!, revenue - 75000 + 5000 / 1.06 ** 5);
  near(ledger(s, 'Selling costs'), 500);
  near(s.rate, 0.06);
  const capped = calc({}, 'dealer');
  near(capped.lessor!.sale!.revenue, 90000);
  near(capped.PV, 90000 + 5000 / 1.06 ** 5);
  near(ledger(capped, 'Net investment in lease'), 0);
  near(line(capped, 'Selling profit'), 18736.29);
});

test('IFRS 16.77 lower residual affects only the revised periods and is separate from ECL', () => {
  const s = calc({}, 'reduction'),
    base = calc();
  near(line(s, 'Unguaranteed residual', '2027-12-31'), line(base, 'Unguaranteed residual', '2027-12-31'));
  near(s.lessor!.change!.after - s.lessor!.change!.before, -3000 / 1.08 ** 3);
  near(line(s, 'Unguaranteed residual', '2028-12-31'), money(2000 / 1.08 ** 2));
  near(ledger(s, 'Residual estimate loss'), money(3000 / 1.08 ** 3), 0.011);
  near(ledger(s, 'Loss allowance'), 0);
  assert.throws(() => calc({ revisedUrv: '6000' }, 'reduction'), /reduction/);
});

test('IFRS 9 allowance balances remain distinct from gross yield and reverse at settlement', () => {
  const s = calc({}, 'credit');
  near(s.PV, calc().PV);
  near(line(s, 'Closing allowance'), 950);
  near(line(s, 'Expense / (release)', '2027-12-31'), -170);
  near(line(s, 'Carrying amount'), line(s, 'Net investment') - 950);
  near(ledger(s, 'Loss allowance'), 0);
  near(ledger(s, 'Credit impairment expense'), 0);
  assert.throws(() => calc({ creditTargets: '0=999999' }), /exceeds/);
  assert.throws(() => calc({ creditTargets: '1=20,1=10' }), /one loss allowance/);
  assert.throws(() => calc({ creditTargets: '5=1' }), /Full settlement/);
});

test('Credit allowance targets with fractions of a cent settle to the rounded balance', () => {
  const s = calc({ creditTargets: '0=20.005,1=10.004' });
  near(line(s, 'Closing allowance'), 10);
  near(ledger(s, 'Loss allowance'), 0);
  near(ledger(s, 'Credit impairment expense'), 0);
});

test('IFRS 16.80(b) and IFRS 9.5.4.3 use the original rate before revised advance receipts', () => {
  for (const timing of ['advance', 'arrears']) {
    const s = calc({ timing }, 'revised'),
      c = s.lessor!.change!;
    const v = ((18000 * (1 - 1.08 ** -4)) / 0.08) * (timing === 'advance' ? 1.08 : 1) + 5000 / 1.08 ** 4;
    near(c.after, v);
    near(s.liabilityRows[2].interest, (v - (timing === 'advance' ? 18000 : 0)) * 0.08);
    near(line(s, 'Undiscounted payments', '2027-12-31'), 75000);
    near(line(s, 'Undiscounted payments', '2028-12-31'), 54000);
    near(line(s, 'Modification gain / (loss)', '2028-12-31'), money(c.after) - money(c.before));
    near(ledger(s, 'Net investment in lease'), 0);
  }
});

test('IFRS 16.79 treats an additional asset at a stand-alone price separately', () => {
  const s = calc({}, 'additional');
  assert.deepEqual(s.liabilityRows, calc().liabilityRows);
  const extra = s.separateLeases![0];
  assert.equal(extra.commencementDate, '2027-01-01');
  near(extra.PV, (18000 * (1 - 1.06 ** -3)) / 0.06 + 2000 / 1.06 ** 3);
  near(ledger(extra, 'Net investment in lease'), 0);
});

test('IFRS 16.80(a) transfers net investment to a replacement operating asset', () => {
  const s = calc({}, 'replace'),
    extra = s.separateLeases![0],
    value = calc().liabilityRows[1].closingBalance;
  near(line(s, 'Net investment', '2027-12-31'), money(value));
  near(line(s, 'Net investment', '2028-01-01'), 0);
  near(line(s, 'Transfer to operating lease', '2028-12-31'), -money(value));
  near(line(s, 'Undiscounted payments', '2028-12-31'), 0);
  near(
    ledger(s, 'Underlying asset', '2028-01-01') - ledger(s, 'Underlying asset', '2027-12-31'),
    money(value),
  );
  near(extra.assetCost!, value);
  near(extra.rouRows[0].depreciation, (value - 5000) / 6);
  near(line(extra, 'Fixed rent collected', '2028-12-31'), 9500);
});

test('IFRS 16.87 carries accrued and prepaid amounts into a new operating lease', () => {
  const s = calc({}, 'review');
  near(s.rentalRows![0].closing, 7000);
  near(s.rentalRows![1].income, (4 * 9500 - 1000 - 7000) / 4);
  near(s.rouRows[1].idcExpense, (800 + 250) / 4);
  near(line(s, 'Undiscounted payments'), 20000);
  near(line(s, 'Undiscounted payments', '2027-12-31'), 28500);
  near(ledger(s, 'Accrued / deferred rental income'), 0);
  near(ledger(s, 'Capitalised initial direct costs'), 0);
  const prepaid = calc({ customPayments: '15000,0,0', leaseIncentives: '0' }, 'review');
  near(prepaid.rentalRows![0].closing, -10000);
  near(prepaid.rentalRows![1].income, (38000 - 1000 + 10000) / 4);
});

test('IFRS 16.17 distinct services, index differences and contingent payments stay separate', () => {
  const s = calc({ reportFrom: '' }, 'split');
  near(line(s, 'Rental income'), 8000);
  near(line(s, 'Variable income unrelated to an index or rate'), 400);
  near(line(s, 'Index or rate differences', '2027-12-31'), 160);
  near(line(s, 'Service revenue'), 2000);
  near(line(s, 'Net cash movement'), 9200);
  near(line(s, 'Undiscounted payments'), 16000);
  const f = calc({
    allocation: 'split',
    leasePrice: '4',
    servicePrice: '1',
    variableRent: '500 x 5',
    indexRent: '0, -100 x 4',
  });
  near(f.PV, calc({ paymentAmount: '20000' }).PV);
  near(line(f, 'Total variable income outside investment', '2027-12-31'), 400);
  near(ledger(f, 'Service contract balance'), 0);
});

test('IFRS 16.81–86 alternative benefit patterns, land and impairment reversals', () => {
  const s = calc({}, 'weighted');
  assert.deepEqual(
    s.rentalRows!.map((r) => r.income),
    [15000, 9000, 6000],
  );
  assert.deepEqual(
    s.rouRows.map((r) => r.idcExpense),
    [600, 360, 240],
  );
  const impaired = calc({}, 'impairment');
  near(impaired.rouRows[0].closing, 43000);
  near(impaired.rouRows[2].closing, 64000 - 7500 * 3 + (1200 * 2) / 5);
  near(ledger(impaired, 'Capitalised initial direct costs'), 0);
  const land = calc({ depreciationMethod: 'Land' }, 'stepped');
  near(land.rouRows[0].depreciation, 0);
  near(land.rouRows.at(-1)!.closing, 64000);
  near(ledger(land, 'Rental income'), -25000);
  near(ledger(land, 'Accrued / deferred rental income'), 0);
});

test('Interim journal cut-offs reconcile through leap day and do not duplicate advance cash', () => {
  const s = calc({
    commencementDate: '2024-01-31',
    reportingDate: '2024-02-29',
    reportFrom: '2024-02-15',
    timing: 'advance',
  });
  const date = '2024-02-29';
  near(ledger(s, 'Net investment in lease', date), money(s.PV * (1 + (0.08 * 30) / 366)));
  near(line(s, 'Net investment', date), ledger(s, 'Net investment in lease', date));
  near(line(s, 'Lease receipts', date), 0);
  near(
    line(s, 'Finance income', date),
    -ledger(s, 'Finance income', date) + ledger(s, 'Finance income', '2024-02-14'),
  );
  assert.throws(() => calc({ reportFrom: '2027-01-01' }), /reporting start/);
});

test('Rent accrual clears down to cents on recurring decimals and half-cent ties', () => {
  const s = calc({
    classification: 'operating',
    assetCost: '180345.75',
    usefulLife: '24',
    operatingIdc: '259.41',
    term: '8',
    allocation: 'split',
    leasePrice: '7',
    servicePrice: '3',
    timing: 'advance',
    rentEscalation: '7',
    leaseIncentives: '0.20',
    paymentAmount: '4511.76',
  });
  for (const r of s.rentalRows!)
    near(ledger(s, 'Accrued / deferred rental income', r.date), money(r.closing));
  near(ledger(s, 'Accrued / deferred rental income'), 0);
  near(ledger(s, 'Capitalised initial direct costs'), 0);
});

test('Five annual maturity buckets plus a tail exclude unguaranteed returns and services', () => {
  const s = calc({ term: '8', grv: '3000', allocation: 'split', leasePrice: '4', servicePrice: '1' });
  for (const key of [
    'Within one year',
    'One to two years',
    'Two to three years',
    'Three to four years',
    'Four to five years',
  ])
    near(line(s, key), 20000);
  near(line(s, 'After five years'), 43000);
  near(line(s, 'Undiscounted payments'), 143000);
});

test('Fixed and irregular instalments agree with a forward-discounted independent calculation', () => {
  for (const [frequency, f] of [
    ['Annually', 1],
    ['Semi-annually', 2],
    ['Quarterly', 4],
    ['Monthly', 12],
  ] as const)
    for (const rateBasis of ['nominal', 'effective'])
      for (const timing of ['advance', 'arrears'])
        for (const rate of [0, 7.5, 15]) {
          const amounts = [1200, 0, 1000, 1000, 1500, 1700, 1837.49];
          const s = calc({
            term: '7',
            termUnit: 'periods',
            frequency,
            rateBasis,
            timing,
            implicitRate: String(rate),
            grv: '200',
            urv: '300',
            useCustomSchedule: 'true',
            customPayments: '1200,0,1000 x 2,1500,1700,1837.49',
          });
          const r = rateBasis === 'effective' ? (1 + rate / 100) ** (1 / f) - 1 : rate / 100 / f;
          const start = timing === 'advance' ? 0 : 1;
          const expected =
            amounts.reduce((v, c, i) => v + c / (1 + r) ** (i + start), 0) + 500 / (1 + r) ** 7;
          near(s.PV + s.upfront, expected);
          near(ledger(s, 'Net investment in lease'), 0);
        }
});

test('Invalid or ambiguous terms are rejected before calculation', () => {
  assert.throws(() => calc({ variableRent: '5,6' }), /5 amounts/);
  assert.throws(() => calc({ indexRent: '-25001 x 5' }), /decrease/);
  assert.throws(() => calc({ allocation: 'split', servicePrice: '0', leasePrice: '1' }), /positive/);
  assert.throws(() => calc({ changePeriod: '1' }, 'revised'), /effective period/);
  assert.throws(() => calc({ changeCount: '0' }, 'review'), /whole periods/);
  assert.throws(() => calc({ benefitWeights: '0 x 3' }, 'weighted'), /weights/);
  assert.throws(() => calc({ recoverable: '1=10,1=12' }, 'stepped'), /recoverable/);
});

test('All lessor examples round-trip through history, Excel and dated double-entry journals', () => {
  for (const key of Object.keys(lessorExamples)) {
    const d = { ...example('lessor', blank()), ...lessorExample(key) };
    const s = run('lessor', restore(d));
    const book = workbook(s, 'Example', d.reportingDate);
    const file = XLSX.read(XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }), { type: 'buffer' });
    for (const [i, lease] of [s, ...(s.separateLeases || [])].entries()) {
      const prefix = i ? 'Extra ' : '';
      for (const table of tables(lease)) {
        const sheet = file.Sheets[prefix + table.title];
        assert.ok(sheet, key + ' ' + table.title);
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
        assert.deepEqual(data[0], table.headers);
        assert.equal(data.length, table.rows.length + 1);
        assert.deepEqual(
          data.slice(1),
          table.rows.map((row) => row.map((v) => (v === 0 ? 0 : v))),
        );
      }
      const actual = XLSX.utils.sheet_to_json(file.Sheets[prefix + 'Extracts'], { header: 1 });
      for (const section of report(lease, d.reportingDate).sections)
        assert.ok(actual.some((row) => Array.isArray(row) && row[0] === section.title));
      const totals = new Map<number, number>();
      for (const j of lease.journalEntries) {
        assert.ok(j.description && j.account);
        totals.set(
          j.group,
          (totals.get(j.group) || 0) + Math.round(((j.debit || 0) - (j.credit || 0)) * 100),
        );
      }
      for (const value of totals.values()) assert.equal(value, 0);
    }
  }
});
test('IAS 40 separates investment property fair value from accrued rent and direct costs', () => {
  const s = calc({}, 'property');
  near(s.rouRows[0].closing, 520000);
  near(s.rouRows[0].depreciation, 0);
  near(line(s, 'Fair value gain / (loss)'), 19200);
  near(line(s, 'Fair value gain / (loss)', '2027-12-31'), 15400);
  near(line(s, 'Closing carrying amount', '2028-12-31'), 510000);
  near(ledger(s, 'Capitalised initial direct costs'), 0);
  assert.throws(() => report(s, '2027-06-30'), /fair value/);
  assert.throws(() => calc({ propertyValues: '1=510000' }, 'property'), /IAS 40/);
});
