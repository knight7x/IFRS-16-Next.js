'use client';
import { useMemo, useState } from 'react';
import { LockKeyhole, ArrowRight, FileText, History } from 'lucide-react';
import { SignInButton } from './Account';
import { blank, example, modes } from '@/lib/workspace';
import { prepareDisclosure, comparison } from '@/lib/disclosures';
import type { Mode } from '@/lib/types';
import { formatNumber } from '@/lib/formatters';
import { lesseeExample } from '@/lib/lesseeExamples';
import { lessorExample } from '@/lib/lessorExamples';
import { saleExample } from '@/lib/saleExamples';

const labels = {
  lessee: 'Head office',
  lessor: 'Equipment portfolio',
  saleandleaseback: 'Warehouse transfer',
};
export default function ReportAccess({
  history = false,
  onCalculator,
}: {
  history?: boolean;
  onCalculator: (mode: Mode) => void;
}) {
  const [mode, select] = useState<Mode>('lessee');
  const rows = useMemo(() => {
    const draft = {
      ...example(mode, blank()),
      ...(mode === 'lessee'
        ? lesseeExample('basic')
        : mode === 'lessor'
          ? lessorExample('basic')
          : saleExample('fair')),
      assetClass: mode === 'lessor' ? 'Equipment' : 'Property',
      entityName: 'Orchard Limited',
    };
    const note = prepareDisclosure([{ mode, draft, id: 'sample' }], { date: '2027-12-31', compare: true });
    const table = comparison(note).find(
      (g) => g.title === (mode === 'lessor' ? 'Net investment · IFRS 16.93' : 'Lessee amounts · IFRS 16.53'),
    )!;
    return table.rows.filter(
      ([k]) =>
        [
          'Interest expense',
          'Lease liability',
          'Net lease cash outflow',
          'Sale and leaseback gain / (loss)',
          'Opening net investment',
          'Finance income',
          'Rents applied',
          'Closing net investment',
        ].includes(k) &&
        (mode === 'saleandleaseback' || !k.includes('leaseback')),
    );
  }, [mode]);
  const Icon = history ? History : FileText;
  return (
    <section className="panel note-access">
      <div>
        <p className="note-label">
          <LockKeyhole size={14} />
          Private workspace
        </p>
        <h2>{history ? 'Calculation history' : 'Lease disclosures'}</h2>
        <p className="muted">
          {history
            ? 'Find a saved lease by reference, reopen its schedule or combine contracts for one entity. Signed-in accounts keep the last ten calculations.'
            : 'Compare reporting periods, review lease balances and maturities, then export the note and supporting calculations to Excel or PDF.'}
        </p>
        <div className="note-actions mt-6">
          <SignInButton>
            <button className="primary">
              Sign in <ArrowRight size={16} />
            </button>
          </SignInButton>
          <button className="secondary" onClick={() => onCalculator(mode)}>
            Open calculator
          </button>
        </div>
        <p className="hint mt-4">
          Guest inputs stay in this browser tab. The example uses fictional contracts.
        </p>
      </div>
      <div className="note-example">
        <p className="note-label">
          <Icon size={16} />
          Worked example
        </p>
        <div className="note-options" aria-label="Worked example">
          {(Object.keys(modes) as Mode[]).map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => select(m)}>
              {modes[m]}
            </button>
          ))}
        </div>
        <h3 className="font-semibold">{labels[mode]}</h3>
        <p className="hint">Orchard Limited · USD</p>
        {history ? (
          <dl className="mt-4">
            {[
              ['Reference', mode === 'lessee' ? 'OFF-001' : mode === 'lessor' ? 'EQ-002' : 'WH-003'],
              ['Calculator', modes[mode]],
              ['Commencement', '1 Jan 2026'],
              ['Reporting date', '31 Dec 2027'],
            ].map(([k, v]) => (
              <div className="report-line" key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="note-scroll">
            <table className="note-table">
              <thead>
                <tr>
                  <th>Year ended</th>
                  <th>31 Dec 2027</th>
                  <th>31 Dec 2026</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([k, v, p]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{formatNumber(v)}</td>
                    <td>{formatNumber(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
