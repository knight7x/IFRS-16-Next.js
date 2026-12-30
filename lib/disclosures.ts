import { annualStart, check, months, priorYearEnd, validDate } from './schedule';
import { currencyCode, reference, selectionIssue, startDate, type Source } from './history';
import { run, modes } from './workspace';
import { money } from './lesseeJournal';
import { report, type ReportSection } from './reporting';
import type { Schedule } from './types';

export type ReportOptions = { date: string; from?: string; compare: boolean };
type Group = ReportSection & { book: string };
type Contract = {
  id: string;
  reference: string;
  mode: string;
  start: string;
  asset: string;
  title: string;
  status: string;
  groups: Group[];
  warnings: string[];
};
type PeriodNote = { from: string; date: string; contracts: Contract[]; groups: Group[]; estimated: boolean };
export type Disclosure = {
  entity: string;
  currency: string;
  current: PeriodNote;
  prior?: PeriodNote;
  review: string[];
};
export type ComparativeGroup = { book: string; title: string; rows: [string, number, number][] };
const bands = [
  'Within one year',
  'One to two years',
  'Two to three years',
  'Three to four years',
  'Four to five years',
  'After five years',
];
const lesseeBook = 'Lessee';
const sellerBook = 'Seller-lessee';
const buyerBook = 'Buyer · separate books';
const lessorFinance = 'Finance lessor';
const lessorOperating = 'Operating lessor';

function addGroups(groups: Group[]) {
  const totals = new Map<string, { book: string; title: string; items: Map<string, number> }>();
  for (const { book, title, items } of groups) {
    const key = JSON.stringify([book, title]);
    if (!totals.has(key)) totals.set(key, { book, title, items: new Map() });
    const summed = totals.get(key)!.items;
    for (const [label, value] of items) {
      check(Number.isFinite(value), 'The report contains an invalid amount. Check the lease terms.');
      const cents = (summed.get(label) ?? 0) + Math.round(money(value) * 100);
      check(Number.isSafeInteger(cents), 'The combined amount exceeds the supported precision.');
      summed.set(label, cents);
    }
  }
  return [...totals.values()].map(({ book, title, items }): Group => ({
    book,
    title,
    items: [...items].map(([label, v]) => [label, v / 100]),
  }));
}

// The same schedules are rerun for each cut-off. Preserve lines that occur
// in one year only, including prior disposals and changes of classification.
export function comparison(note: Disclosure): ComparativeGroup[] {
  const results = new Map<
    string,
    { book: string; title: string; rows: Map<string, [string, number, number]> }
  >();
  for (const [i, period] of [note.current, note.prior].entries()) {
    for (const { book, title, items } of period?.groups ?? []) {
      const key = JSON.stringify([book, title]);
      if (!results.has(key)) results.set(key, { book, title, rows: new Map() });
      const rows = results.get(key)!.rows;
      for (const [label, v] of items) {
        if (!rows.has(label)) rows.set(label, [label, 0, 0]);
        if (i === 0) rows.get(label)![1] = v;
        else rows.get(label)![2] = v;
      }
    }
  }
  return [...results.values()].map(({ book, title, rows }) => ({ book, title, rows: [...rows.values()] }));
}
// Reuse the note's grouping and rounding for each contributor. In particular, a
// buyer and a seller can have the same account name in two different books.
export function byLease(note: Disclosure, group: ComparativeGroup, label: string) {
  const parts = new Map<string, { id: string; reference: string; current: number; prior: number }>();
  for (const period of ['current', 'prior'] as const) {
    for (const contract of note[period]?.contracts ?? []) {
      const matching = contract.groups.filter((g) => g.book === group.book && g.title === group.title);
      const item = addGroups(matching)[0]?.items.find(([name]) => name === label);
      if (!item) continue;
      const line = parts.get(contract.id) ?? {
        id: contract.id,
        reference: contract.reference,
        current: 0,
        prior: 0,
      };
      line[period] = item[1];
      parts.set(contract.id, line);
    }
  }
  return [...parts.values()];
}

