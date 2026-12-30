import { calculation, journalGroups } from './inspection';
import { money } from './lesseeJournal';
import type { Series } from './plot';
import type { Table } from './tables';
import type { Schedule } from './types';

// Reuse the detailed inspection's movements, including changes and terminal events.
// Display rounding must never change the recorded balance or a journal line.
export function periodReview(s: Schedule, series: Series, point: number, tables: Table[]) {
  const selected = series.points[point];
  const detail = calculation(s, series, point, tables);
  const movements = detail.lines
    .map(([label, amount]) => ({ label, amount: money(amount) }))
    .filter(({ amount }, i) => i === 0 || amount !== 0);
  const shown = movements.reduce((sum, line) => sum + Math.round(line.amount * 100), 0);
  const rounded = shown !== Math.round(selected.value * 100);
  const entries = journalGroups(s.journalEntries, series, point);
  const transferred = series.kind === 'asset' && s.work?.purchases && s.rouRows[point - 1]?.period === s.n;
  const title = !point
    ? 'Opening balance'
    : selected.event
      ? 'Balance after ' + selected.event.toLowerCase()
      : transferred
        ? 'ROU balance after transfer'
        : 'Closing balance';
  return {
    title,
    date: selected.date,
    value: selected.value,
    movements,
    rounded,
    entryCount: entries.length,
    firstGroup: entries[0]?.lines[0].group,
  };
}
