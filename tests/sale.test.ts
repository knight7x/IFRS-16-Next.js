import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { run, blank, example, restore, type Draft } from '../lib/workspace';
import { saleExamples, saleExample } from '../lib/saleExamples';
import { report } from '../lib/reporting';
import { tables } from '../lib/tables';
import { workbook } from '../lib/export';
import { money } from '../lib/lesseeJournal';
import type { Schedule, JournalEntry } from '../lib/types';

const draft = (key: string, patch: Draft = {}) => ({
  ...example('saleandleaseback', blank()),
  ...saleExample(key),
  ...patch,
});
const sale = (key: string, patch: Draft = {}) => run('saleandleaseback', draft(key, patch));
function line(s: Schedule, label: string, date = s.sale!.reportDate!) {
  const row = report(s, date)
    .sections.flatMap((g) => g.items)
    .find(([k]) => k === label);
  assert.ok(row, label);
  return row[1];
}
const near = (a: number, b: number, t = 1e-6) => assert.ok(Math.abs(a - b) < t, a + ' differs from ' + b);
function balance(rows: JournalEntry[], key: string, through = '9999-12-31') {
  return money(
    rows.reduce(
      (t, j) => t + (j.account === key && j.date <= through ? (j.debit || 0) - (j.credit || 0) : 0),
      0,
    ),
  );
}
function balanced(journal: JournalEntry[]) {
  const groups = new Map<number, number>();
  for (const j of journal) {
    assert.ok(j.description && j.date && j.account && !!j.debit !== !!j.credit);
    groups.set(j.group, (groups.get(j.group) || 0) + Math.round(((j.debit || 0) - (j.credit || 0)) * 100));
  }
  for (const value of groups.values()) assert.equal(value, 0);
}

test('IFRS 15 control assessment is explicit and contradictory repurchase terms stop a sale', () => {
  assert.throws(() => run('saleandleaseback', blank()), /control/);
  assert.throws(() => sale('repurchase', { saleStatus: 'sale' }), /repurchase|seller call/);
  assert.throws(() => sale('below', { controlTerms: 'put' }), /put price/);
  const s = sale('repurchase');
  assert.equal(s.classification, 'financing');
  near(s.ROUAsset, 0);
});

test('IFRS 16 Example 24 uses the unrounded annuity, separates both parties and preserves the transferred gain', () => {
  const s = sale('example24'),
    w = s.sale!;
  const annuity = (1 - 1.045 ** -18) / 0.045;
  const lease = 120000 * annuity - 200000;
  near(s.PV, lease);
  near(s.financialLiability!, 200000);
  near(w.financeCash[0], money(200000 / annuity));
  near(s.ROUAsset, (1000000 * lease) / 1800000);
  near(s.profitLoss!, 800000 * (1 - lease / 1800000));
  near(s.profitLoss!, 240355.99, 0.005);
  near(balance(w.buyerJournal, 'Underlying asset'), 1800000);
  near(balance(w.buyerJournal, 'Financial asset', s.commencementDate), 200000);
  near(balance(w.buyerJournal, 'Cash / bank') + balance(s.journalEntries, 'Cash / bank'), 0);
  near(line(s, 'Additional borrowing included'), 200000);
});

test('Example 25 expected payments preserve the opening gain and charge actual cash differences to profit or loss', () => {
  const s = sale('expected');
  near(s.PV, 450000);
  near(s.ROUAsset, 250000);
  near(s.profitLoss!, 600000);
  near(s.liabilityRows[0].closingBalance, 367598);
  near(s.liabilityRows[1].interest, 11027.94);
  near(line(s, 'Difference in profit or loss'), 1197);
  near(line(s, 'Lease cash for the period'), 99321);
  near(line(s, 'ROU depreciation'), 50000);
  near(line(s, 'Gain / (loss) on rights transferred'), 0);
  near(line(s, 'Undiscounted fixed commitments'), 255000);
  near(balance(s.journalEntries, 'Lease liability'), 0);
});

