import type { Draft } from './workspace';
import type { LessorInputs, Frequency, Timing, RateBasis } from './types';
import type { Revision } from './lessorTypes';
import { check, periodsPerYear, count, amount, validDate } from './schedule';
import { series } from './lesseeInputs';

export const indicators = {
  transferTitle: 'Ownership passes to the lessee',
  cheapOption: 'A bargain purchase is reasonably certain',
  majorLife: 'The term covers the major part of economic life',
  substantialPV: 'PV of lease payments represents substantially all fair value',
  specialised: 'Only this lessee can use the asset without major changes',
  cancellation: 'The lessee bears cancellation losses',
  residualRisk: 'The lessee bears residual value gains and losses',
  extension: 'A second term is available at well below market rent',
};

function targets(raw: string | undefined, label: string) {
  const map: Record<number, number> = {};
  if (!raw?.trim()) return map;
  for (const item of raw.split(/[,;\n]/)) {
    const match = /^\s*(\d+)\s*=\s*(\d+(?:\.\d+)?)\s*$/.exec(item);
    check(match, 'For ' + label + ', use period=amount, for example 1=500, 3=240.');
    const k = Number(match[1]);
    check(map[k] === undefined, 'Enter one ' + label + ' per period.');
    map[k] = amount(Number(match[2]), label);
  }
  return map;
}

export function indexDeltas(raw: string) {
  const result: number[] = [];
  for (const item of raw.split(/[,;\n]/)) {
    const v = item.trim();
    const items = series(v.replace(/^[-+]/, ''), 'index differences');
    check(result.length + items.length <= 1200, 'Use up to 1,200 index differences.');
    for (const x of items) result.push(v.startsWith('-') ? -x : x);
  }
  return result;
}

