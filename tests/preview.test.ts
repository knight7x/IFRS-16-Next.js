import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blank, run } from '../lib/workspace';
import {
  optionsSummary,
  previewCalendar,
  previewFields,
  previewMetrics,
  displayAmount,
} from '../lib/preview';
import { scenarioDraft, scenarios, starter } from '../lib/scenarios';
import { inputForError } from '../lib/validation';
import type { Mode } from '../lib/types';

test('amount formatting preserves every digit and leaves incomplete or invalid values alone', () => {
  assert.equal(displayAmount('1234567890123.00400'), '1,234,567,890,123.00400');
  assert.equal(displayAmount('10000.'), '10,000.');
  assert.equal(displayAmount('0000.12'), '0,000.12');
  for (const raw of ['', '0', '100', '0.00000', '.1', '1,234', '1,2', '1 200', '10000x4', '-80', '12.3.1'])
    assert.equal(displayAmount(raw), raw);
});

test('each worked example fills its core fields and uses only the schedule figures for preview', () => {
  for (const s of scenarios) {
    const draft = scenarioDraft(s);
    const schedule = run(s.mode, draft);
    const core = previewFields(s.mode, draft);
    assert.ok(core.length >= 3);
    assert.equal(new Set(core.map((f) => f.name)).size, core.length);
    for (const f of core) assert.ok(draft[f.name]?.trim(), s.mode + ' ' + s.key + ' ' + f.name);
    const original = { ...schedule.kpis };
    const metrics = previewMetrics(schedule);
    assert.equal(metrics.length, 4);
    assert.deepEqual(Object.fromEntries(metrics), original);
    assert.deepEqual(schedule.kpis, original);
    if (schedule.work?.exemption) assert.equal(metrics[0][0], 'exemptExpense');
    const periods = previewCalendar(s.mode, draft);
    assert.equal(periods[0].start, schedule.commencementDate);
    if (!schedule.work?.changes.length && !schedule.lessor?.change && !schedule.sale?.change)
      assert.equal(periods.length, schedule.n);
  }
});

test('the input guide follows the selected accounting path without requesting hidden values', () => {
  const names = (mode: Mode, patch: Record<string, string>) =>
    previewFields(mode, { ...blank(), ...patch }).map((f) => f.name);
  assert.deepEqual(names('lessee', {}), ['commencementDate', 'leaseTerm', 'leasePayment', 'ibr']);
  assert.deepEqual(names('lessee', { exemptionType: 'shortterm', paymentPlan: 'custom' }), [
    'commencementDate',
    'leaseTerm',
    'leasePayments',
  ]);
  assert.deepEqual(names('lessee', { discountSource: 'solve' }).slice(3), [
    'underlyingFairValue',
    'lessorDirectCosts',
    'totalGuaranteed',
    'unguaranteed',
  ]);
  assert.deepEqual(
    names('lessor', { classification: 'operating', depreciationMethod: 'Land', useCustomSchedule: 'true' }),
    ['commencementDate', 'term', 'customPayments', 'assetCost'],
  );
  assert.deepEqual(names('lessor', { lessorType: 'dealer', rateMode: 'solve' }).slice(-3), [
    'dealerCost',
    'marketRate',
    'fairValue',
  ]);
  assert.deepEqual(names('saleandleaseback', {}), ['saleStatus']);
  assert.deepEqual(names('saleandleaseback', { saleStatus: 'financing' }), [
    'saleStatus',
    'nbv',
    'salePrice',
    'transDate',
    'term',
    'payment',
  ]);
  assert.deepEqual(
    names('saleandleaseback', {
      saleStatus: 'sale',
      pricingBasis: 'rent',
      rentInput: 'series',
      rateSource: 'implicit',
    }).slice(-2),
    ['marketPayments', 'implicitRate'],
  );
});

test('calendar preview honours whole periods, date validity and term options', () => {
  const d = {
    ...blank(),
    commencementDate: '2024-01-01',
    leaseTerm: '1',
    termUnit: 'months',
    termOptions: 'true',
    extensionTerm: '1',
    exerciseExtension: 'true',
  };
  assert.equal(previewCalendar('lessee', d).at(-1)?.date, '2024-02-29');
  assert.equal(previewCalendar('lessee', { ...d, exerciseExtension: 'false' }).at(-1)?.date, '2024-01-31');
  assert.deepEqual(previewCalendar('lessee', { ...d, commencementDate: '2024-02-31' }), []);
  assert.deepEqual(previewCalendar('lessor', { ...d, term: '1.5' }), []);
  assert.deepEqual(previewCalendar('saleandleaseback', { ...d, term: '12', transDate: '2025-01-01' }), []);
  assert.equal(previewCalendar('lessor', { ...d, term: '1,200' }).length, 1200);
  assert.deepEqual(previewCalendar('lessor', { ...d, term: '1,201' }), []);
});

test('invalid custom lists link to the correct visible input', () => {
  const cases: [Mode, string, string, string][] = [
    ['lessee', 'paymentPlan', 'custom', 'leasePayments'],
    ['lessor', 'useCustomSchedule', 'true', 'customPayments'],
    ['saleandleaseback', 'paymentPlan', 'series', 'salePayments'],
  ];
  for (const [mode, setting, value, field] of cases) {
    const draft = { ...scenarioDraft(starter[mode]), [setting]: value, [field]: '1,invalid' };
    assert.throws(
      () => run(mode, draft),
      (err) => inputForError(mode, err) === field,
    );
    assert.throws(
      () => run(mode, { ...draft, [field]: '1,2' }),
      (err) => inputForError(mode, err) === field,
    );
  }
  assert.equal(
    inputForError(
      'saleandleaseback',
      new Error('Financing exceeds the discounted fixed payments. Check proceeds, rate and guaranteed rent.'),
    ),
    undefined,
  );
});

test('collapsed options reflect active settings only after switching accounting paths', () => {
  const d = { ...blank(), grv: '2000', buyerMode: 'operating', variableSale: 'true', rateMode: 'solve' };
  assert.equal(optionsSummary('lessee', d), 'End payments');
  assert.equal(optionsSummary('lessee', { ...d, exemptionType: 'lowvalue' }), 'Low-value exemption');
  assert.equal(optionsSummary('lessor', d), 'Residual included');
  assert.equal(optionsSummary('lessor', { ...d, classification: 'operating' }), 'Costs, income & reporting');
  assert.equal(optionsSummary('saleandleaseback', { ...d, saleStatus: 'sale' }), 'Variable rent');
  assert.equal(optionsSummary('saleandleaseback', { ...d, saleStatus: 'financing' }), 'Payments & reporting');
});
