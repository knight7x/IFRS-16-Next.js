import { FieldError } from './validation';
import { parseLessor } from './lessorInputs';
import { parseLessee } from './lesseeInputs';
import { parseSale } from './saleInputs';
import type { Mode, Schedule } from './types';
import { calculateLessee, calculateLessor, calculateSaleAndLeaseback } from './ifrs16Math';
import { check, validDate } from './schedule';

export type Draft = Record<string, string>;
export const modes = { lessee: 'Lessee', lessor: 'Lessor', saleandleaseback: 'Sale & leaseback' };
export const isMode = (key: string): key is Mode => Object.hasOwn(modes, key);
export { changes } from './lesseeInputs';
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
  endAction: 'return',
  lessorChange: 'none',
  pattern: 'straight',
  assetClass: '',
  extraClass: 'finance',
  depreciationMethod: 'Straight-Line',
  modType: 'standard',
  scopeVersion: '2',
  inScope: '',
  identified: '',
  benefits: '',
  directs: '',
  termUnit: 'years',
  paymentPlan: 'level',
  allocation: 'lease',
  discountSource: 'ibr',
  assetModel: 'cost',
  variableBasis: 'amount',
  variableSettlement: 'cash',
  eventCount: '1',
  paymentMode: 'level',
  saleStatus: '',
  pricingBasis: 'asset',
  variableMethod: 'expected',
  buyerMode: 'none',
  controlTerms: 'ordinary',
  saleChange: 'none',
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
    saleStatus: 'sale',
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
  if (
    !('scopeVersion' in inputs) &&
    draft.modified === 'true' &&
    ['termination', 'mixed_modification'].includes(draft.modType) &&
    Number(draft.scopePct) > 0 &&
    Number(draft.scopePct) < 100
  )
    draft.reviewOldScope = 'true';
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
  const val = (key: string, required = false) => {
    try {
      return numeric(
        d[key],
        labels[key] ??
          key
            .replace(/^event(\d+)/, 'change $1 ')
            .replace(/([A-Z])/g, ' $1')
            .toLowerCase(),
        !required,
      );
    } catch (e) {
      if (e instanceof Error) throw new FieldError(key, e.message);
      throw e;
    }
  };
  if (d.reportingDate) {
    try {
      validDate(d.reportingDate);
    } catch {
      throw new FieldError('reportingDate', 'Enter a valid calendar date.');
    }
  }
  if (mode === 'saleandleaseback') return calculateSaleAndLeaseback(parseSale(d, val));
  if (!d.commencementDate) throw Error('Enter the commencement date.');
  if (mode === 'lessor') return calculateLessor(parseLessor(d, val));
  return calculateLessee(parseLessee(d, val));
}
