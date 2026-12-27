'use client';
import { useState } from 'react';
import type { Schedule } from '@/lib/types';
import { report } from '@/lib/reporting';
import { formatNumber, formatDisplayDate } from '@/lib/formatters';
import { Printer } from 'lucide-react';
import { Locked, useUser } from './Account';

export default function Disclosures({
  s,
  entity,
  date,
  from,
  problem,
  onEdit,
}: {
  s?: Schedule;
  entity: string;
  date: string;
  from: string;
  problem: string;
  onEdit: (key: string, value: string) => void;
}) {
  const { isSignedIn } = useUser();
  const [generated, setGenerated] = useState(!!s && !!date);
  if (!isSignedIn)
    return (
      <Locked
        title="Financial statement extracts"
        description="Sign in to prepare and print a reporting-date extract from your calculated schedule."
      />
    );
  if (!s)
    return (
      <section className="panel p-8">
        <h2 className="text-xl font-bold">No active schedule</h2>
        <p className="mt-3">Calculate a lease or open an item from history to prepare a reporting extract.</p>
      </section>
    );
  const edit = (name: string, value: string) => {
    setGenerated(false);
    onEdit(name, value);
  };
  function render(data: Schedule) {
    if (!generated) return null;
    if (problem)
      return (
        <p className="error-msg" role="alert">
          {problem}
        </p>
      );
    if (!date || date < data.commencementDate)
      return (
        <p className="notice mt-5" role="alert">
          {data.title} requires a reporting date on or after {formatDisplayDate(data.commencementDate)}.
        </p>
      );
    try {
      const r = report(data, date);
      return (
        <article className="panel p-5 sm:p-8 mt-5">
          <h2 className="text-2xl font-bold break-words">{entity || 'Company Limited'}</h2>
          <p className="mt-2 font-semibold">
            {r.title} · {data.currency.slice(0, 3)}
          </p>
          <p className="hint mt-1">
            {formatDisplayDate(r.from)} – {formatDisplayDate(r.date)}
          </p>
          <div className="grid lg:grid-cols-2 gap-6 mt-7">
            {r.sections.map((section) => (
              <section key={section.title} className="print-card min-w-0">
                <h3 className="font-semibold text-lg mb-2 break-words">{section.title}</h3>
                <dl>
                  {section.items.map(([key, value]) => (
                    <div key={key} className="report-line">
                      <dt>{key}</dt>
                      <dd>{formatNumber(value)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
          {data.sale && (
            <section className="mt-6 print-card">
              <h3 className="font-semibold text-lg">Transaction assumptions</h3>
              <p className="hint mt-2 break-words">{data.sale.basis[0]}</p>
              {data.sale.variable && (
                <p className="hint mt-2">
                  Actual variable payments cover {data.sale.supplied} of {data.n} periods. Remaining amounts
                  are estimates. Separate contractual commitments from modelled reductions.
                </p>
              )}
              {data.sale.buyer !== 'none' && (
                <p className="hint mt-2">
                  The buyer has a separate set of books. Assess IFRS 9 credit losses independently.
                </p>
              )}
            </section>
          )}
          {data.lessor && (
            <section className="mt-6 print-card">
              <h3 className="font-semibold text-lg">Leasing activities and retained risk</h3>
              <p className="hint mt-2 break-words">
                {data.lessor.risk ||
                  'Complete the description of leasing activities, retained risk and safeguards under IFRS 16.92.'}
              </p>
              {!data.rentalRows && (
                <p className="hint mt-2">
                  The unguaranteed residual is shown at its discounted value. Current and non-current balances
                  are before loss allowance.
                </p>
              )}
              {!data.rentalRows && !Object.keys(data.lessor.credit).length && (
                <p className="hint mt-2">
                  No IFRS 9 loss allowance was supplied. Assess expected losses before reporting.
                </p>
              )}
            </section>
          )}
          <p className="hint mt-6">
            Single-contract extract. Partial periods use actual days. Review classifications, cash flows and
            any additional entity disclosures before reporting.
          </p>
        </article>
      );
    } catch (e) {
      return (
        <p role="alert" className="notice">
          {e instanceof Error ? e.message : 'Review the reporting date.'}
        </p>
      );
    }
  }
  return (
    <div id="printable-disclosures">
      <section className="panel p-5 sm:p-7 non-printable">
        <h2 className="text-xl font-bold">Financial statement extracts</h2>
        <p className="hint mt-2">
          {s.title} · Started {formatDisplayDate(s.commencementDate)} · {s.currency.slice(0, 3)}
        </p>
        <form
          className="fields mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            setGenerated(true);
          }}
        >
          <label className="field">
            Entity name
            <input value={entity} maxLength={255} onChange={(e) => edit('entityName', e.target.value)} />
          </label>
          <label className="field">
            Reporting date
            <input
              type="date"
              required
              min={s.commencementDate}
              max="9994-12-31"
              value={date}
              onChange={(e) => edit('reportingDate', e.target.value)}
            />
          </label>
          {(s.work || s.lessor || s.sale) && (
            <label className="field">
              Reporting period start (optional)
              <input
                type="date"
                value={from}
                max={date || undefined}
                onChange={(e) => edit('reportFrom', e.target.value)}
              />
            </label>
          )}
          <div className="flex flex-wrap items-center gap-3 col-span-full">
            <button className="primary">Generate extracts</button>
            {generated && !problem && date >= s.commencementDate && (
              <button type="button" className="secondary" onClick={() => window.print()}>
                <Printer size={16} />
                Print / save PDF
              </button>
            )}
          </div>
        </form>
      </section>
      {render(s)}
      {s.separateLeases?.map((item) => (
        <div key={item.title}>{render(item)}</div>
      ))}
    </div>
  );
}
