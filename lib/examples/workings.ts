import { benchmarks, compareReadings } from '../benchmarks';
import { run } from '../workspace';
import { scenarioDraft } from '../scenarios';
import type { JournalEntry, Schedule } from '../types';
import { articleFor, type Example } from './directory';

function journalGroups(entries: JournalEntry[], date: string) {
  const groups = new Map<number, JournalEntry[]>();
  for (const line of entries) {
    if (line.date !== date) continue;
    const lines = groups.get(line.group) ?? [];
    lines.push(line);
    groups.set(line.group, lines);
  }
  if (!groups.size) throw new Error('No example journals for ' + date);
  return Array.from(groups.values());
}

function payments(s: Schedule, buyer: boolean) {
  const finance = buyer
    ? s.sale?.buyerInvestment
    : s.classification === 'financing'
      ? s.financingRows
      : s.liabilityRows;
  if (finance?.length) {
    return {
      title:
        buyer || s.lessor
          ? 'Net investment'
          : s.classification === 'financing'
            ? 'Financial liability'
            : 'Lease liability',
      headers: ['Opening', 'Interest', buyer || s.lessor ? 'Recovery' : 'Payment', 'Closing'],
      rows: finance.map((r) => ({
        date: r.date,
        values: [r.openingBalance, r.interest, r.payment + r.terminal, r.closingBalance],
      })),
      note:
        buyer || s.lessor
          ? 'Recovery includes rent and any residual settled at expiry. An advance at commencement is already reflected in the opening amount.'
          : 'Payments include any final settlement. The opening balance reflects any rent already paid at commencement. Interest uses the payment dates in the contract.',
    };
  }
  const rents = s.rentalRows;
  if (!rents?.length) throw new Error('Missing payment schedule');
  return {
    title: 'Accrued or deferred rent',
    headers: ['Opening', 'Income', 'Net cash', 'Closing'],
    rows: rents.map((r) => ({
      date: r.date,
      values: [r.opening, r.income, r.cash - r.incentive, r.closing],
    })),
    note: 'Net cash is fixed rent collected less incentives paid. Parentheses indicate a negative amount. A negative balance represents rent received in advance.',
  };
}

// Build from public preset inputs only, so reading or sharing a page cannot
// load a saved lease or replace a draft. The calculator confirms that separately.
export function workExample(item: Example) {
  const guide = articleFor(item);
  const draft = scenarioDraft(item);
  const result = run(item.mode, draft);
  const benchmark = benchmarks.find((b) => b.id === item.comparison?.id);
  const differences = benchmark ? compareReadings(benchmark, result).differences : 0;
  const buyer = guide.focus === 'buyer';
  const separate = guide.focus === 'separate';
  const schedule = separate ? result.separateLeases?.[0] : result;
  if (!schedule) throw new Error('Missing separate lease for ' + item.slug);
  const date =
    guide.focus === 'change'
      ? (result.modData?.date ?? result.lessor?.change?.date ?? result.sale?.change?.date)
      : separate || buyer || !guide.focus
        ? schedule.commencementDate
        : guide.focus;
  if (!date) throw new Error('Missing journal date for ' + item.slug);
  const journal = buyer ? result.sale!.buyerJournal : schedule.journalEntries;
  const steps = guide.steps(result);
  if (steps.some(([, value]) => !Number.isFinite(value))) throw new Error('Invalid amount for ' + item.slug);
  const role = buyer
    ? 'Buyer-lessor'
    : item.mode === 'saleandleaseback'
      ? 'Seller-lessee'
      : item.mode === 'lessee'
        ? 'Lessee'
        : 'Lessor';
  return {
    guide,
    steps,
    date,
    role,
    differences,
    highlight: steps[guide.highlight ?? 2],
    journal: journalGroups(journal, date),
    schedule: payments(schedule, buyer),
    change: result.modData?.date ?? result.lessor?.change?.date ?? result.sale?.change?.date,
    separate,
    sale: result.sale && result.classification !== 'financing',
    href: '/?tab=' + item.mode + '&example=' + item.key,
  };
}