test('Example 25 equal amounts amortise the same liability under paragraph 102A', () => {
  const s = sale('equal'),
    payment = (450000 * 0.03) / (1 - 1.03 ** -5);
  near(s.PV, 450000);
  near(s.ROUAsset, 250000);
  near(s.profitLoss!, 600000);
  for (const row of s.liabilityRows) near(row.payment, payment);
  near(line(s, 'Difference in profit or loss'), money(99321 - payment));
  near(line(s, 'Lease cash for the period'), 99321);
  near(balance(s.journalEntries, 'Lease liability'), 0);
  assert.deepEqual(sale('equal', { actualPayments: '0 x 5' }).liabilityRows, s.liabilityRows);
});

test('Fully contingent rent creates a liability and separates the buyer’s variable income from the seller variance', () => {
  const s = sale('usage', { actualPayments: '11000' });
  near(s.PV, 12000 / 1.1 + 12500 / 1.1 ** 2 + 13000 / 1.1 ** 3);
  near(line(s, 'Undiscounted fixed commitments'), 0);
  near(line(s, 'Difference in profit or loss'), -1000);
  near(line(s, 'Variable rent income'), 11000);
  near(line(s, 'Fixed rental income'), 0);
  assert.ok(s.notes.some((text) => text.includes('forecasts')));
});

test('Forecast payments remain distinct from actual cash in both journals and reports', () => {
  const s = sale('usage', { actualPayments: '0', reportingDate: '2027-12-31' });
  for (const book of [s.journalEntries, s.sale!.buyerJournal]) {
    const forecasts = book.filter((r) => r.description?.startsWith('Forecast'));
    assert.ok(forecasts.length > 0);
    assert.ok(forecasts.every((r) => r.date > '2026-12-31'));
    assert.equal(balance(forecasts, 'Cash / bank') === 0, false);
  }
  assert.ok(
    report(s, '2027-12-31').sections.filter((section) => section.title.includes('estimates')).length >= 3,
  );
  assert.equal(line(s, 'Lease cash for the period', '2026-12-31'), 0);
  assert.equal(line(s, 'Lease cash for the period', '2027-12-31'), 12500);
});

test('IFRS 16.102(b) comparable rentals establish both above and below market adjustments', () => {
  for (const rent of [7500, 12500]) {
    const s = sale('market', { marketPayments: rent + ' x 3' }),
      annuity = (1 - 1.1 ** -3) / 0.1;
    const difference = (10000 - rent) * annuity;
    near(s.sale!.fair, 108000 - difference);
    near(s.sale!.extra, Math.max(0, difference));
    near(s.prepayment!, Math.max(0, -difference));
    near(s.retainedRatio!, (rent * annuity) / s.sale!.fair);
    const supplied = sale('market', { rentInput: 'pv', marketPV: String(annuity * rent) });
    near(supplied.PV, s.PV);
  }
});

test('Below-market prepayment enters the retained right and buyer income only once', () => {
  const s = sale('below');
  near(s.prepayment!, 10000);
  near(s.retainedRatio!, (s.PV + 10000) / 100000);
  near(balance(s.sale!.buyerJournal, 'Rental income'), -40000);
  near(balance(s.sale!.buyerJournal, 'Accrued / deferred rent'), 0);
  near(balance(s.journalEntries, 'Cash / bank'), 60000);
  near(s.profitLoss!, 13026.3, 0.005);
});

test('Above-market separate effective rates allocate each fixed payment without duplicating advances', () => {
  for (const timing of ['advance', 'arrears']) {
    const s = sale('above', { timing }),
      offset = timing === 'advance' ? 0 : 1;
    const loan = 10000 / [0, 1, 2].reduce((t, i) => t + 1 / 1.07 ** (i + offset), 0);
    near(s.financialLiability!, 10000 - (offset ? 0 : loan));
    near(
      s.PV,
      (10000 - loan) * [1, 2, 3].reduce((t, i) => t + 1 / 1.1 ** i, 0) -
        (offset ? 0 : (10000 - loan) / 1.1 ** 3),
    );
    for (let i = 0; i < 3; i++) near(s.sale!.leaseCash[i] + s.sale!.financeCash[i], 10000);
    near(line(s, 'Net seller cash movement'), 100000);
    near(line(s, 'Net buyer cash movement'), -100000);
    near(balance(s.journalEntries, 'Financial liability'), 0);
  }
});

