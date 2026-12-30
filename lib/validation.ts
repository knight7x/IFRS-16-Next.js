import type { Mode } from './types';

// Preserve the engine message while pointing back to the input that raised it.
export class FieldError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
export function inputForError(mode: Mode, error: unknown) {
  if (error instanceof FieldError) return error.field;
  const message = error instanceof Error ? error.message : '';
  const mapped: [RegExp, string][] = [
    [/transfer of control under IFRS 15/, 'saleStatus'],
    [/transaction date/, 'transDate'],
    [/commencement date/, 'commencementDate'],
    [/reporting (period )?start/, 'reportFrom'],
    [/reporting date|reporting period end/, 'reportingDate'],
    [/^Term must cover|non-cancellable term/i, mode === 'lessee' ? 'leaseTerm' : 'term'],
    [/rent-free periods than/, 'freePeriods'],
    [/identified asset/, 'identified'],
    [/within IFRS 16/, 'inScope'],
    [/economic benefits from use/, 'benefits'],
    [/directs the use/, 'directs'],
    [/contract payments/, 'leasePayments'],
    [/contractual payments/, 'customPayments'],
    [
      /fixed payments in order|^(?:Check |Enter \d+ amounts for |Use 1 to 1,200 payments for )fixed payments\./,
      'salePayments',
    ],
    [/market payments/, 'marketPayments'],
    [/optional extension period/, 'extensionTerm'],
    [/period after the break date/, 'afterBreak'],
    [/share of sales/, 'salesRate'],
    [/^(?:Check |.* for )(?:variable rent|sales)\./, 'variableSeries'],
    [/^(?:Check |.* for )operating sublease income\./, 'subletSeries'],
    [/^(?:Check |.* for )rent incentives\./, 'creditSeries'],
    [/^(?:Check |.* for )variable lease income\./, 'variableRent'],
    [/^(?:Check |.* for )benefit weights\./, 'benefitWeights'],
    [/expected variable payments/, 'expectedPayments'],
    [/actual variable payments/, 'actualPayments'],
    [/effective period/, 'changePeriod'],
    [/loss allowance/, 'creditTargets'],
  ];
  return mapped.find(([pattern]) => pattern.test(message))?.[1];
}
