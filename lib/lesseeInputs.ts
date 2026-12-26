import type { LesseeInputs, ModificationInputs, Frequency, RateBasis, Timing } from './types';
import { check, amount, count, periodsPerYear } from './schedule';

type Draft = Record<string, string>;
export const changes = {
  standard: 'Change in consideration',
  reassessment_cpi: 'Index or market rent review',
  reassessment_floating: 'Floating interest rate reset',
  reassessment_grv: 'Expected guarantee payment changes',
  reassessment_fixed: 'In-substance fixed payments change',
  reassessment_term: 'Term or purchase option reassessment',
  scope_increase_separate: 'Separate lease for an additional asset',
  scope_increase_modify: 'Extension or increase within this lease',
  shorten: 'Shorter contractual term',
  termination: 'Partial or full surrender',
  mixed_modification: 'Scope decrease with other changes',
};
export const changeKeys = [
  'modType',
  'modDate',
  'availableDate',
  'separateFrequency',
  'separateTiming',
  'newTermUnit',
  'newTerm',
  'newPayment',
  'newIBR',
  'revisedOption',
  'revisedGuarantee',
  'revisedPenalty',
  'scopePct',
  'penalty',
  'newPayments',
  'revisedLife',
  'paymentMode',
  'oldIndex',
  'newIndex',
  'newLeasePrice',
  'newServicePrice',
];
export const prefix = (i: number) => (i ? 'event' + (i + 1) : '');
export const eventKey = (i: number, key: string) => prefix(i) + key;
export const keepsTerm = (type: string) =>
  ['reassessment_cpi', 'reassessment_floating', 'reassessment_grv', 'reassessment_fixed'].includes(type);
export const keepsRate = (type: string) =>
  ['reassessment_cpi', 'reassessment_grv', 'reassessment_fixed'].includes(type);
export const losesSpace = (type: string) => type === 'termination' || type === 'mixed_modification';
export const typeLabel = (t: string) => changes[t as keyof typeof changes] ?? t;

// Each entry is an amount or an amount repeated for N periods. Avoid
// interpreting missing values, invalid group separators or blank cells as 0.
export function series(raw: string | undefined, label: string, expected?: number) {
  const out: number[] = [];
  for (const entry of (raw ?? '').trim().split(/[,;\n]/)) {
    const m = /^(\d+(?:\.\d+)?|\.\d+)(?:\s*[x×*]\s*(\d+))?$/i.exec(entry.trim());
    check(
      m,
      'Check ' +
        label +
        '. Separate amounts with commas. Use 0 for a rent-free period or 500 x 3 for three payments.',
    );
    const n = Number(m[2] ?? 1);
    check(n >= 1 && out.length + n <= 1200, 'Use 1 to 1,200 payments for ' + label + '.');
    const v = amount(Number(m[1]), label);
    for (let i = 0; i < n; i++) out.push(v);
  }
  if (expected !== undefined)
    check(
      out.length === expected,
      'Enter ' + expected + ' amounts for ' + label + '. You entered ' + out.length + '.',
    );
  return out;
}

