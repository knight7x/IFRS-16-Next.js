import type { AmortizationRow, JournalEntry, RentalRow, ROURow } from './types';

export type SaleChange = {
  kind: 'partial' | 'full' | 'rent' | 'index';
  period: number;
  scope: number;
  payment?: number;
  rate?: number;
  fee: number;
};
export interface SaleOptions {
  payments?: number[];
  marketPV?: number;
  marketPayments?: number[];
  expected?: number[];
  actual?: number[];
  variableMethod?: 'expected' | 'equal';
  retainedPercent?: number;
  loanRate?: number;
  balloon?: number;
  life?: number;
  residual?: number;
  buyer?: 'none' | 'operating' | 'finance';
  buyerLife?: number;
  buyerResidual?: number;
  controlTerms?: string;
  saleNote?: string;
  assetClass?: string;
  reportDate?: string;
  reportFrom?: string;
  change?: SaleChange;
}
export interface SaleWork {
  initial: [string, number][];
  basis: string[];
  reportDate?: string;
  reportFrom?: string;
  assetClass: string;
  cash: number;
  carrying: number;
  fair: number;
  extra: number;
  fixed: number[];
  variable: boolean;
  projected: number[];
  actual: number[];
  supplied: number;
  leaseCash: number[];
  financeCash: number[];
  original: AmortizationRow[];
  originalAsset: ROURow[];
  change?: SaleChange & {
    date: string;
    prior: number;
    beforeRent: number;
    removedDebt: number;
    removedAsset: number;
    adjustment: number;
    gain: number;
    rate: number;
  };
  buyer: 'none' | 'operating' | 'finance' | 'lender';
  buyerRate?: number;
  buyerInvestment?: AmortizationRow[];
  buyerAsset?: ROURow[];
  buyerRent?: RentalRow[];
  buyerJournal: JournalEntry[];
  loanRate: number;
  balloon: number;
  scopeNote?: string;
}
