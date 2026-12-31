import type { Schedule } from '../types';

// The article provides the reasoning. Its figures and journals come from the
// same scheduled cash flows as the calculator, including any separate lease.
export type Step = [label: string, value: number, explanation: string, format?: 'rate'];
export type Guide<Key extends string> = {
  slug: string;
  title: string;
  question: string;
  terms: string;
  reference: string;
  tags: string;
  related: [Key, Key];
  focus?: 'change' | 'separate' | 'buyer' | `20${number}-${string}-${string}`;
  highlight?: 0 | 1 | 2;
  steps: (schedule: Schedule) => [Step, Step, Step];
};

export function posting(s: Schedule, account: string, date: string, side: 'debit' | 'credit' = 'debit') {
  const line = s.journalEntries.find((r) => r.date === date && r.account === account && r[side] != null);
  if (!line) throw new Error('Missing example posting for ' + account + ' at ' + date);
  return line[side]!;
}