function contract(source: Source, s: Schedule, from: string, date: string, i: number): Contract {
  const { work: w, sale, lessor } = s;
  const failed = s.classification === 'financing';
  const asset = (w?.assetClass || lessor?.assetClass || sale?.assetClass || 'Unspecified class').trim();
  const name = reference(source) + (i ? ' · linked ' + i : '');
  const groups: Group[] = [],
    warnings: string[] = [];
  const result: Contract = {
    id: source.id + '/' + i,
    reference: name,
    mode: modes[source.mode],
    start: s.commencementDate,
    asset,
    title: s.title,
    status: 'Included',
    groups,
    warnings,
  };
  if (date < s.commencementDate) {
    result.status = 'Before commencement';
    if (!i)
      warnings.push(
        'Review commitments for a contract that has not yet commenced. No lease balances are included.',
      );
    if (w && w.prepaymentDate <= date && w.upfrontExtra) {
      const paid = w.prepaymentDate >= from ? w.upfrontExtra : 0;
      groups.push({
        book: lesseeBook,
        title: 'Before commencement',
        items: [
          ['Prepaid rent at close', w.upfrontExtra],
          ['Rent paid before commencement', paid],
        ],
      });
      groups.push({
        book: 'Lease summary',
        title: 'Lessee amounts · IFRS 16.53',
        items: [['Net lease cash outflow', paid]],
      });
    }
    return result;
  }
  const data = report(s, date);
  check(data.from === from, 'The calculation has a different reporting period.');
  const estimated = data.sections.some((g) => g.title.includes('including estimates'));
  if (estimated) {
    result.status = 'Includes estimates';
    warnings.push(
      'This period uses forecast variable rent. Update actual payments before relying on the cash, income or expense figures.',
    );
  }
  if (
    ((w && !w.exemption) || (sale && !failed) || (lessor && s.rentalRows)) &&
    (!asset || /^unspecified|^underlying asset$/i.test(asset))
  )
    warnings.push('Specify the underlying asset class in the calculator.');
  if (w && !i && source.draft.contractNote?.trim())
    warnings.push('Contract assessment · ' + source.draft.contractNote.trim());
  if (lessor) {
    if (lessor.risk) warnings.push(lessor.risk);
    if (!s.rentalRows && !Object.keys(lessor.credit).length)
      warnings.push('No loss allowance was entered. Assess IFRS 9 expected credit losses.');
  }
  if (w?.model === 'fair' || lessor?.fair)
    warnings.push('Review the investment property disclosures under IAS 40.');
  if (w?.model === 'revaluation') warnings.push('Complete the IAS 16 disclosures for revalued assets.');
  if (sale) {
    if (sale.scopeNote) warnings.push(sale.scopeNote);
    if (sale.buyer !== 'none')
      warnings.push('Buyer amounts belong to a separate entity. Review credit losses on any receivables.');
    if (failed)
      warnings.push(
        'The transfer is financing. The seller retains the original asset. Check any continuing depreciation outside this schedule.',
      );
  }
  const book = w
    ? lesseeBook
    : lessor
      ? s.rentalRows
        ? lessorOperating
        : lessorFinance
      : failed
        ? 'Seller · financing'
        : sellerBook;
  // A common summary combines only the seller's leaseback with ordinary
  // lessee amounts. Buyer books and unrelated financing stay separate.
  if (w || (sale && !failed)) {
    const lines = new Map(data.sections.filter((g) => !g.title.startsWith('Buyer')).flatMap((g) => g.items));
    const value = (key: string) => lines.get(key) ?? 0;
    const cash = w ? value('Net lease cash outflow') : value('Total rent paid') + value('Termination fees');
    const summary: ReportSection['items'] = [
      ['Interest expense', value('Interest expense')],
      ['Short-term lease expense', w?.exemption === 'Short-term' ? value('Rent expense') : 0],
      ['Low-value lease expense', w?.exemption === 'Low-value' ? value('Rent expense') : 0],
      [
        'Variable expense / (credit)',
        w
          ? value('Variable lease expense')
          : value('Variable expense / (credit)') + value('Modelled variable expense / (credit)'),
      ],
      ['Operating sublease income', value('Operating sublease income')],
      ['Net lease cash outflow', cash],
      ['Sale and leaseback gain / (loss)', value('Gain / (loss) on rights transferred')],
      ['Lease liability', value('Lease liability')],
    ];
    groups.push({ book: 'Lease summary', title: 'Lessee amounts · IFRS 16.53', items: summary });
    if (!w?.exemption) {
      groups.push({
        book: 'Lease summary',
        title: 'Right of use by class · ' + asset,
        items: [
          ['Additions', w ? value('Additions') : value('Retained cost at commencement')],
          ['Depreciation charge', w ? -value('Depreciation') : value('ROU depreciation')],
          ['Closing carrying amount', w ? value('Closing carrying amount') : value('Closing ROU asset')],
        ],
      });
      const maturity = data.sections.find(
        (g) => g.title === (w ? 'Contractual maturities' : 'Lease commitments'),
      )!;
      const amounts = new Map(maturity.items);
      const fixed = amounts.get(w ? 'Undiscounted payments' : 'Undiscounted fixed commitments')!;
      const extra = amounts.get('Additional modelled repayments') || 0;
      groups.push({
        book: 'Lease summary',
        title: 'Lease maturities · IFRS 16.58',
        items: [
          ...bands.map((k): [string, number] => [k, amounts.get(k)!]),
          ['Undiscounted fixed payments', fixed],
          ['Additional modelled repayments', extra],
          ['Less future finance charges', value('Lease liability') - fixed - extra],
          ['Closing lease liability', value('Lease liability')],
        ],
      });
    }
  }
  for (const g of data.sections) {
    // The entity on the draft identifies the seller. The buyer can differ
    // between contracts, so do not aggregate unidentified counterparties.
    const target = g.title.startsWith('Buyer') ? buyerBook + ' · ' + name : book;
    // Keep estimates visible while grouping like amounts across contracts.
    const title = g.title.replace(' including estimates', '');
    const items = g.items.map(([k, v]): [string, number] => [
      k.replace(/^Modelled variable expense/, 'Variable expense'),
      money(v),
    ]);
    if (g.title === 'Lease liability') {
      const fields = new Map(items);
      const noncurrent = items.find(([k]) => k === 'Non-current')!;
      noncurrent[1] = money(fields.get('Lease liability')! - fields.get('Current')!);
    }
    groups.push({ book: target, title, items });
  }
  return result;
}