export function parseLessor(d: Draft, read: (key: string, required?: boolean) => number): LessorInputs {
  const frequency = d.frequency as Frequency,
    f = periodsPerYear(frequency);
  const op = d.classification === 'operating',
    dealer = !op && d.lessorType === 'dealer',
    solve = !op && !dealer && d.rateMode === 'solve';
  const custom = d.useCustomSchedule === 'true',
    nonDep = ['Land', 'Fair value'].includes(d.depreciationMethod),
    end = op ? 'return' : ((d.endAction || 'return') as LessorInputs['endAction']);
  const returned = end === 'return' || end === 'penalty';
  const split = d.allocation === 'split';
  const term = read('term', true) / (d.termUnit === 'periods' ? f : d.termUnit === 'months' ? 12 : 1);
  const n = count(term, f);
  if (d.inception)
    check(validDate(d.inception) <= d.commencementDate, 'Inception must be on or before commencement.');
  if (d.reportFrom)
    check(
      validDate(d.reportFrom) && (!d.reportingDate || d.reportFrom <= d.reportingDate),
      'Choose a reporting start on or before the reporting date.',
    );
  let revision: Revision | undefined;
  const kind = d.lessorChange as Revision['kind'];
  if (kind && d.lessorChange !== 'none') {
    check(
      (op ? ['operating'] : ['residual', 'finance', 'separate', 'convert']).includes(kind),
      'Choose a change that matches this lease classification.',
    );
    const period = read('changePeriod', true);
    check(
      Number.isInteger(period) && period >= 2 && period <= n,
      'The effective period must be a whole number from 2 to ' + n + '.',
    );
    const extra = kind === 'separate' || kind === 'convert',
      asOp = kind === 'convert' || (kind === 'separate' && d.extraClass === 'operating');
    revision = {
      kind,
      period,
      count: kind === 'residual' ? n - period + 1 : read('changeCount', true),
      cash: kind === 'residual' ? 0 : read('changePayment', true),
      revisedResidual: kind === 'residual' ? read('revisedUrv', true) : undefined,
      incentive: op || asOp ? read('newIncentive') : 0,
      costs: op || extra ? read('changeCosts') : 0,
    };
    if (extra)
      revision.extra = {
        classification: asOp ? 'operating' : 'finance',
        lessorType: 'financier',
        assetClass: d.extraAssetClass || d.assetClass,
        assetCost: asOp && kind !== 'convert' ? read('extraCost', true) : 0,
        operatingIdc: revision.costs,
        leaseIncentives: revision.incentive,
        residualValue: asOp ? read('extraResidual') : 0,
        usefulLife: asOp ? read('extraLife', true) : 0,
        depreciationMethod: 'Straight-Line',
        implicitRate: asOp ? 0 : read('extraRate', true),
        idc: asOp ? 0 : revision.costs,
        urv: asOp ? 0 : read('extraUrv'),
        grv: asOp ? 0 : read('extraGrv'),
      };
  }
  return {
    currency: d.currency,
    frequency,
    timing: d.timing as Timing,
    rateBasis: d.rateBasis as RateBasis,
    classification: d.classification as LessorInputs['classification'],
    lessorType: dealer ? 'dealer' : 'financier',
    commencementDate: d.commencementDate,
    term,
    paymentAmount: custom ? 0 : read('paymentAmount', true),
    useCustomSchedule: custom,
    customPayments: custom ? d.customPayments : undefined,
    rentEscalation: custom ? 0 : read('rentEscalation'),
    solveRate: solve,
    implicitRate: op || dealer || solve ? 0 : read('implicitRate', true),
    fairValue: op ? 0 : read('fairValue', dealer || solve),
    carrying: !op && !dealer && d.carrying?.trim() ? read('carrying', true) : undefined,
    endAction: end,
    exercise: end === 'purchase' ? read('exercise', true) : 0,
    penalty: end === 'penalty' ? read('endPenalty', true) : 0,
    returnedValue: !op && returned && d.returnedValue?.trim() ? read('returnedValue', true) : undefined,
    grv: op || !returned ? 0 : read('grv'),
    urv: op || !returned ? 0 : read('urv'),
    idc: op ? 0 : read('idc'),
    dealerCost: dealer ? read('dealerCost', true) : 0,
    marketRate: dealer ? read('marketRate', true) : 0,
    assetCost: op ? read('assetCost', true) : 0,
    usefulLife: op && !nonDep ? read('usefulLife', true) : 0,
    residualValue: op && !nonDep ? read('residualValue') : 0,
    operatingIdc: op ? read('operatingIdc') : 0,
    depreciationMethod: d.depreciationMethod as LessorInputs['depreciationMethod'],
    leaseIncentives: read('leaseIncentives'),
    weights: op && d.pattern === 'weights' ? series(d.benefitWeights, 'benefit weights', n) : undefined,
    leasePrice: split ? amount(read('leasePrice', true), 'stand-alone lease price', true) : 0,
    servicePrice: split ? amount(read('servicePrice', true), 'stand-alone service price', true) : 0,
    variables: d.variableRent?.trim() ? series(d.variableRent, 'variable lease income') : undefined,
    indexed: d.indexRent?.trim() ? indexDeltas(d.indexRent) : undefined,
    credit: op ? {} : targets(d.creditTargets, 'loss allowance'),
    reviews: !op
      ? {}
      : d.depreciationMethod === 'Fair value'
        ? targets(d.propertyValues, 'investment property fair value')
        : targets(d.recoverable, 'recoverable amount'),
    reportDate: d.reportingDate,
    reportFrom: d.reportFrom,
    assetClass: d.assetClass?.trim(),
    risk: d.riskNote?.trim(),
    rationale: d.rationale?.trim(),
    inception: d.inception,
    economicLife: d.economicLife ? amount(read('economicLife', true), 'economic life', true) : undefined,
    indicators: Object.entries(indicators)
      .filter(([key]) => d[key] === 'true')
      .map(([, label]) => label),
    revision,
  };
}
