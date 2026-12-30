import { formatNumber, formatDisplayDate } from './formatters';
import { money } from './lesseeJournal';
import type { Point, Series } from './plot';
import type { JournalEntry, Schedule } from './types';
import type { Table } from './tables';

export type Selection = { kind: Series['kind']; point: number; buyer?: boolean; group?: number };
export type Destination = { table: string; row: number; group?: number; changeDate?: string };
export type JournalGroup = { first: number; lines: JournalEntry[]; debit: number; credit: number };
export type Movement = [label: string, amount: number, working?: string];
type Calculation = { lines: Movement[]; note: string; table: Destination };

export function pointName(p: Point, index: number) {
  return p.event ?? (index ? 'Period ' + index : 'Opening');
}

// Each journal is sorted by date and group. An opening includes prepayments and
// all commencement-day postings. Every later point starts after its predecessor.
function through(entries: JournalEntry[], date: string) {
  let lo = 0,
    hi = entries.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (entries[mid].date <= date) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function journalGroups(entries: JournalEntry[], series: Series, point: number): JournalGroup[] {
  const end = through(entries, series.points[point].date);
  const start = point ? through(entries, series.points[point - 1].date) : 0;
  const groups: JournalGroup[] = [];
  for (let i = start; i < end; i++) {
    const entry = entries[i];
    if (groups.at(-1)?.lines[0].group !== entry.group)
      groups.push({ first: i, lines: [], debit: 0, credit: 0 });
    const current = groups[groups.length - 1];
    current.lines.push(entry);
    current.debit += Math.round((entry.debit ?? 0) * 100);
    current.credit += Math.round((entry.credit ?? 0) * 100);
  }
  return groups.map((g) => ({ ...g, debit: g.debit / 100, credit: g.credit / 100 }));
}

// For an entry opened from the ledger, select an actual point covering its date.
// Do not clamp later owned-asset postings to the final day of the lease.
export function pointOnDate(series: Series, date: string) {
  let lo = 0,
    hi = series.points.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (series.points[mid].date < date) lo = mid + 1;
    else hi = mid;
  }
  return lo === series.points.length ? undefined : lo;
}

export function journalSelection(
  series: Series[],
  entry: JournalEntry,
  buyer: boolean,
): Selection | undefined {
  // The buyer's underlying asset is separate from the seller's retained right.
  const kind = buyer
    ? series[0]?.kind
    : /depreciation|right-of-use|underlying asset|impairment|revaluation/i.test(entry.account)
      ? 'asset'
      : /financial liability|financing interest|financial asset/i.test(entry.account)
        ? 'financing'
        : /rent expense|rental income|accrued rent/i.test(entry.account)
          ? 'rent'
          : 'liability';
  const active =
    series.find((s) => s.kind === kind && pointOnDate(s, entry.date) !== undefined) ??
    series.find((s) => pointOnDate(s, entry.date) !== undefined);
  return active && { kind: active.kind, point: pointOnDate(active, entry.date)!, buyer, group: entry.group };
}

export function destinationRow(table: Table, target: Destination) {
  if (target.table !== table.title) return -1;
  if (target.changeDate)
    return table.rows.findIndex((row) => row[0] === formatDisplayDate(target.changeDate!));
  return target.row >= 0 && target.row < table.rows.length ? target.row : -1;
}

function rateLabel(rate: number) {
  return (rate * 100).toLocaleString('en-US', { maximumFractionDigits: 6 }) + '%';
}

// Show individual discounted payments when the opening fits in a few lines.
// Use the original PV table, including the original terms of a modified lease.
function discountedPayments(s: Schedule, sources: Table[]): Movement[] {
  const source = sources.find((t) => t.title === (s.work ? 'PV workings' : 'Discounting'));
  if (!source || source.rows.length > 7) return [];
  const pv = source.headers.indexOf(s.work ? 'PV unpaid' : 'Lease PV');
  const rent = source.headers.indexOf(s.work ? 'Contract rent or terminal' : 'Lease reduction');
  if (pv < 0 || rent < 0) return [];
  const lines: Movement[] = [];
  for (const [i, row] of source.rows.entries()) {
    const cash = row[rent],
      value = row[pv];
    if (typeof cash !== 'number' || typeof value !== 'number' || !value) continue;
    if (s.sale && s.timing === 'advance' && !i) continue;
    const periods = s.work ? Number(row[1]) : i + (s.timing === 'advance' ? 0 : 1);
    const factor = (1 / (1 + s.rate) ** periods).toFixed(8);
    lines.push([String(row[0]), value, formatNumber(Math.abs(cash)) + ' × ' + factor]);
  }
  return lines;
}