function period(sources: Source[], from: string, date: string): PeriodNote {
  const contracts: Contract[] = [];
  for (const src of sources) {
    try {
      const active = startDate(src) <= date;
      const s = run(src.mode, {
        ...src.draft,
        reportFrom: active ? from : '',
        reportingDate: active ? date : '',
      });
      for (const [i, part] of [s, ...(s.separateLeases ?? [])].entries()) {
        contracts.push(contract(src, part, from, date, i));
      }
    } catch (error) {
      throw new Error(
        reference(src) +
          ' · ' +
          date +
          ' — ' +
          (error instanceof Error ? error.message : 'Review the inputs.'),
      );
    }
  }
  const groups = addGroups(contracts.flatMap((c) => c.groups));
  return {
    date,
    from,
    contracts,
    groups,
    estimated: contracts.some((c) => c.status === 'Includes estimates'),
  };
}

export function prepareDisclosure(sources: Source[], options: ReportOptions): Disclosure {
  const issue = selectionIssue(sources);
  check(!issue, issue);
  const date = validDate(options.date);
  check(date <= '9994-12-31', 'Choose a reporting date that allows five future maturity bands.');
  const from = validDate(options.from || annualStart(date));
  check(from <= date, 'Choose a reporting start on or before the reporting date.');
  const current = period(sources, from, date);
  let prior: PeriodNote | undefined;
  if (options.compare) {
    const end = priorYearEnd(date);
    check(end < from, 'For a period longer than one year, turn off the prior-year comparison.');
    const previous = from === annualStart(date) ? annualStart(end) : months(from, -12);
    check(previous <= end, 'Review the comparative start date.');
    prior = period(sources, validDate(previous), validDate(end));
  }
  const review = [
    'Confirm completeness, significant judgements, accounting policies, classifications and cash settlement against the ledger. Only selected contracts and their linked schedules are included.',
  ];
  if (
    sources.some(
      (s) => s.mode === 'lessee' || (s.mode === 'saleandleaseback' && s.draft.saleStatus === 'sale'),
    )
  )
    review.push(
      'IFRS 16.51–60 · Describe leasing activities, exemption elections, short-term commitments, variable amounts, options, guarantees, uncommenced commitments and covenants. Review costs capitalised elsewhere.',
    );
  if (
    sources.some(
      (s) =>
        s.mode === 'lessor' ||
        (s.mode === 'saleandleaseback' && ['operating', 'finance'].includes(s.draft.buyerMode)),
    )
  )
    review.push(
      'IFRS 16.89–97 · Describe leasing activities, significant investment movements, retained asset risks and risk management. Complete asset class and credit risk disclosures where relevant.',
    );
  if (sources.some((s) => s.mode === 'saleandleaseback'))
    review.push(
      'Explain the transfer of control, significant sale and leaseback terms and any estimates. Keep seller and buyer books separate.',
    );
  if (prior)
    review.push(
      'Both periods use the selected contract versions. Check prior-year assumptions, contracts that have since expired and comparative amounts against issued statements.',
    );
  return {
    entity: sources[0].draft.entityName.trim() || 'Company Limited',
    currency: currencyCode(sources[0].draft),
    current,
    prior,
    review,
  };
}
