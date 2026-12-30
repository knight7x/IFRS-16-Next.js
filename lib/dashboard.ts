import type { Schedule } from './types';
import type { Series } from './plot';
import type { Selection } from './inspection';
import { formatDisplayDate as date } from './formatters';
import { money } from './lesseeJournal';

type Lines = [string, number][];
type Breakdown = { lines: Lines; note: string; table: string };
export type MetricSource = { selection: Selection } | Breakdown;

// The balance inspector already has the opening calculation and its journal.
// Use it only when it explains exactly the amount shown on the card.
const openingKinds: Record<string, Series['kind']> = {
  initialLiability: 'liability',
  initialROU: 'asset',
  financialLiability: 'financing',
  netInvestment: 'liability',
  initialCarrying: 'asset',
  assetRetained: 'asset',
};

export function metricSource(s: Schedule, key: string, series: Series[]): MetricSource {
  const amount = s.kpis[key];
  const opening = series.find((item) => item.kind === openingKinds[key]);
  if (opening && opening.points[0].value === money(amount)) {
    return { selection: { kind: opening.kind, point: 0 } };
  }
  const initial = 'Initial measurement';
  const basis = 'Basis';
  const rent = s.work ? 'Rent expense' : 'Rental income';
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  switch (key) {
    case 'totalInterest':
      return {
        lines: s.liabilityRows.map((row) => [date(row.date), row.interest]),
        note: 'Interest for each period comes from the lease liability schedule. The total uses unrounded amounts.',
        table: 'Lease liability',
      };
    case 'totalPayments': {
      const rows = s.liabilityRows;
      const lines: Lines = [
        ['Rent applied to the liability', sum(rows.map((r) => r.payment))],
        ['Advances at commencement and changes', sum(rows.map((r) => r.upfront))],
        ['Additional prepaid rent', s.work!.upfrontExtra],
        ['End payments', sum(rows.map((r) => r.terminal))],
        ['Penalties on changes', sum(s.work!.changes.map((c) => c.penalty))],
      ];
      return {
        lines: lines.filter(([, v], i) => !i || v !== 0),
        note: 'These payments exclude services, usage-based payments and sublease receipts. See the cash flow schedule for those amounts.',
        table: 'Cash flows',
      };
    }
    case 'exemptExpense':
    case 'netRent': {
      const rows = s.rentalRows!;
      return {
        lines: rows.map((row) => [date(row.date), row.income]),
        note: s.work
          ? 'Rent expense across the assessed lease term.'
          : 'Rental income across the scheduled periods.',
        table: rent,
      };
    }
    case 'periodicIncome':
    case 'firstRental':
    case 'periodicExpense':
      return {
        lines: [[date(s.rentalRows![0].date), s.rentalRows![0].income]],
        note: 'Compare the first period’s recognised amount with the payment in the rent schedule.',
        table: rent,
      };
    case 'firstDepreciation':
      return {
        lines: [[date(s.rouRows[0].date), s.rouRows[0].depreciation]],
        note: 'The asset schedule shows how depreciation affects the first closing balance.',
        table: s.lessor?.fair ? 'Investment property' : 'Depreciation',
      };
    case 'unearnedIncome':
      return {
        lines: [
          ['Gross investment', s.kpis.grossInvestment],
          ['Less net investment', -s.kpis.netInvestment],
        ],
        note: 'The difference between the gross and net investment at commencement.',
        table: initial,
      };
    case 'grossInvestment': {
      const rows = s.lessor!.original;
      return {
        lines: [
          ['Remaining fixed rents', sum(rows.map((r) => r.payment))],
          ['Amounts due at expiry', sum(rows.map((r) => r.terminal))],
        ],
        note: 'The opening gross investment excludes payments already received at commencement.',
        table: initial,
      };
    }
    case 'sellingProfit':
      return {
        lines: [
          ['Sales revenue', s.lessor!.sale!.revenue],
          ['Cost of sales', -s.lessor!.sale!.cost],
        ],
        note: 'The selling result is shown before any selling costs expensed separately.',
        table: initial,
      };
    case 'residualPV': {
      const n = s.lessor!.original.length;
      const discount = (1 + s.rate) ** n;
      return {
        lines: [
          ['PV of guaranteed residual', (s.GRV ?? 0) / discount],
          ['PV of unguaranteed residual', (s.URV ?? 0) / discount],
        ],
        note:
          'The original residual values are discounted over ' + n + ' ' + (n === 1 ? 'period.' : 'periods.'),
        table: 'PV of receipts',
      };
    }
    case 'profitLoss': {
      const sale = s.sale!;
      if (s.classification === 'financing')
        return {
          lines: [['Disposal gain recognised', 0]],
          note: 'The asset remains on the books and the transfer is a financing transaction.',
          table: basis,
        };
      const gain = sale.fair - sale.carrying;
      return {
        lines: [
          ['Adjusted sale proceeds', sale.fair],
          ['Prior carrying amount', -sale.carrying],
          ['Less result on rights retained', -gain * s.retainedRatio!],
        ],
        note: 'The disposal result reflects the rights transferred.',
        table: initial,
      };
    }
    case 'proceeds':
      return {
        lines: [['Contract proceeds', s.sale!.cash]],
        note:
          s.classification === 'financing'
            ? 'The proceeds are accounted for as financing.'
            : 'Initial measurement reconciles the contract price to fair value.',
        table: initial,
      };
    default:
      if (s.work?.exemption)
        return {
          lines: [['Amount recognised', 0]],
          note:
            'The ' +
            s.work.exemption.toLowerCase() +
            ' exemption applies. The rent expense schedule shows the amounts recognised.',
          table: rent,
        };
      return {
        lines: [['Amount at commencement', amount]],
        note: 'Review the components at commencement in the initial measurement table.',
        table: initial,
      };
  }
}
