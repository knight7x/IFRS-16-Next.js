export type Mode = 'lessee' | 'lessor' | 'saleandleaseback';
export type Frequency = 'Monthly' | 'Quarterly' | 'Annually';
export type Timing = 'advance' | 'arrears';
export type RateBasis = 'nominal' | 'effective';

interface CommonInputs {
  currency?: string;
  frequency: Frequency;
  timing: Timing;
  rateBasis?: RateBasis;
}

export interface LesseeInputs extends CommonInputs {
  leaseTerm: number;
  leasePayment: number;
  ibr: number;
  commencementDate: string;
  grv: number;
  purchaseOption: number;
  lesseeIdc: number;
  lesseeIncentives: number;
  lesseeDismantling: number;
  usefulLife: number;
  ownershipTransfer: boolean;
  exemptionType: 'none' | 'shortterm' | 'lowvalue';
  modification?: ModificationInputs;
}

export interface ModificationInputs {
  modType: string;
  modDate: string;
  newPayment: number;
  newIBR: number;
  newTerm: number;
  scopePct: number;
  penalty: number;
  revisedOption?: number;
}

export interface LessorInputs extends CommonInputs {
  classification: 'finance' | 'operating';
  lessorType: 'financier' | 'dealer';
  term: number;
  paymentAmount: number;
  commencementDate: string;
  implicitRate: number;
  solveRate?: boolean;
  fairValue: number;
  grv: number;
  urv: number;
  idc: number;
  dealerCost: number;
  marketRate: number;
  assetCost: number;
  usefulLife: number;
  residualValue: number;
  operatingIdc: number;
  depreciationMethod?: 'Straight-Line' | 'Reducing Balance';
  rentEscalation?: number;
  leaseIncentives?: number;
  fvLand?: number;
  fvBuilding?: number;
  useCustomSchedule?: boolean;
  customPayments?: string;
  modification?: { modDate: string; modType: string; newPayment: number; newTerm: number };
}

export interface SLBInputs extends CommonInputs {
  nbv: number;
  salePrice: number;
  fairValue: number;
  marketIbr: number;
  transDate: string;
  term: number;
  payment: number;
  implicitRate: number;
  useImplicit?: boolean;
  qualifiesAsSale?: boolean;
}

export interface Period {
  period: number;
  start: string;
  date: string;
}
export interface AmortizationRow extends Period {
  paymentDate: string;
  openingBalance: number;
  interest: number;
  // Cash applied against the opening balance, excluding any commencement payment.
  payment: number;
  upfront: number;
  terminal: number;
  principal: number;
  closingBalance: number;
}

export interface ROURow extends Period {
  opening: number;
  depreciation: number;
  idcExpense: number;
  closing: number;
}

export interface RentalRow extends Period {
  paymentDate: string;
  opening: number;
  income: number;
  cash: number;
  incentive: number;
  closing: number;
}

export interface JournalEntry {
  date: string;
  account: string;
  debit: number | null;
  credit: number | null;
  group: number;
}

export interface Change {
  date: string;
  scope: number;
  penalty: number;
  oldLiability: number;
  oldROU: number;
  newLiability: number;
  newROU: number;
  gainLoss: number;
  rate: number;
  originalRows: AmortizationRow[];
  originalROU: ROURow[];
}

export interface Schedule {
  title: string;
  commencementDate: string;
  frequency: number;
  timing: Timing;
  currency: string;
  n: number;
  PV: number;
  ROUAsset: number;
  upfront: number;
  rate: number;
  liabilityRows: AmortizationRow[];
  rouRows: ROURow[];
  journalEntries: JournalEntry[];
  kpis: Record<string, number>;
  notes: string[];
  classification: 'lessee' | 'exempt' | 'finance' | 'operating' | 'FAIR' | 'ABOVE' | 'BELOW' | 'financing';
  rentalRows?: RentalRow[];
  modData?: Change;
  additionalLeaseData?: Schedule;
  financingRows?: AmortizationRow[];
  financialLiability?: number;
  profitLoss?: number;
  retainedRatio?: number;
  salePrice?: number;
  prepayment?: number;
  NetInvestment?: number;
  URV?: number;
  GRV?: number;
  dealerProfit?: number;
  incentives?: number;
  assetCost?: number;
  capitalizedIDC?: number;
}

export type LesseeResult = Schedule;
export type LessorResult = Schedule;
export type SLBResult = Schedule;