test('Buyer finance lease uses its implicit yield and receives the residual in kind', () => {
  const s = sale('finance'),
    w = s.sale!,
    r = w.buyerRate!;
  near(w.buyerInvestment![0].openingBalance, 100000);
  near((22500 * (1 - (1 + r) ** -5)) / r + 12000 / (1 + r) ** 5, 100000);
  near(balance(w.buyerJournal, 'Returned asset'), 12000);
  near(balance(w.buyerJournal, 'Net investment in lease'), 0);
  near(balance(w.buyerJournal, 'Cash / bank'), 12500);
});

test('IFRS 16.103 failed sale continues depreciation and recognises only funding including a balloon', () => {
  const s = sale('noSale');
  near(s.financialLiability!, 48000);
  near((12000 * (1 - (1 + s.rate) ** -3)) / s.rate + 20000 / (1 + s.rate) ** 3, 48000);
  near(line(s, 'Continuing depreciation'), 9000);
  near(line(s, 'Closing original asset'), 71000);
  near(line(s, 'Financing repayments', '2028-12-31'), 32000);
  near(balance(s.journalEntries, 'Financing interest expense'), 8000);
  near(balance(s.sale!.buyerJournal, 'Financing interest income'), -8000);
  near(balance(s.sale!.buyerJournal, 'Underlying asset'), 0);
  near(balance(s.journalEntries, 'Financial liability'), 0);
});

test('Failed-sale advances, stepped repayments and zero yield are counted once', () => {
  const s = sale('noSale', { timing: 'advance', paymentPlan: 'series', salePayments: '4000, 14000, 10000' });
  near(s.rate, 0);
  near(s.financialLiability!, 44000);
  near(line(s, 'Net seller cash movement'), 44000);
  near(line(s, 'Undiscounted fixed commitments'), 44000);
  near(balance(s.sale!.buyerJournal, 'Financial asset'), 0);
});

test('Stepped advance payments align to original dates, split interim accruals and clear all balances', () => {
  const s = sale('advance');
  assert.equal(s.n, 6);
  near(s.rate, 1.1 ** 0.25 - 1);
  near(line(s, 'Lease liability'), -balance(s.journalEntries, 'Lease liability', '2026-08-31'));
  near(line(s, 'Financial liability'), -balance(s.journalEntries, 'Financial liability', '2026-08-31'));
  near(line(s, 'Net seller cash movement'), -9000);
  near(line(s, 'Closing ROU asset'), balance(s.journalEntries, 'Right-of-use asset', '2026-08-31'));
});

test('Cash allocations separate accrued interest, first advances, balloons and non-cash differences', () => {
  const before = sale('fair', { reportingDate: '2026-06-30' });
  assert.ok(line(before, 'Interest expense') > 0);
  near(line(before, 'Lease interest paid'), 0);
  const advanced = sale('fair', { timing: 'advance' });
  near(line(advanced, 'Lease advance at commencement'), 10000);
  near(line(advanced, 'Lease interest paid'), 0);
  near(line(advanced, 'Lease interest paid', '2027-12-31'), line(advanced, 'Interest expense'));
  const zero = sale('usage', { actualPayments: '0' });
  near(line(zero, 'Lease interest paid'), 0);
  near(line(zero, 'Lease principal paid'), 0);
  near(line(zero, 'Scheduled amount settled without cash'), 12000);
  const extra = sale('expected');
  near(line(extra, 'Cash above scheduled payments'), 1197);
  near(line(extra, 'Lease interest paid'), 11027.94);
  near(line(extra, 'Total rent paid'), 99321);
  const loan = sale('noSale', { reportingDate: '2028-12-31', reportFrom: '2026-01-01' });
  near(line(loan, 'Financing interest paid'), 8000);
  near(line(loan, 'Financing principal paid'), 48000);
});

