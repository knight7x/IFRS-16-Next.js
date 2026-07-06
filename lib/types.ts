export interface LesseeInputs {
  currency?: string;
  leaseTerm: number;
  leasePayment: number;
  frequency: 'Monthly' | 'Quarterly' | 'Annually';
  timing: 'advance' | 'arrears';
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
}

export interface LessorInputs {
  currency?: string;
  classification: 'finance' | 'operating';
  lessorType: 'financier' | 'dealer';
  term: number;
  paymentAmount: number;
  frequency: 'Monthly' | 'Quarterly' | 'Annually';
  timing: 'advance' | 'arrears';
  commencementDate: string;
  implicitRate: number;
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
  fvLand: number;
  fvBuilding: number;
  useCustomSchedule?: boolean;
  customPayments?: string;
  modification?: {
    modDate: string;
    modType: string;
    newPayment: number;
    newTerm: number;
  };
}

export interface SLBInputs {
  currency?: string;
  nbv: number;
  salePrice: number;
  fairValue: number;
  marketIbr: number;
  transDate: string;
  term: number;
  payment: number;
  frequency: 'Monthly' | 'Quarterly' | 'Annually';
  timing: 'advance' | 'arrears';
  implicitRate: number;
}

export interface AmortizationRow {
  date: string;
  period: number;
  openingBalance?: number;
  opening?: number;
  interest?: number;
  payment?: number;
  principal?: number;
  closingBalance?: number;
  closing?: number;
  income?: number;
  cash?: number;
  netChange?: number;
}

export interface ROURow {
  date: string;
  period: number;
  openingROU?: number;
  opening?: number;
  depreciation: number;
  closingROU?: number;
  closing?: number;
}

export interface JournalEntry {
  date: string;
  account: string;
  debit: number | null;
  credit: number | null;
  isHeader?: boolean;
  headerText?: string;
  isCredit?: boolean;
}

export interface ModificationResult {
  modType: string;
  modDate: string;
  lastIdx: number;
  rouLastIdx: number;
  BalanceAtMod: number;
  NewPV: number;
  LiabilityAdjustment: number;
  CarryingValue: number;
  AdjustedROU: number;
  adjustedROU?: number;
  newPMT: number;
  newIBR: number;
  newR: number;
  newTerm: number;
  new_n: number;
  postLiabilityRows: AmortizationRow[];
  postModRows: AmortizationRow[];
  postRouRows: ROURow[];
  postModROURows: ROURow[];
  postInterestTotal: number;
  scope: number;
  penalty: number;
  Liab_reduction: number;
  rouDecrease: number;
  ROU_reduction: number;
  GainLoss: number;
  RemeasurementAdj: number;
  step2Adjustment: number;
}

export interface LesseeResult {
  commencementDate: string;
  periodDates: any[];
  PV: number;
  PMT: number;
  n: number;
  isAdvance: boolean;
  liabilityRows: AmortizationRow[];
  rouRows: ROURow[];
  modData?: ModificationResult | null;
  additionalLeaseData?: any;
  currency: string;
  ibr: number;
  frequency: number;
  timing: string;
  term: number;
  lesseeIdc: number;
  lesseeIncentives: number;
  lesseeDismantling: number;
  ROUAsset: number;
  isExempt?: boolean;
  journalEntries: JournalEntry[];
  kpis: {
    initialLiability: number;
    initialROU: number;
    totalPayments: number;
    totalInterest: number;
    exemptExpense?: number;
  };
}

export interface LessorResult {
  classification: string;
  commencementDate: string;
  NetInvestment?: number;
  fairValue?: number;
  GRV?: number;
  URV?: number;
  PMT: number;
  n: number;
  isAdvance: boolean;
  currency: string;
  lessorRows: AmortizationRow[];
  depRows?: ROURow[];
  term?: number;
  implicitRate?: number;
  frequency?: number;
  landSplit?: any;
  lessorModData?: any;
  totalRentalIncome?: number;
  periodicIncome?: number;
  initialAssetCarrying?: number;
  periodicDepreciation?: number;
  assetCost?: number;
  capitalizedIDC?: number;
  assetDepPerYear?: number;
  idcAmortPerYear?: number;
  sociLeaseIncome?: number;
  sociAssetDep?: number;
  sociIdcAmort?: number;
  sofpAccDep?: number;
  sofpNbv?: number;
  deferredIncomeLiability?: number;
  journalEntries: JournalEntry[];
  kpis: any;
}

export interface SLBResult {
  commencementDate: string;
  liabilityRows: AmortizationRow[];
  rouRows: ROURow[];
  PV: number;
  ROUAsset: number;
  PMT: number;
  n: number;
  isAdvance: boolean;
  currency: string;
  ibr: number;
  frequency: number;
  timing: string;
  term: number;
  classification: string;
  financialLiability: number;
  profitLoss: number;
  gainLossOnSale?: number;
  salePrice: number;
  nbv: number;
  journalEntries: JournalEntry[];
}
