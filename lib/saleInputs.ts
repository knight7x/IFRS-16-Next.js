import type { Draft } from './workspace';
import type { SLBInputs, Timing, RateBasis, Frequency } from './types';
import { amount, check, count, periodsPerYear, validDate } from './schedule';
import { series } from './lesseeInputs';
import type { SaleChange } from './saleTypes';

export function parseSale(d: Draft, read: (k: string, required?: boolean) => number): SLBInputs {
  check(
    d.saleStatus === 'sale' || d.saleStatus === 'financing',
    'Assess the transfer of control under IFRS 15 before choosing sale or financing.',
  );
  const sale = d.saleStatus === 'sale';
  check(d.transDate, 'Enter the transaction date.');
  const frequency = d.frequency as Frequency,
    f = periodsPerYear(frequency);
  const term = read('term', true) / (d.termUnit === 'months' ? 12 : d.termUnit === 'periods' ? f : 1),
    n = count(term, f);
  const custom = d.paymentPlan === 'series',
    variable = sale && d.variableSale === 'true',
    implicit = d.rateSource === 'implicit';
  const rentBasis = sale && d.pricingBasis === 'rent',
    compare = rentBasis && d.rentInput === 'series';
  const buyer = sale ? (d.buyerMode as SLBInputs['buyer']) : 'none';
  const retained = variable && d.retainedPercent?.trim() ? read('retainedPercent', true) : undefined;
  if (d.reportFrom)
    check(
      validDate(d.reportFrom) && (!d.reportingDate || d.reportFrom <= d.reportingDate),
      'Choose a reporting start on or before the reporting date.',
    );
  let change: SaleChange | undefined;
  if (sale && d.saleChange && d.saleChange !== 'none') {
    const kind = d.saleChange as SaleChange['kind'];
    check(['partial', 'full', 'rent', 'index'].includes(kind), 'Select a supported leaseback change.');
    const full = kind === 'full',
      partial = kind === 'partial';
    const scope = full ? 1 : partial ? read('scopePct', true) / 100 : 0;
    if (partial) check(scope > 0 && scope < 1, 'Enter a physical reduction greater than 0% and below 100%.');
    change = {
      kind,
      period: read('changePeriod', true),
      scope,
      fee: full || partial ? read('changeFee') : 0,
      payment: full ? undefined : read('revisedRent', true),
      rate: full || kind === 'index' ? undefined : read('newIBR', true),
    };
  }
  return {
    currency: d.currency,
    frequency,
    timing: d.timing as Timing,
    rateBasis: d.rateBasis as RateBasis,
    term,
    transDate: d.transDate,
    qualifiesAsSale: sale,
    nbv: read('nbv', true),
    salePrice: read('salePrice', true),
    fairValue: sale && !rentBasis ? read('fairValue', true) : 0,
    marketPV: rentBasis && !compare ? read('marketPV', true) : undefined,
    marketPayments: compare ? series(d.marketPayments, 'market payments', n) : undefined,
    marketIbr: sale && !implicit ? read('marketIbr', true) : 0,
    implicitRate: sale && implicit ? read('implicitRate', true) : 0,
    useImplicit: implicit,
    payment: custom ? 0 : read('payment', true),
    payments: custom ? series(d.salePayments, 'fixed payments', n) : undefined,
    expected: variable ? series(d.expectedPayments, 'expected variable payments', n) : undefined,
    actual:
      variable && d.actualPayments?.trim() ? series(d.actualPayments, 'actual variable payments') : undefined,
    variableMethod: variable && d.variableMethod === 'equal' ? 'equal' : 'expected',
    retainedPercent: retained,
    loanRate:
      sale && !rentBasis && d.independentRate === 'true' && read('salePrice') > read('fairValue')
        ? read('loanRate', true)
        : undefined,
    balloon: !sale ? read('balloon') : 0,
    life: !sale && d.assetLife?.trim() ? amount(read('assetLife', true), 'remaining life', true) : undefined,
    residual: !sale && d.assetLife?.trim() ? read('assetResidual') : 0,
    buyer,
    buyerLife: buyer === 'operating' ? read('buyerLife', true) : undefined,
    buyerResidual: buyer !== 'none' ? read('buyerResidual') : 0,
    assetClass: d.assetClass?.trim(),
    saleNote: d.saleNote?.trim(),
    controlTerms: d.controlTerms,
    reportFrom: d.reportFrom,
    reportDate: d.reportingDate,
    change,
  };
}