function opening(s: Schedule, series: Series, sources: Table[]): Calculation {
  const initial = (s.work ?? s.lessor ?? s.sale)?.initial ?? [];
  const table: Destination =
    initial.length && series.kind !== 'rent'
      ? { table: 'Initial measurement', row: 0 }
      : { table: series.table, row: 0 };
  const lines: Movement[] = [];
  let note = '';
  const target = (name: string) => {
    const i = initial.findIndex(([key]) => key === name);
    if (i >= 0) table.row = i;
  };
  if (series.kind === 'rent') {
    lines.push([s.work ? 'Prepaid rent carried in' : 'Rent balance carried in', s.rentalRows![0].opening]);
    note =
      'This is the rent balance before the first scheduled payment and the first period’s income or expense.';
  } else if (series.kind === 'financing') {
    const failed = s.classification === 'financing';
    lines.push(
      [failed ? 'Transfer proceeds' : 'Additional financing', failed ? s.sale!.cash : s.sale!.extra],
      ['Immediate repayment', -s.financingRows![0].upfront],
    );
    target(failed ? 'Opening financial liability' : 'Financial liability after advance');
    note = failed
      ? 'The proceeds are financing. The original asset remains on the books.'
      : 'This balance tracks the financing component separately from the leaseback.';
  } else if (series.kind === 'asset') {
    if (s.work) {
      const first = initial.findIndex(([key]) => key === 'Initial lease liability');
      const last = initial.findIndex(([key]) => key === 'Initial right-of-use asset');
      lines.push(...initial.slice(first, last));
      target('Initial right-of-use asset');
      note =
        'Start with the liability, add payments already made and other qualifying costs, then deduct incentives.';
    } else if (s.lessor) {
      lines.push(
        ['Asset carrying amount', s.lessor.carrying],
        ['Capitalised direct costs', s.capitalizedIDC ?? 0],
      );
      target('Opening carrying amount');
      note = 'The cost of the underlying asset includes the direct costs capitalised at commencement.';
    } else {
      const sale = s.sale!;
      lines.push(['Prior carrying amount', sale.carrying]);
      if (s.retainedRatio !== undefined) {
        lines.push(['Carrying amount transferred', -(sale.carrying - s.ROUAsset)]);
        target('Carrying amount retained as ROU asset');
        note =
          rateLabel(s.retainedRatio) +
          ' of the original carrying amount relates to the right of use retained.';
      } else {
        target('Asset retained');
        note = 'The transfer was treated as financing. The original asset stays at its carrying amount.';
      }
    }
  } else if (s.lessor) {
    lines.push(
      ['Gross investment', s.kpis.grossInvestment],
      ['Unearned finance income', -s.kpis.unearnedIncome],
    );
    target('Opening net investment');
    note =
      'Gross investment includes the remaining receipts and terminal settlement. Deducting unearned income gives the net investment before any loss allowance.';
  } else {
    if (s.work) {
      const total = initial.findIndex(([label]) => label === 'Initial lease liability');
      lines.push(...initial.slice(0, total));
      target('Initial lease liability');
    } else {
      lines.push(
        ['PV of leaseback payments', s.sale!.original[0].openingBalance + s.upfront],
        ['Advance paid', -s.upfront],
      );
      target('Lease liability after advance');
    }
    note =
      'Future amounts are discounted at ' +
      rateLabel(s.rate) +
      ' per period.' +
      (s.upfront
        ? ' The opening balance excludes ' + formatNumber(s.upfront) + ' paid at commencement.'
        : '');
  }
  if (series.kind === 'liability' && !s.lessor) {
    const payments = discountedPayments(s, sources);
    if (payments.length && money(payments.reduce((sum, [, v]) => sum + v, 0)) === series.points[0].value)
      return { lines: payments, note, table };
  }
  return { lines: lines.filter(([, v], i) => !i || money(v) !== 0), note, table };
}

