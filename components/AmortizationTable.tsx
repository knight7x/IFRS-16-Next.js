'use client';
import type { Schedule } from '@/lib/types';
import { useMemo, useState } from 'react';
import { tables, details } from '@/lib/tables';
import { formatNumber, formatDisplayDate } from '@/lib/formatters';
import { Download, LockKeyhole, Printer } from 'lucide-react';
import { useUser, SignInButton } from './Account';

export function ScheduleTable({
  s,
  entity,
  date,
  onDownload,
}: {
  s: Schedule;
  entity: string;
  date: string;
  onDownload?: () => void;
}) {
  const { isSignedIn } = useUser();
  const grid = useMemo(() => tables(s), [s]);
  const [index, setIndex] = useState(0);
  const table = grid[index] ?? grid[0];
  const journal = table.title === 'Journal entries' || table.title === 'Buyer journal';
  const entries = table.title === 'Buyer journal' ? s.sale!.buyerJournal : s.journalEntries;
  const extra = details(s);
  return (
    <section className="panel result-panel p-4 sm:p-6 mt-6">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">{s.title} schedule</h2>
          <p className="hint mt-1">
            {entity || 'Company Limited'} · {s.currency.slice(0, 3)} · {s.n}{' '}
            {s.sale?.change?.kind === 'full' ? 'original periods' : s.n === 1 ? 'period' : 'periods'}
            {!s.rentalRows && ' · ' + (s.rate * 100).toFixed(4) + '% per period'}
            {date && ' · Reporting ' + formatDisplayDate(date)}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap non-printable">
          <button type="button" className="secondary" onClick={() => window.print()}>
            <Printer size={16} />
            Print table
          </button>
          {onDownload &&
            (isSignedIn ? (
              <button className="primary" type="button" onClick={onDownload}>
                <Download size={16} />
                Excel workbook
              </button>
            ) : (
              <SignInButton>
                <button type="button" className="secondary">
                  <LockKeyhole size={15} />
                  Sign in for Excel
                </button>
              </SignInButton>
            ))}
        </div>
      </div>
      {!!extra.length && (
        <dl className="mt-5 grid gap-4 grid-cols-2 md:grid-cols-4">
          {extra.map(([label, value]) => (
            <div className="min-w-0" key={label}>
              <dt className="hint">{label}</dt>
              <dd className="font-semibold mt-1 tabular-nums break-words">{formatNumber(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {s.modData?.scope === 1 ? (
        <p className="notice mt-4">
          The lease ended on {formatDisplayDate(s.modData.date)}. The final scheduled row shows the balance
          immediately before termination. The termination journal clears both balances.
        </p>
      ) : (
        s.modData && (
          <p className="hint mt-4">
            Last change on {formatDisplayDate(s.modData.date)} at {(s.modData.rate * 100).toFixed(4)}% per
            period. The revised opening reflects the change and any advance payment. Open Changes to trace
            each event.
          </p>
        )
      )}
      {!!s.upfront && (
        <p className="hint mt-3">
          The opening balance already excludes the first payment. Later advance payments are applied before
          interest.
        </p>
      )}
      {s.work && s.work.changes.length > 1 && (
        <p className="hint mt-2">
          Summary figures show the latest of {s.work.changes.length} changes. Earlier movements appear in
          Changes.
        </p>
      )}
      {s.notes.map((note) => (
        <p className="notice mt-3" key={note}>
          {note}
        </p>
      ))}
      <nav className="result-tabs non-printable" aria-label={s.title + ' tables'}>
        {grid.map((t, i) => (
          <button type="button" key={t.title} onClick={() => setIndex(i)} aria-pressed={table === t}>
            {t.title}
          </button>
        ))}
      </nav>
      <h3 className="hidden print:block font-semibold my-3">{table.title}</h3>
      {s.sale && (
        <p className="hint mb-3">
          {
            (
              {
                'Lease liability':
                  'Opening balances exclude advances collected at commencement or on a change date. Later advances are deducted before interest accrues.',
                'Buyer investment':
                  'The buyer uses the implicit rate on fixed rent and the unguaranteed residual. Terminal value is received in kind.',
                Financing:
                  'Only the financing component is shown here. The first advance is excluded from the opening balance. Any balloon falls at expiry.',
                Discounting:
                  'Original payment dates and present values before changes. Advance rent contributes to the retained right, with the paid amount excluded from the opening liability.',
                'Variable rent':
                  'A positive difference is an expense. A negative difference is a credit. Forecasts fill periods without actual amounts.',
                'Payment split':
                  'Lease payments exclude separate financing. The settlement fee is paid at the start of the change period. A balloon is paid at the final period end.',
                'Buyer journal':
                  'Buyer entries are shown independently. Do not combine these entries with the seller’s books.',
                'Journal entries':
                  'Seller entries include advances, disposal or financing, period-end movements and any interim reporting cut-offs.',
              } as Record<string, string>
            )[table.title]
          }
        </p>
      )}
      {s.lessor && (
        <p className="hint mb-3">
          {
            (
              {
                'PV of receipts':
                  'Original terms at commencement. The final column excludes advance rent already collected. Terminal amounts are discounted from expiry.',
                'Net investment':
                  'The opening balance follows any change effective that day. End settlement includes the asset returned in kind. Cash movements show bank receipts separately.',
                'Rental income':
                  'A positive closing balance is accrued rent. A negative balance is deferred income. Incentives are paid at the start of the applicable lease.',
                'Investment property':
                  'Enter fair values excluding accrued and prepaid rent. Periods without an assessment retain the last measurement less any direct costs expensed.',
                Depreciation:
                  'Opening balances include direct costs capitalised at the start of each agreement. Impairment reduces the closing amount.',
                'Cash movements':
                  'Costs and incentives are paid at commencement or modification. Usage and index changes settle at period end. End cash excludes the value of the asset returned.',
                'Journal entries':
                  'Entries cover the whole term, including any reporting cut-offs. Each group balances to the cent.',
              } as Record<string, string>
            )[table.title]
          }
        </p>
      )}
      {table.title === 'PV workings' && (
        <p className="hint mb-3">
          Original lease at commencement. A day-one payment is included in asset cost. Its contribution to the
          unpaid liability is zero.
        </p>
      )}
      {table.title === 'Cash flows' && (
        <p className="hint mb-3">
          Net lease outflows exclude separate services and sublease receipts. Variable rent and end payments
          fall at period end. Termination penalties are listed separately.
        </p>
      )}
      <div className="sheet-wrap" role="region" tabIndex={0} aria-label={table.title} key={table.title}>
        <table className={table.title === 'Basis' ? 'sheet basis-sheet' : 'sheet'}>
          <thead>
            <tr>
              {table.headers.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={
                    i < 1 || h === 'Account' || h === 'Payment date' || h === 'Cash date' ? 'align-start' : ''
                  }
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const entry = journal ? entries[i] : null;
              const changed =
                (s.sale?.change &&
                  ['Lease liability', 'ROU asset'].includes(table.title) &&
                  s.sale.change.period === i + 1) ||
                (s.lessor?.change &&
                  (table.title === 'Net investment' ||
                    table.title === 'Rental income' ||
                    table.title === 'Depreciation') &&
                  s.lessor.change.date === s.lessor.flows[i]?.start) ||
                !!s.work?.changes.some((c) =>
                  table.title === 'ROU asset'
                    ? s.rouRows[i]?.start === c.date
                    : table.title === 'Lease liability' && s.liabilityRows[i]?.start === c.date,
                );
              return (
                <tr
                  key={i}
                  className={
                    changed ? 'revised' : entry && entry.group !== entries[i - 1]?.group ? 'group-start' : ''
                  }
                >
                  {row.map((v, j) => (
                    <td key={j} className={typeof v === 'string' ? 'align-start' : ''}>
                      {typeof v === 'number' ? (
                        formatNumber(v)
                      ) : entry && j === 1 && entry.credit ? (
                        <span className="pl-5">{v}</span>
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hint mt-3">
        {journal
          ? s.work
            ? 'Entries use the net asset method. Interest and depreciation use changes in rounded balances so that the ledger clears to the cent.'
            : 'Each journal balances to the cent.'
          : 'Figures are shown to two decimal places. Calculations use unrounded amounts.'}
      </p>
    </section>
  );
}