test('Rent changes and index resets keep the original disposal result and earlier maturities', () => {
  const base = sale('change', { saleChange: 'none' });
  for (const key of ['change', 'index']) {
    const s = sale(key),
      r = key === 'index' ? 0.1 : 0.08;
    near(s.profitLoss!, base.profitLoss!);
    near(s.sale!.change!.rate, r);
    near(line(s, 'Undiscounted fixed commitments', '2027-12-31'), 30000);
    near(line(s, 'Undiscounted fixed commitments'), key === 'index' ? 21200 : 18000);
    near(line(s, 'Termination result after fees'), 0);
    near(balance(s.journalEntries, 'Right-of-use asset'), 0);
  }
});

test('Partial surrender removes only the surrendered share, then remeasures at the new rate', () => {
  const s = sale('partial'),
    c = s.sale!.change!;
  const oldDebt = (10000 * (1 - 1.1 ** -3)) / 0.1,
    oldAsset = (s.ROUAsset * 3) / 5;
  near(c.removedDebt, 0.4 * oldDebt);
  near(c.removedAsset, 0.4 * oldAsset);
  near(c.gain, 0.4 * (oldDebt - oldAsset) - 300);
  near(c.beforeRent, (6500 * (1 - 1.08 ** -3)) / 0.08);
  near(s.rouRows[2].opening, 0.6 * oldAsset + c.beforeRent - 0.6 * oldDebt);
  near(line(s, 'Termination result after fees'), c.gain, 0.02);
});

test('Full surrender clears retained rights while the separate financing continues', () => {
  const s = sale('full');
  near(line(s, 'Lease liability'), 0);
  near(line(s, 'Closing ROU asset'), 0);
  assert.ok(line(s, 'Financial liability') > 0);
  near(line(s, 'Termination fees'), 500);
  near(line(s, 'Undiscounted fixed commitments'), 0);
  near(balance(s.journalEntries, 'Financial liability'), 0);
});

test('Negative asset outcomes, unsupported estimates and malformed inputs are stopped explicitly', () => {
  assert.throws(() => sale('expected', { timing: 'advance' }), /arrears/);
  assert.throws(() => sale('expected', { expectedPayments: '100, 200' }), /5 amounts/);
  assert.throws(() => sale('expected', { actualPayments: '0 x 6' }), /exceed/);
  assert.throws(() => sale('expected', { retainedPercent: '75' }), /assessed retained right/);
  assert.throws(() => sale('usage', { salePrice: '110000' }), /Financing exceeds/);
  assert.throws(() => sale('change', { revisedRent: '0' }), /below zero/);
  assert.throws(() => sale('partial', { scopePct: '100' }), /physical reduction/);
  assert.throws(() => sale('change', { changePeriod: '1' }), /period 2/);
  assert.throws(() => sale('below', { reportFrom: '2027-01-01' }), /reporting start/);
});

test('Every sale example reopens from history and reproduces its journals, tables and extracts in Excel', () => {
  for (const k of Object.keys(saleExamples)) {
    const d = draft(k),
      s = run('saleandleaseback', restore(d));
    balanced(s.journalEntries);
    balanced(s.sale!.buyerJournal);
    const wb = workbook(s, 'Example', d.reportingDate);
    const read = XLSX.read(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', compression: true }), {
      type: 'buffer',
    });
    const normal = (cells: (string | number | null)[][]) =>
      cells.map((row) => row.map((v) => (v === 0 ? 0 : v)));
    for (const table of tables(s)) {
      const data = XLSX.utils.sheet_to_json(read.Sheets[table.title], { header: 1, defval: null });
      assert.deepEqual(data, normal([table.headers, ...table.rows]), k + ' ' + table.title);
    }
    const extract = XLSX.utils
      .sheet_to_json(read.Sheets.Extracts, { header: 1 })
      .filter((r) => Array.isArray(r) && typeof r[1] === 'number');
    assert.deepEqual(extract, normal(report(s, d.reportingDate).sections.flatMap((g) => g.items)));
  }
});
