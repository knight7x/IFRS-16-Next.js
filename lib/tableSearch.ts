import type { Table } from './tables';
import { formatDisplayDate } from './formatters';

// Index displayed values once so searches never remove a line from the ledger.
const numbers = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});
function normalize(value: string) {
  return value
    .replace(/\b\d{4}-\d\d-\d\d\b/g, (iso) => {
      const date = new Date(iso);
      return !Number.isNaN(+date) && date.toISOString().startsWith(iso) ? formatDisplayDate(iso) : iso;
    })
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(
      /\b(\d{1,2})[ /]+([a-z]{3})[ /]+(\d{4})\b/g,
      (_, day, month, year) => day.padStart(2, '0') + '-' + month + '-' + year,
    );
}
export function tableIndex(table: Table) {
  return table.rows.map((row) =>
    row.map((value) => {
      if (typeof value !== 'number') return normalize(value ?? '');
      const digits = numbers.format(Math.abs(value));
      return value <= -0.005 ? '(' + digits + ') -' + digits : digits;
    }),
  );
}
const words = (q: string) => normalize(q.trim()).split(/\s+/).filter(Boolean);
export function findRows(index: string[][], query: string) {
  const terms = words(query);
  if (!terms.length) return [];
  const result: number[] = [];
  index.forEach((row, i) => {
    if (terms.every((t) => row.some((cell) => cell.includes(t)))) result.push(i);
  });
  return result;
}
export function findColumn(row: string[], query: string) {
  const terms = words(query);
  // The first column may already be pinned. Prefer a matching value beside it.
  const hit = row.findIndex((cell, i) => i > 0 && terms.some((term) => cell.includes(term)));
  return hit < 0 ? 0 : hit;
}
