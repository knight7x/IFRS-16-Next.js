import type { Schedule } from './types';
import { money } from './lesseeJournal';

export type Point = { date: string; value: number; event?: string };
export type Series = { label: string; points: Point[] };
// Keep the contractual period axis. Changes alter carrying amounts and the
// final clearing entry can fall on the day after the last contractual row.
export function balanceSeries(s: Schedule): Series[] {
  const list: Series[] = [];
  const transfer = s.lessor?.change?.kind === 'convert' ? s.lessor.change.date : undefined;
  const end =
    transfer ??
    (s.modData?.scope === 1
      ? s.modData.date
      : s.sale?.change?.kind === 'full'
        ? s.sale.change.date
        : undefined);
  const main = s.classification === 'financing' ? s.financingRows : s.liabilityRows;
  function add(label: string, opening: number, rows: Point[], terminated = false) {
    const points = [{ date: s.commencementDate, value: opening }, ...rows];
    if (terminated && end) points.push({ date: end, value: 0, event: transfer ? 'Transfer' : 'Termination' });
    list.push({ label, points: points.map((p) => ({ ...p, value: money(p.value) })) });
  }
  if (main?.length) {
    add(
      s.classification === 'finance'
        ? 'Net investment'
        : s.classification === 'financing'
          ? 'Financing balance'
          : 'Lease liability',
      main[0].openingBalance,
      main.map((r) => ({ date: r.date, value: r.closingBalance })),
      !!end,
    );
  }
  const asset = s.rouRows.filter((r) => !r.postPurchase);
  if (asset.length) {
    const underlying = !!s.lessor || s.classification === 'financing';
    add(
      underlying ? 'Underlying asset' : 'ROU asset',
      asset[0].opening,
      asset.map((r) => ({ date: r.date, value: s.work?.purchases && r.period === s.n ? 0 : r.closing })),
      !!end && !underlying,
    );
  }
  if (s.rentalRows?.length) {
    const rows = s.rentalRows;
    add(
      s.work ? 'Accrued rent / (prepayment)' : 'Accrued / (deferred) rent',
      rows[0].opening,
      rows.map((r) => ({ date: r.date, value: r.closing })),
    );
  }
  if (s.financingRows?.length && s.classification !== 'financing') {
    add(
      'Separate financing',
      s.financingRows[0].openingBalance,
      s.financingRows.map((r) => ({ date: r.date, value: r.closingBalance })),
    );
  }
  return list;
}
