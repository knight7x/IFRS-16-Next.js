import type { Mode, Frequency, Timing, RateBasis, LesseeInputs, Schedule } from './types';
import { calculateLessee, calculateLessor, calculateSaleAndLeaseback } from './ifrs16Math';
import { check, validDate } from './schedule';

export type Draft = Record<string, string>;
export const modes = { lessee: 'Lessee', lessor: 'Lessor', saleandleaseback: 'Sale & leaseback' };
export const isMode = (key: string): key is Mode => Object.hasOwn(modes, key);
export const changes = {
  standard: 'Change in consideration',
  reassessment_cpi: 'Index or CPI reassessment',
  reassessment_floating: 'Floating rate reassessment',
  reassessment_term: 'Term or purchase option reassessment',
  scope_increase_separate: 'Scope increase as a separate lease',
  scope_increase_modify: 'Scope increase within this lease',
  termination: 'Partial or full termination',
  mixed_modification: 'Scope decrease with other changes',
};
export const blank = (): Draft => ({
  entityName: '',
  reportingDate: '',
  currency: 'USD — United States Dollar',
  frequency: 'Monthly',
  timing: 'advance',
  rateBasis: 'nominal',
  exemptionType: 'none',
  classification: 'finance',
  lessorType: 'financier',
  depreciationMethod: 'Straight-Line',
  modType: 'standard',
  saleStatus: 'sale',
  rateSource: 'ibr',
  rateMode: 'input',
});

export function example(mode: Mode, current: Draft): Draft {
  const common = {
    ...blank(),
    entityName: current.entityName,
    currency: current.currency,
    reportingDate: '2026-12-31',
    frequency: 'Annually',
    commencementDate: '2026-01-01',
    term: '3',
  };
  if (mode === 'lessee') return { ...common, leaseTerm: '3', leasePayment: '10000', ibr: '10' };
  if (mode === 'lessor')
    return {
      ...common,
      term: '5',
      timing: 'arrears',
      paymentAmount: '25000',
      implicitRate: '8',
      urv: '5000',
    };
  return {
    ...common,
    timing: 'arrears',
    transDate: '2026-01-01',
    nbv: '80000',
    salePrice: '90000',
    fairValue: '100000',
    marketIbr: '10',
    payment: '10000',
  };
}

export function restore(inputs: unknown): Draft {
  const draft = blank();
  if (!inputs || typeof inputs !== 'object') return draft;
  const copy = (source: object) => {
    for (const [key, v] of Object.entries(source)) {
      if (/^[a-zA-Z][a-zA-Z0-9]*$/.test(key) && ['string', 'number', 'boolean'].includes(typeof v)) {
        draft[key] = String(v);
      }
    }
  };
  copy(inputs);
  if ('modification' in inputs && inputs.modification && typeof inputs.modification === 'object') {
    copy(inputs.modification);
    draft.modified = 'true';
    if (draft.modType === 'reassessment_term') draft.revisedOption = draft.purchaseOption;
  }
  if (!('rateSource' in inputs) && Number(draft.implicitRate) > 0) draft.rateSource = 'implicit';
  return draft;
}

export function numeric(raw: string | undefined, label: string, optional = false) {
  const value = (raw ?? '').trim();
  if (!value && optional) return 0;
  check(
    /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(value),
    'Enter a valid non-negative number for ' + label + '.',
  );
  const n = Number(value.replaceAll(',', ''));
  check(Number.isFinite(n), 'Check the amount for ' + label + '.');
  return n;
}

