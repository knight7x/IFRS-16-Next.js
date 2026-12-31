// Reproducible cases with illustrative dates and the user's selected currency.
// Expected values are tested independently of these presets.
export const examples = {
  basic: 'Advance · 3 years',
  implied: 'Calculate the implicit rate',
  extension: 'IE 13 · Option exercised',
  index: 'IE 14A · CPI reset',
  sales: 'IE 14B · Sales rent',
  added: 'IE 15 · Separate asset (adapted)',
  longer: 'IE 16 · Longer term',
  space: 'IE 17 · Partial surrender',
  shorter: 'IE 18 · Shorter term & more space',
  quarterSpace: 'Office lease · 25% of space returned',
  discount: 'IE 19 · Rent concession',
  step: 'Rent-free & stepped payments',
  company: 'Services, restoration & impairment',
};
export function lesseeExample(key: string): Record<string, string> {
  const simple = { leaseTerm: '3', leasePayment: '10000', ibr: '10', exampleId: key };
  const ten = { ...simple, leaseTerm: '10', leasePayment: '50000', ibr: '5', assetClass: 'Office space' };
  const changed = {
    ...ten,
    modified: 'true',
    modDate: '2031-01-01',
    newTerm: '5',
    newIBR: '7',
    reportingDate: '2031-12-31',
  };
  const arrears = { ...changed, timing: 'arrears', leasePayment: '100000', ibr: '6' };
  switch (key) {
    case 'implied':
      return {
        ...simple,
        timing: 'arrears',
        discountSource: 'solve',
        underlyingFairValue: '28000',
        lessorDirectCosts: '500',
        totalGuaranteed: '3000',
        unguaranteed: '2000',
        grv: '800',
      };
    case 'extension':
      return {
        ...changed,
        lesseeIdc: '20000',
        lesseeIncentives: '5000',
        modType: 'reassessment_term',
        modDate: '2032-01-01',
        newTerm: '9',
        newIBR: '6',
        paymentMode: 'custom',
        newPayments: '50000 x 4, 55000 x 5',
        reportingDate: '2032-12-31',
      };
    case 'index':
      return {
        ...changed,
        modType: 'reassessment_cpi',
        modDate: '2028-01-01',
        paymentMode: 'index',
        oldIndex: '125',
        newIndex: '135',
        reportingDate: '2028-12-31',
      };
    case 'sales':
      return {
        ...ten,
        variableOn: 'true',
        variableBasis: 'sales',
        salesRate: '1',
        variableSeries: '800000, 0 x 9',
      };
    case 'added':
      return {
        ...arrears,
        modType: 'scope_increase_separate',
        newPayment: '20000',
        availableDate: '2031-07-01',
        newTerm: '4.5',
        separateFrequency: 'Semi-annually',
      };
    case 'longer':
      return {
        ...arrears,
        modType: 'scope_increase_modify',
        modDate: '2032-01-01',
        newTerm: '8',
        newPayment: '100000',
        reportingDate: '2032-12-31',
      };
    case 'space':
      return {
        ...arrears,
        leasePayment: '50000',
        modType: 'termination',
        scopePct: '50',
        newPayment: '30000',
        newIBR: '5',
      };
    case 'shorter':
      return { ...arrears, modType: 'mixed_modification', scopePct: '0', newTerm: '3', newPayment: '150000' };
    case 'quarterSpace':
      return {
        ...arrears,
        ibr: '7',
        modType: 'termination',
        modDate: '2032-01-01',
        scopePct: '25',
        newTerm: '4',
        newIBR: '8',
        newPayment: '75000',
        reportingDate: '2032-12-31',
      };
    case 'discount':
      return { ...arrears, modType: 'standard', newPayment: '95000' };
    case 'step':
      return {
        ...simple,
        frequency: 'Monthly',
        paymentPlan: 'custom',
        leasePayments: '0 x 3, 10000 x 9, 11000 x 12, 12000 x 12',
      };
    case 'company':
      return {
        ...simple,
        assetClass: 'Equipment',
        leasePayment: '12000',
        allocation: 'split',
        leasePrice: '10000',
        servicePrice: '2000',
        lesseeDismantling: '2500',
        trackProvision: 'true',
        provisionRate: '5',
        restoreCash: '2900',
        valueOn: 'true',
        valueSeries: '1=16000, 2=12000R',
      };
    default:
      return simple;
  }
}
