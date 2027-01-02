// Proposed display prices in USD. No billing or entitlement logic belongs in this preview.
export type Interval = 'monthly' | 'annual';
export type WorkpaperPlan = 'single' | 'professional';
export const proposed = { single: 15, monthly: 29, annual: 290 } as const;
export const yearlySaving = proposed.monthly * 12 - proposed.annual;
export const monthlyEquivalent = (proposed.annual / 12).toFixed(2);

export const sampleUrl = '/samples/ifrs-16-office-lease.xlsx';
export const sampleFilename = 'IFRS16-Office-Lease-Sample.xlsx';