export function run(mode: Mode, d: Draft): Schedule {
  const labels: Record<string, string> = {
    ibr: 'the discount rate',
    marketIbr: 'the incremental borrowing rate',
    newIBR: 'the revised rate',
    nbv: 'the carrying amount',
    urv: 'the unguaranteed residual value',
    grv: 'the residual guarantee',
    lesseeIdc: 'initial direct costs',
    lesseeDismantling: 'restoration costs',
    idc: 'initial direct costs',
    newTerm: 'the revised term',
    scopePct: 'the scope decrease',
    leasePayment: 'the payment per period',
  };
  const val = (key: string, required = false) =>
    numeric(d[key], labels[key] ?? key.replace(/([A-Z])/g, ' $1').toLowerCase(), !required);
  const yes = (key: string) => d[key] === 'true';
  const common = {
    currency: d.currency,
    frequency: d.frequency as Frequency,
    timing: d.timing as Timing,
    rateBasis: d.rateBasis as RateBasis,
  };
  if (d.reportingDate) validDate(d.reportingDate);
  if (mode === 'saleandleaseback') {
    const sale = d.saleStatus !== 'financing',
      implicit = d.rateSource === 'implicit';
    if (!d.transDate) throw Error('Enter the transaction date.');
    return calculateSaleAndLeaseback({
      ...common,
      transDate: d.transDate,
      term: val('term', true),
      payment: val('payment', true),
      nbv: val('nbv', true),
      salePrice: val('salePrice', true),
      fairValue: sale ? val('fairValue', true) : 0,
      marketIbr: sale && !implicit ? val('marketIbr', true) : 0,
      implicitRate: sale && implicit ? val('implicitRate', true) : 0,
      useImplicit: implicit,
      qualifiesAsSale: sale,
    });
  }
  if (!d.commencementDate) throw Error('Enter the commencement date.');
  if (mode === 'lessor') {
    const operating = d.classification === 'operating',
      dealer = d.lessorType === 'dealer' && !operating;
    const solveRate = d.rateMode === 'solve' && !dealer && !operating;
    const financeVal = (key: string, required = false) => (operating ? 0 : val(key, required));
    const opVal = (key: string, required = false) => (operating ? val(key, required) : 0);
    return calculateLessor({
      ...common,
      classification: operating ? 'operating' : 'finance',
      lessorType: dealer ? 'dealer' : 'financier',
      commencementDate: d.commencementDate,
      term: val('term', true),
      paymentAmount: yes('useCustomSchedule') ? 0 : val('paymentAmount', true),
      useCustomSchedule: yes('useCustomSchedule'),
      customPayments: d.customPayments,
      solveRate,
      implicitRate: solveRate || dealer ? 0 : financeVal('implicitRate', true),
      fairValue: financeVal('fairValue', dealer || solveRate),
      grv: financeVal('grv'),
      urv: financeVal('urv'),
      idc: financeVal('idc'),
      dealerCost: dealer ? val('dealerCost', true) : 0,
      marketRate: dealer ? val('marketRate', true) : 0,
      assetCost: opVal('assetCost', true),
      usefulLife: opVal('usefulLife', true),
      operatingIdc: opVal('operatingIdc'),
      residualValue: opVal('residualValue'),
      depreciationMethod: d.depreciationMethod === 'Reducing Balance' ? 'Reducing Balance' : 'Straight-Line',
      rentEscalation: yes('useCustomSchedule') ? 0 : opVal('rentEscalation'),
      leaseIncentives: opVal('leaseIncentives'),
    });
  }
  const exempt = d.exemptionType !== 'none';
  const x: LesseeInputs = {
    ...common,
    leaseTerm: val('leaseTerm', true),
    leasePayment: val('leasePayment', true),
    commencementDate: d.commencementDate,
    ibr: exempt ? 0 : val('ibr', true),
    grv: val('grv'),
    purchaseOption: val('purchaseOption'),
    lesseeIdc: val('lesseeIdc'),
    lesseeIncentives: val('lesseeIncentives'),
    lesseeDismantling: val('lesseeDismantling'),
    usefulLife: val('usefulLife'),
    ownershipTransfer: yes('ownershipTransfer'),
    exemptionType: d.exemptionType as LesseeInputs['exemptionType'],
  };
  if (yes('modified') && !exempt) {
    const scope = ['mixed_modification', 'termination'].includes(d.modType) ? val('scopePct', true) : 0;
    const keepTerm = ['reassessment_cpi', 'reassessment_floating'].includes(d.modType);
    x.modification = {
      modType: d.modType,
      modDate: d.modDate,
      scopePct: scope,
      penalty: d.modType === 'termination' ? val('penalty') : 0,
      newPayment: scope === 100 ? 0 : val('newPayment', true),
      newTerm: scope === 100 || keepTerm ? 0 : val('newTerm', true),
      newIBR: scope === 100 || d.modType === 'reassessment_cpi' ? 0 : val('newIBR', true),
      revisedOption:
        d.modType === 'reassessment_term' && d.revisedOption?.trim() ? val('revisedOption') : undefined,
    };
  }
  return calculateLessee(x);
}
