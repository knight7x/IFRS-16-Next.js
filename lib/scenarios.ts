import { blank, example, modes, type Draft } from './workspace';
import type { Mode } from './types';
import { examples, lesseeExample } from './lesseeExamples';
import { lessorExamples, lessorExample } from './lessorExamples';
import { saleExamples, saleExample } from './saleExamples';

export type Scenario = { mode: Mode; key: string; label: string };
const catalog = { lessee: examples, lessor: lessorExamples, saleandleaseback: saleExamples };
const make = { lessee: lesseeExample, lessor: lessorExample, saleandleaseback: saleExample };
export const scenarios = (Object.keys(catalog) as Mode[]).flatMap((mode) =>
  Object.entries(catalog[mode]).map(([key, label]): Scenario => ({ mode, key, label })),
);
// An example link can open a confirmation, never write to a draft on its own.
export function linkedScenario(params: URLSearchParams) {
  const key = params.get('example');
  return scenarios.find((s) => s.mode === params.get('tab') && s.key === key);
}

export const starter: Record<Mode, Scenario> = {
  lessee: scenarios.find((s) => s.mode === 'lessee' && s.key === 'basic')!,
  lessor: scenarios.find((s) => s.mode === 'lessor' && s.key === 'basic')!,
  saleandleaseback: scenarios.find((s) => s.mode === 'saleandleaseback' && s.key === 'fair')!,
};
export function scenarioDraft(s: Scenario, current: Draft = blank()): Draft {
  return {
    ...example(s.mode, current),
    ...make[s.mode](s.key),
    leaseReference: current.leaseReference || '',
  };
}
export function matchesScenario(s: Scenario, q: string) {
  const text = [
    modes[s.mode],
    s.label,
    s.key,
    s.mode === 'saleandleaseback' ? 'sale and leaseback' : '',
    s.label.includes('IE ') ? 'illustrative example' : '',
  ]
    .join(' ')
    .toLowerCase();
  return q
    .trim()
    .toLowerCase()
    .replace(/\bie\s*(?=\d)/g, 'ie ')
    .split(/\s+/)
    .every((part) => text.includes(part));
}
export function hasTerms(d: Draft) {
  const defaults = blank();
  return Object.keys(d).some(
    (k) => !['entityName', 'currency', 'leaseReference'].includes(k) && (d[k] || '') !== (defaults[k] || ''),
  );
}
