import type { Draft } from './workspace';
export const saleExamples = {
  below: 'Below market · prepaid rent',
  fair: 'At fair value · both parties',
  above: 'Above market · separate loan rate',
  example24: 'IFRS 16 Example 24 · building sale',
  expected: 'Example 25 · expected payments',
  equal: 'Example 25 · equal payments',
  market: 'Market rent benchmark',
  advance: 'Quarterly advance · stepped payments',
  usage: 'Fully variable · turnover rent',
  finance: 'Buyer · finance lease',
  noSale: 'Failed sale · loan and balloon',
  repurchase: 'Repurchase right · no sale',
  change: 'Revised fixed consideration',
  index: 'Contractual index reset',
  partial: 'Partial surrender',
  full: 'Early termination with continuing loan',
};
export function saleExample(key: string): Draft {
  const both = { buyerMode: 'operating', buyerLife: '15', buyerResidual: '10000' };
  const variable = {
    salePrice: '1800000',
    fairValue: '1800000',
    nbv: '1000000',
    assetClass: 'Building',
    marketIbr: '3',
    term: '5',
    variableSale: 'true',
    payment: '85000',
    expectedPayments: '10902, 13124, 14243, 15101, 13121',
    actualPayments: '10902, 14321',
    reportingDate: '2027-12-31',
    retainedPercent: '25',
    saleNote:
      'Example 25 uses a 25% assessed right. A fixed base of 85,000 and year-one cash equal to forecast are illustrative assumptions. Actual year-two rent totals 99,321.',
  };
  const fail = {
    saleStatus: 'financing',
    salePrice: '48000',
    assetLife: '8',
    assetResidual: '8000',
    payment: '12000',
    balloon: '20000',
  };
  const mod = {
    salePrice: '100000',
    term: '5',
    changePeriod: '3',
    revisedRent: '9000',
    newIBR: '8',
    reportingDate: '2028-12-31',
  };
  const samples: Record<string, Draft> = {
    below: { ...both },
    fair: { ...both, salePrice: '100000' },
    above: { ...both, salePrice: '110000', independentRate: 'true', loanRate: '7' },
    example24: {
      salePrice: '2000000',
      fairValue: '1800000',
      nbv: '1000000',
      term: '18',
      payment: '120000',
      rateSource: 'implicit',
      implicitRate: '4.5',
      assetClass: 'Building',
      buyerMode: 'operating',
      buyerLife: '30',
      saleNote:
        'Example 24 uses an operating lease for the buyer. The buyer depreciation illustration assumes a 30-year life and zero residual.',
    },
    expected: variable,
    equal: { ...variable, variableMethod: 'equal' },
    market: { salePrice: '108000', pricingBasis: 'rent', rentInput: 'series', marketPayments: '7500 x 3' },
    advance: {
      salePrice: '108000',
      timing: 'advance',
      frequency: 'Quarterly',
      termUnit: 'months',
      term: '18',
      paymentPlan: 'series',
      salePayments: '4000, 4500 x 2, 5000 x 3',
      rateBasis: 'effective',
      reportingDate: '2026-08-31',
      reportFrom: '2026-04-01',
    },
    usage: {
      ...both,
      payment: '0',
      salePrice: '100000',
      variableSale: 'true',
      expectedPayments: '12000, 12500, 13000',
      actualPayments: '11000, 13700, 12000',
    },
    finance: {
      buyerMode: 'finance',
      buyerResidual: '12000',
      salePrice: '100000',
      payment: '22500',
      term: '5',
      saleNote:
        'Illustrative case assuming control transferred and the buyer concluded that substantially all risks and rewards of the subsequent lease transferred.',
    },
    noSale: fail,
    repurchase: {
      ...fail,
      controlTerms: 'repurchase',
      saleNote: 'The seller holds a substantive right to repurchase the same asset.',
    },
    change: { ...mod, saleChange: 'rent' },
    index: { ...mod, saleChange: 'index', revisedRent: '10600' },
    partial: { ...mod, saleChange: 'partial', scopePct: '40', revisedRent: '6500', changeFee: '300' },
    full: { ...mod, salePrice: '110000', saleChange: 'full', changeFee: '500' },
  };
  return samples[key] ?? {};
}
