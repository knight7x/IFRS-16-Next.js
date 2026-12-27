import type { SLBInputs, Schedule, Timing, Frequency } from './types';
import {
  check,
  amount,
  periodsPerYear,
  periodic,
  count,
  calendar,
  amortize,
  depreciate,
  ledger,
  pv,
  yieldFor,
} from './schedule';

function base(
  title: string,
  classification: Schedule['classification'],
  start: string,
  n: number,
  inputs: { currency?: string; frequency: Frequency; timing: Timing },
  rate: number,
): Schedule {
  check(['advance', 'arrears'].includes(inputs.timing), 'Choose advance or arrears.');
  return {
    title,
    classification,
    commencementDate: start,
    n,
    currency: inputs.currency || 'USD',
    frequency: periodsPerYear(inputs.frequency),
    timing: inputs.timing,
    rate,
    PV: 0,
    ROUAsset: 0,
    upfront: 0,
    liabilityRows: [],
    rouRows: [],
    journalEntries: [],
    kpis: {},
    notes: [],
  };
}

export { calculateLessee } from './lessee';
export { calculateLessor } from './lessor';

// IFRS 16.99–103. Fair value is assumed to be the more readily determinable
// benchmark. For fixed payments the same rate is used for both streams.
export function calculateSaleAndLeaseback(x: SLBInputs): Schedule {
  const f = periodsPerYear(x.frequency);
  const n = count(x.term, f);
  const start = x.transDate;
  const periods = calendar(start, n, f);
  const cash = amount(x.salePrice, 'sale proceeds', true);
  const cost = amount(x.nbv, 'asset carrying amount');
  const pmt = amount(x.payment, 'leaseback payment', true);
  const flows = Array<number>(n).fill(pmt);
  const log = ledger();
  if (x.qualifiesAsSale === false) {
    const r = yieldFor(flows, x.timing, 0, cash);
    const out = base('Failed sale · financing', 'financing', start, n, x, r);
    out.financingRows = amortize(periods, flows, r, x.timing);
    out.financialLiability = out.financingRows[0].openingBalance;
    out.upfront = out.financingRows[0].upfront;
    log.post(start, ['Cash / bank', cash], ['Financial liability', -cash]);
    log.post(start, ['Financial liability', out.upfront], ['Cash / bank', -out.upfront]);
    log.accruals(out.financingRows, 'Financial liability', true);
    out.journalEntries = log.finish();
    out.kpis = {
      proceeds: cash,
      financialLiability: out.financialLiability,
      assetRetained: cost,
      profitLoss: 0,
    };
    out.notes.push(
      'The asset stays on the books. Continue its existing depreciation separately. The financing assumes fixed repayments covering all proceeds.',
    );
    return out;
  }
  const fv = amount(x.fairValue, 'fair value', true);
  const useImplicit = x.useImplicit ?? x.implicitRate > 0;
  const r = periodic(useImplicit ? x.implicitRate : x.marketIbr, f, x.rateBasis);
  const extra = Math.max(0, cash - fv);
  const prepaid = Math.max(0, fv - cash);
  const gross = pv(flows, r, x.timing);
  check(
    gross > 0 && gross >= extra,
    'Financing exceeds the discounted payments. Review the fair value, proceeds and terms.',
  );
  const retained = (gross - extra + prepaid) / fv;
  check(
    retained <= 1,
    'The retained right exceeds fair value. Review the cash flows and whether the transfer is a sale.',
  );
  const rou = cost * retained;
  const gain = (fv - cost) * (1 - retained);
  const out = base('Seller-lessee', extra ? 'ABOVE' : prepaid ? 'BELOW' : 'FAIR', start, n, x, r);
  const financing = (pmt * extra) / gross;
  out.liabilityRows = amortize(periods, Array(n).fill(pmt - financing), r, x.timing);
  if (extra) out.financingRows = amortize(periods, Array(n).fill(financing), r, x.timing);
  out.rouRows = depreciate(periods, rou);
  out.PV = out.liabilityRows[0].openingBalance;
  out.financialLiability = out.financingRows?.[0].openingBalance ?? 0;
  out.upfront = out.liabilityRows[0].upfront;
  out.prepayment = prepaid;
  out.retainedRatio = retained;
  out.profitLoss = gain;
  out.ROUAsset = rou;
  out.salePrice = cash;
  log.post(
    start,
    ['Cash / bank – sale proceeds', cash],
    ['Right-of-use asset', rou],
    ['Underlying asset', -cost],
    ['Lease liability', -out.PV],
    ['Financial liability', -out.financialLiability],
    ['Cash / bank – upfront instalment', -out.upfront - (out.financingRows?.[0].upfront ?? 0)],
    ['Disposal gain / loss', -gain],
  );
  log.accruals(out.liabilityRows, 'Lease liability');
  if (out.financingRows) log.accruals(out.financingRows, 'Financial liability', true);
  log.depreciation(out.rouRows);
  out.journalEntries = log.finish();
  out.kpis = { proceeds: cash, initialROU: rou, initialLiability: out.PV, profitLoss: gain };
  out.notes.push(
    (retained * 100).toFixed(2) +
      '% of the right of use is retained. Only the transferred portion contributes to the disposal gain or loss.',
  );
  if (extra)
    out.notes.push(
      'Above-market proceeds are split from rent as financing. Both streams use the selected discount rate.',
    );
  if (prepaid)
    out.notes.push('Below-market proceeds are treated as prepaid rent when measuring the retained right.');
  return out;
}
