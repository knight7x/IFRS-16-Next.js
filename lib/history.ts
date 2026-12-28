import { CURRENCY_LIST } from './formatters';
import type { Mode } from './types';
import { blank, isMode, modes, restore, type Draft } from './workspace';

export type Source = { id: string; mode: Mode; draft: Draft };
type Row = {
  id: number;
  calcType: string;
  entityName: string | null;
  currency: string | null;
  createdAt: Date;
  inputs: unknown;
};
export type Saved = Source & { createdAt: Date };
const normalized = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
export const currencyCode = (d: Draft) => d.currency?.trim().split(/\s/)[0]?.toUpperCase() || '';
export const startDate = (s: Source) =>
  s.mode === 'saleandleaseback' ? s.draft.transDate : s.draft.commencementDate;
export const reference = (s: Source) =>
  s.draft.leaseReference?.trim() ||
  [s.draft.assetClass || modes[s.mode], startDate(s), /^\d+$/.test(s.id) ? '#' + s.id : '']
    .filter(Boolean)
    .join(' · ');
export function savedSource(row: Row): Saved | undefined {
  const mode = row.calcType === 'slb' ? 'saleandleaseback' : row.calcType;
  if (!isMode(mode) || !row.inputs || typeof row.inputs !== 'object' || Array.isArray(row.inputs)) return;
  const draft = restore(row.inputs);
  draft.entityName = row.entityName?.trim() || draft.entityName;
  draft.currency = row.currency?.trim() || draft.currency;
  if (!row.currency && !('currency' in row.inputs)) draft.currency = '';
  return { mode, draft, id: String(row.id), createdAt: row.createdAt };
}
export function filterHistory(rows: Saved[], search: string, filter: string, order: string) {
  const words = normalized(search).split(' ');
  return rows
    .filter((s) => {
      const d = s.draft;
      const searchable = normalized(
        [
          reference(s),
          d.entityName,
          modes[s.mode],
          d.assetClass,
          d.currency,
          startDate(s),
          d.reportingDate,
          d.frequency,
          d.classification,
        ].join(' '),
      );
      return (!filter || filter === s.mode) && words.every((word) => searchable.includes(word));
    })
    .sort((a, b) => {
      const byDate = +new Date(b.createdAt) - +new Date(a.createdAt) || Number(b.id) - Number(a.id);
      if (order === 'oldest') return -byDate;
      if (order === 'entity') return a.draft.entityName.localeCompare(b.draft.entityName) || byDate;
      if (order === 'date')
        return (b.draft.reportingDate || '').localeCompare(a.draft.reportingDate || '') || byDate;
      return byDate;
    });
}

const omitForTerms = new Set([
  'entityName',
  'leaseReference',
  'reportingDate',
  'reportFrom',
  'exampleId',
  'currency',
]);
const terms = (s: Source) =>
  JSON.stringify([
    s.mode,
    Object.entries(s.draft)
      .filter(([k, v]) => !omitForTerms.has(k) && !!v)
      .sort(([a], [b]) => a.localeCompare(b)),
  ]);
export function selectionIssue(sources: Source[]) {
  if (!sources.length) return 'Select a calculation to prepare disclosures.';
  const ids = new Set<string>(),
    refs = new Set<string>(),
    seen = new Map<string, boolean>();
  const code = currencyCode(sources[0].draft),
    company = normalized(sources[0].draft.entityName || '');
  if (!CURRENCY_LIST.some((c) => c.startsWith(code + ' ')))
    return 'Choose a valid currency in the calculator before reporting.';
  if (sources.length > 1 && (!company || company === 'company limited'))
    return 'Enter the same entity name on each lease before combining calculations.';
  for (const s of sources) {
    const d = s.draft,
      ref = normalized(d.leaseReference || '');
    if (currencyCode(d) !== code)
      return 'Select one currency. Translate leases separately before combining them.';
    if (normalized(d.entityName || '') !== company) return 'Choose leases from one entity.';
    if (ids.has(s.id) || (ref && refs.has(ref))) return 'Select only one version of each lease reference.';
    const key = terms(s);
    if (seen.has(key) && (!ref || !seen.get(key)))
      return 'These terms match. Give separate leases different references or select one version.';
    ids.add(s.id);
    refs.add(ref);
    seen.set(key, !!ref);
  }
  return '';
}
export function wouldReplace(draft: Draft, next: Draft) {
  const initial = blank();
  return (
    Object.keys(draft).some((k) => (draft[k] || '') !== (initial[k] || '')) &&
    [...new Set([...Object.keys(draft), ...Object.keys(next)])].some(
      (k) => (draft[k] || '') !== (next[k] || ''),
    )
  );
}