// Only explain stored schedule amounts. The chart and the totals always use the
// original engine balance, never a sum of independently rounded display lines.
export function calculation(s: Schedule, series: Series, point: number, sources: Table[] = []): Calculation {
  if (!point) return opening(s, series, sources);
  const selected = series.points[point];
  const prior = series.points[point - 1].value;
  if (selected.event) {
    const transfer = selected.event === 'Transfer';
    return {
      lines: [
        ['Previous closing balance', prior],
        [transfer ? 'Transferred to replacement lease' : 'Balance removed', -prior],
      ],
      note: transfer
        ? 'The finance lease ends on reclassification. The replacement operating lease has its own schedule.'
        : 'The change ends the lease. The final scheduled balance is cleared on the termination date.',
      table: s.sale
        ? { table: 'Lease change', row: series.kind === 'asset' ? 2 : 1 }
        : { table: 'Changes', row: 0, changeDate: selected.date },
    };
  }
  const index = point - 1;
  const table = { table: series.table, row: index };
  const lines: Movement[] = [];
  let note = '';
  function start(value: number, date: string) {
    const change = s.work?.changes.find((c) => c.date === date);
    if (change) {
      if (series.kind === 'asset') {
        lines.push(['Previous closing balance', change.oldROU]);
        if (change.removedAsset) lines.push(['Asset removed', -change.removedAsset]);
        const adjustment = change.newROU - change.oldROU + (change.removedAsset ?? 0);
        if (money(adjustment)) lines.push(['Asset remeasurement', adjustment]);
      } else {
        lines.push(['Previous closing balance', change.oldLiability]);
        if (change.removedLiability) lines.push(['Liability removed', -change.removedLiability]);
        if (change.remeasurement) lines.push(['Liability remeasurement', change.remeasurement]);
        if (change.advance) lines.push(['Advance on change date', -change.advance]);
      }
      return;
    }
    if (money(value) !== prior) {
      lines.push(['Previous closing balance', prior], ['Change at start of period', value - prior]);
    } else lines.push(['Opening balance', value]);
  }
  if (series.kind === 'asset') {
    const r = s.rouRows[index];
    start(r.opening, r.start);
    lines.push(['Depreciation', -r.depreciation]);
    if (r.idcExpense) lines.push(['Direct costs expensed', -r.idcExpense]);
    if (r.adjustment) lines.push(['Valuation movement', r.adjustment]);
    if (s.work?.purchases && r.period === s.n) {
      lines.push(['Transferred to owned asset', -r.closing]);
      note = 'The right of use ends. The remaining carrying amount moves to the owned asset.';
    } else note = 'Depreciation and any valuation movements change the carrying amount for this period.';
  } else if (series.kind === 'rent') {
    const r = s.rentalRows![index];
    start(r.opening, r.start);
    if (r.incentive) lines.push(['Incentive', r.incentive]);
    lines.push(
      [s.work ? 'Rent expense' : 'Rental income', r.income],
      [s.work ? 'Rent paid' : 'Rent collected', -r.cash],
    );
    note = s.work
      ? 'A negative balance represents rent paid in advance.'
      : 'A negative balance represents deferred rent. A positive balance is accrued rent.';
  } else {
    const financing = series.kind === 'financing';
    const r = (financing ? s.financingRows! : s.liabilityRows)[index];
    start(r.openingBalance, r.start);
    const advance = r.paymentDate === r.start;
    const payment: Movement = [
      financing ? 'Repayment applied' : s.lessor ? 'Rent received' : 'Rent applied',
      -r.payment,
    ];
    if (advance && r.payment) lines.push(payment);
    lines.push([s.lessor ? 'Finance income' : 'Interest', r.interest]);
    if (!advance && r.payment) lines.push(payment);
    if (r.terminal) lines.push(['End settlement', -r.terminal]);
    const rate = financing
      ? s.sale!.loanRate
      : (r.periodicRate ??
        (s.sale?.change && s.sale.change.period <= r.period ? s.sale.change.rate : s.rate));
    const base = r.openingBalance - (advance ? r.payment : 0);
    note =
      (s.lessor ? 'Finance income' : 'Interest') +
      ' on ' +
      formatNumber(base) +
      ' at ' +
      rateLabel(rate) +
      ' for the period.';
    if (r.upfront)
      note += ' The opening balance already excludes the advance of ' + formatNumber(r.upfront) + '.';
    if (s.sale?.variable && !financing)
      note += ' The scheduled reduction can differ from the actual cash payment.';
  }
  return { lines, note, table };
}
