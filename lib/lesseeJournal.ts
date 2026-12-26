import type { JournalEntry, Period, Schedule } from './types';
import { check, days, months, sum, type Line } from './schedule';

const cents = (v: number) => Math.sign(v) * Math.round((Math.abs(v) + Number.EPSILON * Math.abs(v)) * 100);
export const money = (v: number) => cents(v) / 100;
export const elapsed = (p: Period, date: string) =>
  date < p.start
    ? 0
    : date >= p.date
      ? 1
      : (Date.parse(date) - Date.parse(p.start) + 86400000) /
        (Date.parse(p.date) - Date.parse(p.start) + 86400000);
export const openingDate = (s: Schedule, date: string) => s.work?.reportFrom || days(months(date, -12), 1);

// Round differences of successive balances, avoiding cumulative drift from
// independent rounding of interest and depreciation. The journal credits
// the net ROU account directly, as in IFRS 16 illustrative example 14A.
export function lesseeJournal(s: Schedule, asOf = s.work?.reportDate): JournalEntry[] {
  const w = s.work!;
  const log: JournalEntry[] = [];
  let token = 0;
  const liability = 'Lease liability',
    asset = 'Right-of-use asset',
    cash = 'Cash / bank',
    ppe = 'Owned asset',
    rent = 'Prepaid / accrued rent';
  function post(date: string, description: string, ...lines: Line[]) {
    const delta = sum(lines.map((l) => cents(l[1])));
    check(Math.abs(delta) <= 4, 'The journal does not balance for ' + description + '. Review the inputs.');
    if (delta) lines.push(['Rounding difference', -delta / 100]);
    const group = ++token;
    for (const [account, amount] of lines) {
      const value = money(amount);
      if (value)
        log.push({
          date,
          description,
          account,
          group,
          debit: value > 0 ? value : null,
          credit: value < 0 ? -value : null,
        });
    }
  }
  const boundaries = asOf ? [days(openingDate(s, asOf), -1), asOf] : [];
  function accrue(
    p: Period,
    amount: number,
    description: string,
    debit: string,
    credit: string,
    atCutoff?: (fraction: number) => number,
  ) {
    let prior = 0;
    for (const end of [...boundaries.filter((d) => d >= p.start && d < p.date), p.date]) {
      // Prorate the unrounded balance, then post only the movement needed
      // to reach that balance. Splitting an already rounded charge can
      // otherwise leave a cent outstanding at either reporting boundary.
      const fraction = elapsed(p, end);
      const toDate = money(end !== p.date && atCutoff ? atCutoff(fraction) : amount * fraction);
      const share = toDate - prior;
      post(end, description + (end === p.date ? '' : ' · cut-off'), [debit, share], [credit, -share]);
      prior = toDate;
    }
  }
  const before = w.prepaymentDate < s.commencementDate;
  if (before)
    post(
      w.prepaymentDate,
      'Rent paid before commencement',
      ['Prepaid lease rent', w.upfrontExtra],
      [cash, -w.upfrontExtra],
    );
  const prepaid: Line = [before ? 'Prepaid lease rent' : 'Cash / bank – additional rent', -w.upfrontExtra];
  const incentive: Line = ['Cash / bank – incentive', s.incentives || 0];
  if (s.classification === 'exempt') {
    post(
      s.commencementDate,
      'Opening prepayment and incentive',
      [rent, w.upfrontExtra - (s.incentives ?? 0)],
      prepaid,
      incentive,
    );
    for (const r of s.rentalRows!) {
      post(r.paymentDate, 'Rent settled', [rent, r.cash], [cash, -r.cash]);
      const expense = money(r.closing) - money(r.opening) - money(r.incentive) + money(r.cash);
      const paid = r.paymentDate === r.start ? r.cash : 0;
      accrue(
        r,
        expense,
        'IFRS 16.6 · ' + w.exemption + ' lease',
        'Rent expense',
        rent,
        (t) =>
          money(r.opening + r.incentive + r.income * t - paid) -
          money(r.opening) -
          money(r.incentive) +
          money(paid),
      );
    }
  } else {
    const data = new Map(w.initial);
    post(
      s.commencementDate,
      'IFRS 16.22–27 · Commencement',
      [asset, s.ROUAsset],
      incentive,
      [liability, -s.PV],
      ['Cash / bank – advance rent', -s.upfront],
      prepaid,
      ['Cash / bank – direct costs', -data.get('Initial direct costs')!],
      ['Restoration provision', -data.get('Restoration provision')!],
    );
    for (const c of w.changes) {
      // Round the derecognised portions once. Independently rounding both
      // retained balances can move a cent into the termination gain (IE 18).
      const decrease = money(c.removedLiability!);
      const lossOfUse = money(c.removedAsset!);
      const keptDebt = money(c.oldLiability) - decrease;
      const keptAsset = money(c.oldROU) - lossOfUse;
      const terminationGain = money(c.removedLiability! - c.removedAsset! - c.penalty);
      if (c.scope > 0 || c.penalty)
        post(
          c.date,
          'IFRS 16.46(a) · Derecognition',
          [liability, decrease],
          [asset, -lossOfUse],
          ['Cash / bank – termination penalty', -c.penalty],
          ['Termination gain / loss', -terminationGain],
        );
      const recognised = money(c.beforeRent!);
      const remeasure = recognised - keptDebt;
      const assetChange = money(c.newROU) - keptAsset;
      const repricing = money(c.retainedRateEffect ?? 0);
      if (repricing)
        post(c.date, 'Revised rate on retained rights', [liability, -repricing], [asset, repricing]);
      post(
        c.date,
        repricing ? 'Increase from revised payments' : c.kind || 'Remeasurement',
        [asset, assetChange - repricing],
        [liability, repricing - remeasure],
        ['Remeasurement gain', terminationGain - money(c.gainLoss)],
      );
      post(
        c.date,
        'Advance after remeasurement',
        [liability, recognised - money(c.newLiability)],
        [cash, -c.advance!],
      );
    }
    for (const r of s.liabilityRows) {
      const interest =
        money(r.closingBalance) - money(r.openingBalance) + money(r.payment) + money(r.terminal);
      const paid = r.paymentDate === r.start ? r.payment : 0;
      accrue(
        r,
        interest,
        'IFRS 16.37 · Interest',
        'Lease interest expense',
        liability,
        (t) => money(r.openingBalance + r.interest * t - paid) - money(r.openingBalance) + money(paid),
      );
      post(r.paymentDate, 'Contract rent', [liability, r.payment], [cash, -r.payment]);
      if (r.terminal)
        post(
          r.date,
          'Final settlement',
          [liability, r.terminal],
          ['Cash / bank – purchase', -w.option],
          ['Cash / bank – guarantee', -w.guarantee],
          ['Cash / bank – contractual exit', -w.penalty],
        );
    }
    for (const r of s.rouRows) {
      const account = r.postPurchase ? ppe : asset;
      const adjusted = money(r.opening - r.depreciation);
      const posted = money(r.opening) - adjusted;
      accrue(
        r,
        posted,
        r.postPurchase ? 'IAS 16 · Depreciation' : 'IFRS 16.31–32 · Depreciation',
        r.postPurchase ? 'Owned asset depreciation' : 'ROU depreciation expense',
        account,
        (t) => money(r.opening) - money(r.opening - r.depreciation * t),
      );
      if (r.adjustment) {
        const label =
          w.model === 'cost'
            ? 'IAS 36 · Impairment review'
            : w.model === 'fair'
              ? 'IAS 40 · Fair value'
              : 'IAS 16 · Revaluation';
        post(
          r.date,
          label,
          [account, money(r.closing) - adjusted],
          [
            w.model === 'cost'
              ? 'Impairment loss / reversal'
              : w.model === 'fair'
                ? 'Fair value gain / loss'
                : 'Revaluation gain / loss',
            -(r.pnl ?? 0),
          ],
          ['Revaluation surplus (OCI)', -(r.oci ?? 0)],
        );
      }
      if (r.period === s.n && w.purchases)
        post(r.date, 'Transfer to owned asset', [ppe, r.closing], [asset, -r.closing]);
    }
    for (const r of w.provision) {
      accrue(
        r,
        money(r.opening + r.interest) - money(r.opening),
        'IAS 37 · Unwind discount',
        'Restoration finance cost',
        'Restoration provision',
        (t) => money(r.opening + r.interest * t) - money(r.opening),
      );
      if (r.closing === 0)
        post(
          r.date,
          'Settle restoration obligation',
          ['Restoration provision', r.opening + r.interest],
          [cash, -r.settled],
          ['Restoration settlement loss / gain', money(r.settled) - money(r.opening + r.interest)],
        );
    }
  }
  const rows = s.rentalRows ?? s.liabilityRows;
  rows.forEach((r, i) => {
    const service = w.services[i];
    if (service) {
      if (r.paymentDate === r.start)
        post(r.start, 'Non-lease component', ['Prepaid services', service], [cash, -service]);
      accrue(
        r,
        service,
        'Service consumed',
        'Service expense',
        r.paymentDate === r.start ? 'Prepaid services' : 'Services payable',
      );
      if (r.paymentDate !== r.start)
        post(r.date, 'Service settled', ['Services payable', service], [cash, -service]);
    }
    if (w.variables[i])
      post(
        r.date,
        'IFRS 16.38 · Rent triggered',
        ['Variable lease expense', w.variables[i]],
        [w.payable ? 'Variable rent payable' : cash, -w.variables[i]],
      );
    if (w.sublet[i])
      post(r.date, 'Operating sublease', [cash, w.sublet[i]], ['Sublease income', -w.sublet[i]]);
  });
  let group = 0,
    previous = -1;
  return log
    .sort((a, b) => a.date.localeCompare(b.date) || a.group - b.group)
    .map((entry) => {
      if (entry.group !== previous) {
        group++;
        previous = entry.group;
      }
      return { ...entry, group };
    });
}
