import { CURRENCY_LIST } from './formatters';
import { currencyCode, type Saved } from './history';
import { isMode, restore, type Draft } from './workspace';
import type { Mode } from './types';

export type Portfolio = {
  id: number;
  name: string;
  entityName: string;
  currency: string;
  active: number;
  archived: number;
};
export type Lease = Saved & {
  version: number;
  archived: boolean;
  note: string;
  restoredFrom: number | null;
};
export type LeaseLink = {
  portfolioId: number;
  name: string;
  leaseId: number;
  version: number;
  reference: string;
  entityName: string;
  currency: string;
};
export type Destination =
  | { kind: 'create'; name: string }
  | { kind: 'add'; portfolioId: number }
  | { kind: 'append'; leaseId: number; version: number };
export type SaveRequest = { destination: Destination; mode: Mode; draft: Draft; note: string };
export type LeaseChange = { leaseId: number; version: number } & (
  | { kind: 'archive' | 'unarchive' | 'delete' }
  | { kind: 'restore'; from: number }
);
export type FolderChange = { id: number; previous: string; name: string | null };
export type SaveResult = { link: LeaseLink; error?: never } | { error: string; link?: never };
export const pageSize = 20;
export const tidy = (v: string) => v.trim().replace(/\s+/g, ' ');
export const normalized = (v: string) => tidy(v).toLowerCase();
export const validId = (v: number) => Number.isSafeInteger(v) && v > 0 && v <= 2147483647;
export const validName = (v: string, max = 100) =>
  typeof v === 'string' && v.length <= max && !!v.trim() && !v.includes('\0');
export function validDestination(target: Destination) {
  if (!target) return false;
  switch (target.kind) {
    case 'create':
      return validName(target.name);
    case 'add':
      return validId(target.portfolioId);
    case 'append':
      return validId(target.leaseId) && validId(target.version);
    default:
      return false;
  }
}
export function validChange(change: LeaseChange) {
  if (!change || !validId(change.leaseId) || !validId(change.version)) return false;
  return change.kind === 'restore'
    ? validId(change.from) && change.from < change.version
    : ['archive', 'unarchive', 'delete'].includes(change.kind);
}
export function prepareSave(request: SaveRequest): SaveRequest | undefined {
  if (
    !request ||
    !validDestination(request.destination) ||
    typeof request.mode !== 'string' ||
    !isMode(request.mode) ||
    typeof request.note !== 'string' ||
    request.note.length > 500 ||
    request.note.includes('\0')
  )
    return;
  const d = request.draft;
  if (
    !d ||
    typeof d !== 'object' ||
    Array.isArray(d) ||
    Object.keys(d).length > 500 ||
    Object.entries(d).some(
      ([k, v]) =>
        !/^[a-zA-Z][a-zA-Z0-9]{0,79}$/.test(k) ||
        Object.hasOwn(Object.prototype, k) ||
        typeof v !== 'string' ||
        v.includes('\0'),
    ) ||
    JSON.stringify(d).length > 240000
  )
    return;
  // Early history rows stored just the ISO code instead of the picker label.
  const currency = CURRENCY_LIST.find(
    (c) =>
      c === d.currency ||
      (typeof d.currency === 'string' && c.startsWith(d.currency.trim().toUpperCase() + ' ')),
  );
  if (
    !validName(d.entityName, 255) ||
    normalized(d.entityName) === 'company limited' ||
    !validName(d.leaseReference, 255) ||
    !currency
  )
    return;
  const draft = restore(d);
  draft.currency = currency;
  draft.entityName = tidy(d.entityName);
  draft.leaseReference = tidy(d.leaseReference);
  return { draft, mode: request.mode, destination: request.destination, note: request.note.trim() };
}
export function linkFor(p: Portfolio, lease: Lease): LeaseLink {
  return {
    portfolioId: p.id,
    name: p.name,
    leaseId: Number(lease.id),
    version: lease.version,
    reference: lease.draft.leaseReference,
    entityName: p.entityName,
    currency: p.currency,
  };
}
export function matchesLease(d: Draft, link: LeaseLink) {
  return (
    currencyCode(d) === link.currency &&
    normalized(d.entityName || '') === normalized(link.entityName) &&
    normalized(d.leaseReference || '') === normalized(link.reference)
  );
}
const labels: Record<string, string> = {
  ibr: 'Annual discount rate (%)',
  marketIbr: 'Incremental borrowing rate (%)',
  implicitRate: 'Implicit rate (%)',
  idc: 'Initial direct costs',
  lesseeIdc: 'Initial direct costs',
  grv: 'Residual value guarantee',
  urv: 'Unguaranteed residual value',
  nbv: 'Carrying amount',
  transDate: 'Transaction date',
  leasePayment: 'Payment per period',
  paymentAmount: 'Payment per period',
  newIBR: 'Revised discount rate (%)',
  timing: 'Payment timing',
  reportFrom: 'Reporting period start',
  modified: 'Include changes',
  termUnit: 'Term unit',
  saleStatus: 'Sale assessment',
};
export function changedInputs(previous: Draft, current: Draft) {
  return [...new Set([...Object.keys(previous), ...Object.keys(current)])]
    .filter((k) => k !== 'exampleId' && (previous[k] || '') !== (current[k] || ''))
    .map((k) => {
      const display = k
        .replace(/^event(\d+)/, 'Change $1 · ')
        .replace(/([a-z])([A-Z])/g, (_, a, b) => a + ' ' + b.toLowerCase());
      return {
        key: k,
        label: labels[k] ?? display.charAt(0).toUpperCase() + display.slice(1),
        before: previous[k],
        after: current[k],
      };
    });
}