export function parseLessee(d: Draft, read: (key: string, required?: boolean) => number): LesseeInputs {
  const on = (key: string) => d[key] === 'true';
  const frequency = d.frequency as Frequency;
  const f = periodsPerYear(frequency);
  if (on('checkScope')) {
    check(d.inScope === 'yes', 'Confirm that the contract is within IFRS 16 before recognising a lease.');
    check(
      d.identified === 'yes',
      'A lease needs an identified asset without substantive supplier substitution rights.',
    );
    check(d.benefits === 'yes', 'The customer must obtain substantially all economic benefits from use.');
    check(
      d.directs === 'yes',
      'Review who directs the use of the asset, including any predetermined decisions.',
    );
  }
  if (d.exemptionType === 'lowvalue')
    check(
      !on('ineligibleLow'),
      'This asset does not qualify for the low-value election. Review the contract.',
    );
  const assessment = assessedTerm(d, read, f);
  const term = assessment.years;
  const n = count(term, f);
  const exempt = d.exemptionType !== 'none';
  const custom = d.paymentPlan === 'custom';
  const rent = custom ? series(d.leasePayments, 'contract payments', n) : undefined;
  const payment = custom ? 0 : read('leasePayment', true);
  const step = d.paymentPlan === 'increase' ? read('annualStep', true) / 100 : 0;
  const holiday = d.paymentPlan === 'increase' ? read('freePeriods') : 0;
  check(Number.isInteger(holiday) && holiday < n, 'Enter fewer full rent-free periods than the term.');
  const reprice = d.allocation === 'split';
  const solve = !exempt && d.discountSource === 'solve';
  const x: LesseeInputs = {
    termNote: assessment.summary,
    testNote: on('checkScope')
      ? 'IFRS 16.3–4 and 9 · Scope, identified asset, economic benefits and direction of use confirmed by the preparer.'
      : undefined,
    currency: d.currency,
    frequency,
    timing: d.timing as Timing,
    rateBasis: d.rateBasis as RateBasis,
    leaseTerm: term,
    leasePayment: payment,
    rent:
      rent ??
      (d.paymentPlan === 'increase'
        ? Array.from({ length: n }, (_, i) => (i < holiday ? 0 : payment * (1 + step) ** Math.floor(i / f)))
        : undefined),
    rentCredits: on('creditsOn') ? series(d.creditSeries, 'rent incentives', n) : undefined,
    rateSource: d.discountSource === 'implicit' ? 'Implicit rate' : 'Incremental borrowing rate',
    assetClass: d.assetClass?.trim(),
    contractNote: d.contractNote?.trim(),
    reportDate: d.reportingDate,
    reportFrom: d.reportFrom,
    commencementDate: d.commencementDate,
    ibr: exempt || solve ? 0 : read('ibr', true),
    implicitData: solve
      ? {
          fairValue: read('underlyingFairValue', true),
          lessorCosts: read('lessorDirectCosts', true),
          guaranteed: read('totalGuaranteed', true),
          unguaranteed: read('unguaranteed', true),
        }
      : undefined,
    grv: read('grv'),
    purchaseOption: read('purchaseOption'),
    otherOption: d.hasOption === 'true',
    lesseeIdc: read('lesseeIdc'),
    lesseeIncentives: read('lesseeIncentives'),
    lesseeDismantling: read('lesseeDismantling'),
    usefulLife: !exempt ? read('usefulLife') : 0,
    ownershipTransfer: on('ownershipTransfer'),
    exemptionType: d.exemptionType as LesseeInputs['exemptionType'],
    upfrontExtra: read('extraPrepaid'),
    prepaymentDate: d.prepaymentDate || undefined,
    terminalPenalty: read('endPenalty'),
    leasePrice: reprice ? read('leasePrice', true) : undefined,
    servicePrice: reprice ? read('servicePrice', true) : undefined,
    combine: d.allocation === 'combine',
    model: exempt ? 'cost' : ((d.assetModel || 'cost') as LesseeInputs['model']),
    remainingValue:
      !exempt && d.assetModel !== 'fair' && (on('ownershipTransfer') || read('purchaseOption') > 0)
        ? read('residualAsset')
        : 0,
    provisionRate: !exempt && on('trackProvision') ? read('provisionRate', true) : undefined,
    settlement: !exempt && on('trackProvision') && d.restoreCash?.trim() ? read('restoreCash') : undefined,
  };
  if (on('variableOn')) {
    const sales = d.variableBasis === 'sales';
    const factor = sales ? read('salesRate', true) / 100 : 1;
    check(factor >= 0 && factor <= 1, 'Check the share of sales. Enter a percentage between 0 and 100.');
    x.variable = series(d.variableSeries, sales ? 'sales' : 'variable rent').map((v) => v * factor);
    x.variablePayable = d.variableSettlement === 'payable';
  }
  if (on('subletOn')) x.sublet = series(d.subletSeries, 'operating sublease income');
  if (!exempt && (d.assetModel === 'fair' || on('valueOn'))) {
    x.valuations = (d.valueSeries || '')
      .trim()
      .split(/[,;\n]/)
      .map((entry) => {
        const m = /^(\d+)\s*=\s*(\d+(?:\.\d+)?)(\s*r)?$/i.exec(entry.trim());
        check(
          m,
          'Enter period and assessed value as 2=45000, 4=30000. Add R only for an impairment reversal.',
        );
        return { period: Number(m[1]), amount: Number(m[2]), reversal: !!m[3] };
      });
  }
  if (on('modified') && !exempt) {
    const size = Number(d.eventCount || 1);
    check(Number.isInteger(size) && size >= 1 && size <= 60, 'Use 1 to 60 dated changes per calculation.');
    x.events = Array.from({ length: size }, (_, i): ModificationInputs => {
      const key = (k: string) => eventKey(i, k);
      const val = (k: string, required = false) => read(key(k), required);
      const opt = (k: string) => (d[key(k)]?.trim() ? val(k) : undefined);
      const type = d[key('modType')] || 'standard';
      const scope = losesSpace(type) ? val('scopePct', type === 'termination') : 0;
      const full = scope === 100;
      const choice = d[key('paymentMode')];
      check(
        !on('reviewOldScope') || !losesSpace(type) || !scope || full,
        'Confirm the physical percentage surrendered. Earlier versions combined time and physical scope.',
      );
      const useIndex = type === 'reassessment_cpi' && choice === 'index';
      const stepped = choice === 'custom' && type !== 'reassessment_grv' && !full;
      const base = useIndex ? val('oldIndex', true) : 1;
      check(base > 0, 'Enter a positive previous index.');
      const separate = type === 'scope_increase_separate';
      const freq = (separate && d[key('separateFrequency')]) || frequency;
      const unit = d[key('newTermUnit')];
      return {
        modType: type,
        modDate: d[key('modDate')],
        scopePct: scope,
        availableDate: separate ? d[key('availableDate')] : undefined,
        separateFrequency: freq as Frequency,
        separateTiming: (d[key('separateTiming')] || x.timing) as Timing,
        penalty: losesSpace(type) || type === 'shorten' ? val('penalty') : 0,
        newTerm:
          full || keepsTerm(type)
            ? 0
            : val('newTerm', true) /
              (unit === 'months' ? 12 : unit === 'periods' ? periodsPerYear(freq as Frequency) : 1),
        newIBR: full || keepsRate(type) ? 0 : val('newIBR', true),
        newPayment: full || useIndex || stepped || type === 'reassessment_grv' ? 0 : val('newPayment', true),
        rent: stepped ? series(d[key('newPayments')], 'revised payments') : undefined,
        indexFactor: useIndex ? val('newIndex', true) / base : undefined,
        revisedGuarantee:
          type === 'reassessment_grv'
            ? val('revisedGuarantee', true)
            : !full && !keepsTerm(type)
              ? opt('revisedGuarantee')
              : undefined,
        revisedOption: !full && !keepsTerm(type) ? opt('revisedOption') : undefined,
        revisedPenalty: !full && !keepsTerm(type) ? opt('revisedPenalty') : undefined,
        revisedLife: !full && !keepsTerm(type) ? opt('revisedLife') : undefined,
        leasePrice: !full && reprice && !keepsTerm(type) ? opt('newLeasePrice') : undefined,
        servicePrice: !full && reprice && !keepsTerm(type) ? opt('newServicePrice') : undefined,
      };
    });
  }
  return x;
}
export function eventPatch(d: Draft, name: string, value: string): Draft {
  const size = Number(d.eventCount || 1);
  const defaults: Draft = { modType: 'standard', paymentMode: 'level' };
  if (name === 'addEvent' || name === 'removeEvent') {
    const add = name === 'addEvent';
    const result: Draft = { eventCount: String(size + (add ? 1 : -1)) };
    for (let i = add ? size : Number(value); i < (add ? size + 1 : size); i++) {
      for (const k of changeKeys) {
        const next = !add && i + 1 < size ? d[eventKey(i + 1, k)] : undefined;
        result[eventKey(i, k)] = next ?? defaults[k] ?? '';
      }
    }
    return result;
  }
  if (name.endsWith('modType')) {
    const base = name.slice(0, -'modType'.length);
    const out: Draft = { [name]: value };
    for (const k of changeKeys) if (k !== 'modType' && k !== 'modDate') out[base + k] = defaults[k] ?? '';
    return out;
  }
  return { [name]: value };
}
export function assessedTerm(d: Draft, read: (key: string, required?: boolean) => number, f: number) {
  const unit = d.termUnit === 'months' ? 12 : d.termUnit === 'periods' ? f : 1;
  const base = read('leaseTerm', true);
  const enabled = d.termOptions === 'true';
  const renew = enabled ? read('extensionTerm') : 0;
  const avoidBreak = enabled ? read('afterBreak') : 0;
  const includeExtension = enabled && d.exerciseExtension === 'true';
  const includeTail = enabled && d.avoidBreak === 'true';
  check(!includeExtension || renew > 0, 'Enter the optional extension period.');
  check(!includeTail || avoidBreak > 0, 'Enter the period after the break date.');
  check(
    !(enabled && avoidBreak > 0 && !includeTail && includeExtension),
    'An extension cannot follow a break that ends the assessed term.',
  );
  check(
    !(enabled && includeTail && read('endPenalty') > 0),
    'Review the exit penalty. The term assumes the break option will be avoided.',
  );
  const years = (base + (includeExtension ? renew : 0) + (includeTail ? avoidBreak : 0)) / unit;
  check(base > 0, 'Enter the non-cancellable term.');
  return {
    years,
    summary: enabled
      ? 'IFRS 16.18–21 · ' +
        base +
        ' non-cancellable ' +
        (d.termUnit || 'years') +
        '. After break ' +
        avoidBreak +
        (includeTail ? ' included' : ' excluded') +
        '. Extension ' +
        renew +
        (includeExtension ? ' included.' : ' excluded.')
      : undefined,
  };
}
