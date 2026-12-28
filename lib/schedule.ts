import type { AmortizationRow, Frequency, JournalEntry, Period, RateBasis, ROURow, Timing } from './types';

export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

export function amount(n: number, label: string, positive = false) {
  check(
    Number.isFinite(n) && n >= 0 && (!positive || n > 0),
    'Enter a ' + (positive ? 'positive' : 'non-negative') + ' value for ' + label + '.',
  );
  check(n < 1e13, 'Use amounts below 10 trillion for reliable precision.');
  return n;
}

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const periodsPerYear = (f: Frequency) => {
  const value = { Monthly: 12, Quarterly: 4, 'Semi-annually': 2, Annually: 1 }[f];
  check([1, 2, 4, 12].includes(value), 'Select a payment frequency.');
  return value;
};

export function count(years: number, f: number, label = 'Term') {
  const exact = years * f;
  const n = Math.round(exact);
  check(
    Number.isFinite(exact) && n >= 1 && n <= 1200 && Math.abs(n - exact) < 1e-6,
    label + ' must cover 1 to 1,200 whole payment periods. Check the frequency and years.',
  );
  return n;
}

export function periodic(rate: number, f: number, basis: RateBasis = 'nominal') {
  amount(rate, 'annual rate');
  check(rate <= 1000, 'Check the rate. Enter an annual percentage up to 1,000%.');
  return basis === 'effective' ? Math.expm1(Math.log1p(rate / 100) / f) : rate / 100 / f;
}

export function validDate(date: string) {
  check(
    /^\d{4}-\d\d-\d\d$/.test(date) &&
      date >= '1000-01-01' &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date,
    'Enter a valid calendar date.',
  );
  return date;
}

