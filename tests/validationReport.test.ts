import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSchedule, validationReport } from '../lib/validationReport';
import { scenarios, scenarioDraft, linkedScenario } from '../lib/scenarios';
import { run } from '../lib/workspace';
import { validationSearch } from '../lib/pageSearch';

const report = validationReport();

test('reference searches do not treat a lease term as an example number', () => {
  for (const query of ['IE18', 'ie 18', 'Illustrative example 18']) {
    assert.ok(validationSearch(query)('IFRS 16 · Example 18', 'ie18'));
    assert.equal(validationSearch(query)('IFRS 16 · Example 24', '18 years', 'ie24'), false);
  }
  assert.ok(validationSearch('EY 20')('EY · Illustration 20', 'ref20'));
  assert.ok(validationSearch('Sale and leaseback')('Sale & leaseback'));
});

test('every public check resolves to a unique working preset and has a traceable reference', () => {
  const ids = new Set<string>();
  for (const item of report.comparisons) {
    assert.match(item.id, /^[a-z0-9-]+$/);
    assert.ok(!ids.has(item.id));
    ids.add(item.id);
    assert.ok(item.reference && item.publication && item.facts && item.method);
    if (item.href) assert.match(item.href, /^https:\/\/.+#page=\d+$/);
    const params = new URLSearchParams({ tab: item.mode, example: item.key });
    const preset = linkedScenario(params);
    assert.ok(preset);
    assert.ok(report.examples.some((e) => e.mode === item.mode && e.key === item.key));
    const labels = item.readings.map((r) => r.label);
    assert.equal(new Set(labels).size, labels.length);
  }
  assert.equal(ids.size, 14);
  assert.equal(report.figures, 68);
  assert.equal(report.examples.length, scenarios.length);
  assert.equal(report.rows, 407);
  assert.equal(report.entries, 1305);
  assert.equal(report.flagged, 0);
  for (const result of report.examples) {
    assert.deepEqual(result.issues, [], result.id);
    assert.ok(result.rows > 0 && result.entries > 0);
  }
});

test('source differences remain visible, including differences from rounding between steps', () => {
  const actual = report.comparisons.flatMap((item) =>
    item.readings
      .filter((reading) => reading.difference)
      .map((reading) => [item.id, reading.label, reading.published, reading.difference]),
  );
  assert.equal(report.differences, actual.length);
  assert.deepEqual(actual, [
    ['ie13', 'Increase in liability', 192012, -1],
    ['ie19', 'Reduction in liability', 31717, 1],
    ['kpmg-16', 'Year five accrued rent', 27081, 1],
    ['kpmg-16', 'Year six accrued rent', 24373, 1],
    ['ie24', 'PV of all payments', 1459200, -1],
    ['ie24', 'Lease liability', 1259200, -1],
    ['ie24', 'Gain on rights transferred', 240355, 1],
  ]);
});

// Derive amounts independently of run(), the preset builder and all production PV helpers.
const pv = (cash: number, years: number, rate: number, offset = 0) =>
  Array.from({ length: years }, (_, i) => cash / (1 + rate) ** (i + 1 + offset)).reduce((a, b) => a + b, 0);

function verify(id: string, numbers: number[]) {
  const item = report.comparisons.find((c) => c.id === id);
  assert.ok(item, id);
  assert.equal(item.readings.length, numbers.length);
  item.readings.forEach(({ label, actual }, i) => {
    assert.ok(
      Math.abs(actual - numbers[i]) < 0.005,
      id + ' / ' + label + ' / ' + actual + ' vs ' + numbers[i],
    );
  });
}

test('lessee cases reconcile to dated cash flows, direct costs, sales and partial terminations', () => {
  const start = pv(50000, 9, 0.05);
  const before = pv(50000, 4, 0.05, -1);
  const renewed = pv(50000, 4, 0.06, -1) + pv(55000, 5, 0.06, 3);
  verify('ie13', [start, start + 65000, before, renewed, renewed - before]);
  const prior = pv(50000, 8, 0.05, -1);
  const indexed = pv((50000 * 135) / 125, 8, 0.05, -1);
  verify('ie14a', [start, prior, indexed, indexed - prior, 54000]);
  verify('ie14b', [start, start + 50000, 800000 * 0.01]);
  const old = pv(100000, 4, 0.06);
  const revised = pv(100000, 8, 0.07);
  verify('ie16', [old, revised, revised - old]);
  const half = pv(50000, 5, 0.06) / 2;
  const asset = pv(50000, 10, 0.06) / 4;
  const remaining = pv(30000, 5, 0.05);
  verify('ie17', [half, asset, half - asset, remaining - half, remaining]);
  const tail = pv(100000, 2, 0.06, 3);
  const time = pv(100000, 10, 0.06) * 0.2;
  verify('ie18', [tail, time, tail - time, pv(150000, 3, 0.07)]);
  const original = pv(100000, 5, 0.06);
  const reduction = pv(95000, 5, 0.07);
  verify('ie19', [original, reduction, original - reduction]);
  const area = pv(100000, 4, 0.07) / 4;
  const removed = pv(100000, 10, 0.07) / 10;
  verify('kpmg-3', [area, removed, area - removed, pv(75000, 4, 0.08)]);
});

test('both lessor rates solve their cash flows and the office extension carries accrued rent', () => {
  const advance = 0.06621906294952573;
  assert.ok(Math.abs(pv(2100, 5, advance, -1) + 1000 / (1 + advance) ** 5 - 10000) < 1e-6);
  const first = 7900 * (1 + advance);
  verify('ey-18', [10000, 7900 * advance, first, (first - 2100) * advance]);
  const rate = 0.10078260919749834;
  assert.ok(Math.abs(pv(15000, 10, rate) + 50000 / (1 + rate) ** 10 - 111000) < 1e-6);
  const residual = 20000 / (1 + rate) ** 10;
  verify('ey-20', [
    111000,
    111000 - residual,
    100000 - residual,
    11000,
    111000 * rate,
    96000 + 111000 * rate,
  ]);
  const total = (years: number) =>
    Array.from({ length: years }, (_, i) => Math.round(10000000 * 1.02 ** i) / 100).reduce(
      (a, b) => a + b,
      0,
    );
  const income = total(10) / 10;
  const accrued = income * 5 - total(5);
  const revised = 110000 - accrued / 10;
  verify('kpmg-16', [income, income - 100000, accrued, revised, accrued + revised - 110000]);
});

test('sale and leaseback separates the loan and both year two journal variances', () => {
  const full = pv(120000, 18, 0.045);
  const retained = (full - 200000) / 1800000;
  const loan = 200000 / pv(1, 18, 0.045);
  verify('ie24', [
    full,
    200000,
    full - 200000,
    1000000 * retained,
    800000 * (1 - retained),
    120000 - loan,
    loan,
  ]);
  const level = 450000 / pv(1, 5, 0.03);
  for (const [id, rent1, rent2] of [
    ['expected', 95902, 98124],
    ['equal', level, level],
  ] as const) {
    const end = 450000 * 1.03 - rent1;
    verify('ie25-' + id, [450000, 250000, 600000, end, rent2, end * 0.03, 99321 - rent2]);
  }
});

test('a balanced total cannot conceal errors across journal groups, books or payment periods', () => {
  const load = () => {
    const preset = scenarios.find((s) => s.key === 'example24')!;
    return run(preset.mode, scenarioDraft(preset));
  };
  const s = load();
  const debit = s.journalEntries.find((j) => j.debit)!;
  const next = s.journalEntries.find((j) => j.debit && j.group !== debit.group)!;
  debit.debit! += 0.01;
  next.debit! -= 0.01;
  assert.equal(checkSchedule(s).issues.length, 2);
  const other = load();
  other.sale!.buyerJournal[0].debit = NaN;
  assert.ok(checkSchedule(other).issues.some((issue) => issue.includes('Buyer journal')));
  const flow = load();
  flow.liabilityRows[2].payment += 0.01;
  flow.liabilityRows[3].payment -= 0.01;
  assert.equal(checkSchedule(flow).issues.length, 2);
  const closing = load();
  closing.liabilityRows.at(-1)!.closingBalance += 1;
  assert.ok(checkSchedule(closing).issues.some((issue) => issue.includes('closing balance')));
});
