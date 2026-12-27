import type { AmortizationRow, RentalRow, Period, LessorInputs } from './types';

export type Amounts = [string, number][];
export type Revision = {
  kind: 'finance' | 'operating' | 'convert' | 'residual' | 'separate';
  period: number;
  count: number;
  cash: number;
  revisedResidual?: number;
  incentive: number;
  costs: number;
  extra?: Partial<LessorInputs>;
};
export interface LessorOptions {
  endAction?: 'return' | 'purchase' | 'penalty' | 'transfer';
  exercise?: number;
  penalty?: number;
  returnedValue?: number;
  carrying?: number;
  assetClass?: string;
  economicLife?: number;
  rationale?: string;
  risk?: string;
  inception?: string;
  indicators?: string[];
  leasePrice?: number;
  servicePrice?: number;
  variables?: number[];
  indexed?: number[];
  weights?: number[];
  credit?: Record<number, number>;
  reviews?: Record<number, number>;
  revision?: Revision;
  reportDate?: string;
  reportFrom?: string;
}
export interface LessorWork {
  initial: Amounts;
  basis: string[];
  assetClass: string;
  risk?: string;
  reportDate?: string;
  reportFrom?: string;
  flows: (Period & {
    service: number;
    variable: number;
    indexed: number;
    fixed: number;
    costs: number;
    incentive: number;
    due: string;
  })[];
  original: AmortizationRow[];
  originalRent?: RentalRow[];
  change?: { date: string; kind: Revision['kind']; before: number; after: number; description: string };
  sale?: { revenue: number; cost: number };
  carrying: number;
  difference: number;
  exposure: number;
  terminalCash: number;
  returned: number;
  endAction: NonNullable<LessorOptions['endAction']>;
  credit: Record<number, number>;
  assetCosts: number[];
  residual: number;
  transfer?: boolean;
  fair?: boolean;
}