export function months(date: string, by: number) {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(Date.UTC(y, m + by, 0));
  check(
    last.getUTCFullYear() < 10000 && last.getUTCFullYear() >= 100,
    'The schedule extends beyond the available calendar.',
  );
  last.setUTCDate(Math.min(d, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}

export function days(date: string, by: number) {
  return new Date(Date.parse(date) + by * 86400000).toISOString().slice(0, 10);
}

// Anchor every boundary to commencement. A short February never shifts March.
export function calendar(start: string, n: number, f: number, offset = 0): Period[] {
  validDate(start);
  return Array.from({ length: n }, (_, i) => ({
    period: i + 1 + offset,
    start: months(start, (i * 12) / f),
    date: days(months(start, ((i + 1) * 12) / f), -1),
  }));
}

export function pv(flows: number[], r: number, timing: Timing, terminal = 0) {
  let value = terminal;
  for (let i = flows.length - 1; i >= 0; i--) {
    value = timing === 'advance' ? flows[i] + value / (1 + r) : (value + flows[i]) / (1 + r);
  }
  return value;
}

export function yieldFor(flows: number[], timing: Timing, terminal: number, target: number) {
  const first = timing === 'advance' ? flows[0] : 0;
  check(
    target > first && target <= sum(flows) + terminal + 1e-7,
    'These cash flows do not imply a non-negative rate. Check the proceeds, payments and residual value.',
  );
  if (Math.abs(pv(flows, 0, timing, terminal) - target) < 1e-7) return 0;
  let lo = 0,
    hi = 1;
  while (pv(flows, hi, timing, terminal) > target && hi < 1024) hi *= 2;
  check(hi < 1024, 'Check the cash flows. The implied periodic rate is too high.');
  for (let i = 0; i < 90; i++) {
    const mid = (lo + hi) / 2;
    if (pv(flows, mid, timing, terminal) > target) lo = mid;
    else hi = mid;
  }
  return (hi + lo) / 2;
}

// Work backwards from contracted cash. The last balance follows from the
// actual settlement, with no accumulated drift or artificial final write-off.
export function amortize(periods: Period[], flows: number[], r: number, timing: Timing, terminal = 0) {
  check(timing === 'advance' || timing === 'arrears', 'Choose the payment timing.');
  check(periods.length === flows.length, 'The number of payments must match the term.');
  const advance = timing === 'advance';
  const rows: AmortizationRow[] = [];
  let next = 0;
  for (let i = periods.length - 1; i >= 0; i--) {
    const p = periods[i];
    const final = i === periods.length - 1 ? terminal : 0;
    const upfront = advance && i === 0 ? flows[i] : 0;
    const payment = flows[i] - upfront;
    const base = (next + final + (advance ? 0 : payment)) / (1 + r);
    const openingBalance = base + (advance ? payment : 0);
    const interest = base * r;
    rows[i] = {
      ...p,
      paymentDate: advance ? p.start : p.date,
      openingBalance,
      interest,
      upfront,
      payment,
      terminal: final,
      principal: payment + final - interest,
      closingBalance: next,
    };
    next = openingBalance;
  }
  return rows;
}

export function depreciate(
  periods: Period[],
  cost: number,
  residual = 0,
  life = periods.length,
  idc = 0,
  reducing?: number,
) {
  let asset = cost;
  let costs = idc;
  return periods.map((p, i): ROURow => {
    const opening = asset + costs;
    const remaining = Math.max(0, asset - residual);
    const depreciation =
      reducing === undefined
        ? i + 1 >= life
          ? remaining
          : Math.min(remaining, (cost - residual) / life)
        : Math.min(remaining, asset * reducing);
    const idcExpense = i === periods.length - 1 ? costs : idc / periods.length;
    asset -= depreciation;
    costs -= idcExpense;
    return { ...p, opening, depreciation, idcExpense, closing: asset + costs };
  });
}

// Signed amounts use debit positive. Check unrounded double entry before
// allocating only the cent-level presentation difference to a large line.
export type Line = [string, number];
export function ledger() {
  const entries: JournalEntry[] = [];
  let group = 0;
  function post(date: string, ...items: Line[]) {
    const lines = items.filter(([, x]) => x !== 0);
    if (!lines.length) return;
    const difference = sum(lines.map(([, x]) => x));
    check(Math.abs(difference) < 0.005, 'The journal could not be reconciled. Check the amounts.');
    const cents = lines.map(([, x]) => Math.sign(x) * Math.round(Math.abs(x) * 100));
    const diff = sum(cents);
    if (diff) {
      const largest = cents.reduce((idx, x, i) => (Math.abs(x) > Math.abs(cents[idx]) ? i : idx), 0);
      cents[largest] -= diff;
    }
    group++;
    lines.forEach(([account], i) => {
      const value = cents[i] / 100;
      if (value)
        entries.push({
          date,
          account,
          group,
          debit: value > 0 ? value : null,
          credit: value < 0 ? -value : null,
        });
    });
  }
  function accruals(rows: AmortizationRow[], account: string, finance = false, income = false) {
    for (const row of rows) {
      const sign = income ? -1 : 1;
      const interest = sign * row.interest;
      const payment = sign * row.payment;
      post(
        row.date,
        [
          income ? 'Finance income' : finance ? 'Financing interest expense' : 'Lease interest expense',
          interest,
        ],
        [account, -interest],
      );
      post(row.paymentDate, [account, payment], ['Cash / bank', -payment]);
      if (row.terminal)
        post(
          row.date,
          [account, sign * row.terminal],
          [income ? 'Asset returned / guarantee settlement' : 'Cash / bank', -sign * row.terminal],
        );
    }
  }
  function depreciation(rows: ROURow[], operating = false) {
    for (const r of rows)
      post(
        r.date,
        [operating ? 'Depreciation expense' : 'ROU depreciation expense', r.depreciation],
        ['Initial direct cost expense', r.idcExpense],
        [operating ? 'Accumulated depreciation' : 'Accumulated depreciation on ROU asset', -r.depreciation],
        ['Capitalised initial direct costs', -r.idcExpense],
      );
  }
  return {
    post,
    accruals,
    depreciation,
    finish: () => entries.sort((a, b) => a.date.localeCompare(b.date) || a.group - b.group),
  };
}

// An annual period ending on the last day of February follows the prior
// February close even if the intervening year includes an extra day.
export function priorYearEnd(date: string) {
  const prior = months(date, -12);
  return date.endsWith('-02-28') && days(date, 1).endsWith('-03-01') && days(prior, 1).endsWith('-02-29')
    ? days(prior, 1)
    : prior;
}
export const annualStart = (date: string) => days(priorYearEnd(date), 1);
