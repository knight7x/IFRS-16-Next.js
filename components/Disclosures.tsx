'use client';
import { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, Files, History } from 'lucide-react';
import { comparison, prepareDisclosure, type Disclosure } from '@/lib/disclosures';
import { formatDisplayDate as display, formatNumber } from '@/lib/formatters';
import { reference, currencyCode, type Source } from '@/lib/history';
import { modes } from '@/lib/workspace';
import type { Mode } from '@/lib/types';
import { useUser } from './Account';
import ReportAccess from './ReportAccess';

type Props = {
  sources: Source[];
  choices: Source[];
  onCalculator: (mode: Mode) => void;
  onHistory: () => void;
  onSwitch: (s: Source) => void;
};
export default function Disclosures(props: Props) {
  const { isSignedIn, isLoaded } = useUser();
  if (!isLoaded) return <p role="status">Loading disclosures…</p>;
  if (!isSignedIn) return <ReportAccess onCalculator={props.onCalculator} />;
  if (!props.sources.length)
    return (
      <section className="panel note-pad">
        <h2>Lease disclosures</h2>
        <p className="muted mt-2 mb-5">
          Calculate a schedule or choose one or more saved leases to prepare a note.
        </p>
        <div className="note-actions">
          <button className="primary" onClick={props.onHistory}>
            Choose from History
          </button>
          {(Object.keys(modes) as Mode[]).map((m) => (
            <button key={m} className="secondary" onClick={() => props.onCalculator(m)}>
              {modes[m]}
            </button>
          ))}
        </div>
      </section>
    );
  return <Prepare key={props.sources.map((s) => s.id).join('/')} {...props} />;
}
function Prepare({ sources, choices, onHistory, onSwitch }: Props) {
  const initial = sources[0].draft;
  const differentPeriods = sources.some(
    ({ draft }) =>
      draft.reportingDate !== initial.reportingDate ||
      (draft.reportFrom || '') !== (initial.reportFrom || ''),
  );
  const [date, setDate] = useState(differentPeriods ? '' : initial.reportingDate || '');
  const [from, setFrom] = useState(differentPeriods ? '' : initial.reportFrom || '');
  const [entity, setEntity] = useState(initial.entityName || '');
  const [compare, setCompare] = useState(true);
  const [ready, setReady] = useState(!!date);
  const [narrative, setNarrative] = useState('');
  const [exportError, setExportError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const outcome = useMemo(() => {
    if (!ready) return;
    try {
      const data = prepareDisclosure(sources, { date, from, compare });
      return { data: { ...data, entity: entity.trim() || data.entity } };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Review the reporting period.' };
    }
  }, [sources, date, from, compare, ready, entity]);
  const data = outcome?.data;
  async function excel(note: Disclosure) {
    setDownloading(true);
    setExportError('');
    try {
      const { downloadDisclosure } = await import('@/lib/disclosureExport');
      downloadDisclosure(note, narrative);
    } catch {
      setExportError('Excel could not be generated. Please retry.');
    } finally {
      setDownloading(false);
    }
  }
  const edited = () => {
    setReady(false);
    setExportError('');
  };
  return (
    <div id="printable-disclosures">
      <section className="panel note-pad non-printable">
        <div className="note-heading">
          <div>
            <p className="note-label">
              <Files size={15} />
              Reporting workspace
            </p>
            <h2>Lease disclosures</h2>
          </div>
          <button className="secondary" onClick={onHistory}>
            <History size={16} />
            Choose from History
          </button>
        </div>
        <div className="note-select">
          <div className="min-w-0">
            <strong>
              {sources.length === 1 ? reference(sources[0]) : sources.length + ' saved calculations'}
            </strong>
            <p className="hint">
              {sources.length === 1 ? modes[sources[0].mode] : sources.map(reference).join(' · ')} ·{' '}
              {currencyCode(initial)}
              {differentPeriods && !date && (
                <span className="block mt-1">
                  The saved periods differ. Choose one reporting period for all selected contracts.
                </span>
              )}
            </p>
          </div>
          {choices.length > 0 && (
            <label className="field">
              Active calculator
              <select
                value={sources.length === 1 ? sources[0].id : ''}
                onChange={(e) => {
                  const choice = choices.find((s) => s.id === e.target.value);
                  if (choice) onSwitch(choice);
                }}
              >
                {!sources[0].id.startsWith('draft-') && (
                  <option value={sources.length === 1 ? sources[0].id : ''}>History selection</option>
                )}
                {choices.map((c) => (
                  <option value={c.id} key={c.id}>
                    {modes[c.mode]} · {reference(c)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setReady(true);
          }}
        >
          <div className="note-tools">
            <label className="field">
              Entity name
              <input
                maxLength={255}
                value={entity}
                readOnly={sources.length > 1}
                onChange={(e) => setEntity(e.target.value)}
              />
            </label>
            <label className="field">
              Period start (optional)
              <input
                type="date"
                min="1000-01-01"
                max={date || undefined}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  edited();
                }}
              />
            </label>
            <label className="field">
              Reporting date
              <input
                required
                type="date"
                min="1000-01-01"
                max="9994-12-31"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  edited();
                }}
              />
            </label>
          </div>
          <div className="note-heading">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
                Compare with prior year
              </label>
              <p className="hint mt-2">
                Leave the start blank for a full year. Report changes leave calculator inputs intact.
              </p>
            </div>
            <div className="note-actions">
              <button className="primary">Generate note</button>
              {data && (
                <>
                  <button
                    type="button"
                    className="secondary"
                    disabled={downloading}
                    onClick={() => void excel(data)}
                  >
                    <FileSpreadsheet size={16} />
                    {downloading ? 'Preparing…' : 'Excel'}
                  </button>
                  <button type="button" className="secondary" onClick={() => window.print()}>
                    <Printer size={16} />
                    Print / save PDF
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
        {(outcome?.error || exportError) && (
          <p className="notice mt-4" role="alert">
            {outcome?.error || exportError}
          </p>
        )}
      </section>
      {data && <Note note={data} narrative={narrative} setNarrative={setNarrative} />}
    </div>
  );
}

function Note({
  note,
  narrative,
  setNarrative,
}: {
  note: Disclosure;
  narrative: string;
  setNarrative: (s: string) => void;
}) {
  const { current, prior } = note;
  const groups = comparison(note);
  const books = Array.from(new Set(groups.map((g) => g.book)));
  const periods = prior ? [current, prior] : [current];
  const warnings = periods.flatMap((p) =>
    p.contracts.flatMap((c) => c.warnings.map((t) => display(p.date) + ' · ' + c.reference + ' — ' + t)),
  );
  return (
    <article className="panel note-pad note-paper mt-5">
      <div className="note-heading">
        <div>
          <p className="note-label">Notes to the financial statements</p>
          <h2>{note.entity}</h2>
        </div>
        <span className="note-chip">{note.currency} · Draft for review</span>
      </div>
      <p className="font-semibold mt-3">
        Leases · {display(current.from)} – {display(current.date)}
      </p>
      {prior && (
        <p className="hint mt-1">
          Comparative period · {display(prior.from)} – {display(prior.date)}
        </p>
      )}
      <p className="hint mt-2">
        The summary repeats amounts from the detailed tables. Keep buyer and seller amounts separate.
      </p>
      {periods.some((p) => p.estimated) && (
        <p role="alert" className="notice mt-4">
          Includes estimated variable payments. Review the affected contracts and replace forecasts before
          reporting.
        </p>
      )}
      <section className="note-box">
        <h3>Lease register</h3>
        {current.contracts.map((c) => (
          <div className="note-register" key={c.id}>
            <div>
              <strong>{c.reference}</strong>
              <p className="hint">
                {c.title} · {c.asset} · {display(c.start)}
              </p>
            </div>
            <span className="hint">{c.status}</span>
          </div>
        ))}
      </section>
      {!groups.length && (
        <p className="notice mt-4">
          No selected lease has commenced or generated a prepayment at these dates.
        </p>
      )}
      {books.map((book) => (
        <section key={book} className="note-book">
          <h3>{book}</h3>
          <div className="note-grid">
            {groups
              .filter((g) => g.book === book)
              .map((g) => (
                <section key={g.title} className="note-block print-card">
                  <h4>{g.title}</h4>
                  <div className="note-scroll" tabIndex={0} role="region" aria-label={g.title}>
                    <table className="note-table">
                      <thead>
                        <tr>
                          <th>{note.currency}</th>
                          <th>{display(current.date)}</th>
                          {prior && <th>{display(prior.date)}</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {g.rows.map(([label, value, previous]) => (
                          <tr key={label}>
                            <th scope="row">{label}</th>
                            <td>{formatNumber(value)}</td>
                            {prior && <td>{formatNumber(previous)}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
          </div>
        </section>
      ))}
      <section className="note-box">
        <h3>Review before reporting</h3>
        <ul className="hint list-disc pl-5 space-y-2 mt-3">
          {[...new Set([...warnings, ...note.review])].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <label className="field block mt-5 non-printable">
          Entity-specific notes
          <textarea
            className="mt-2"
            rows={4}
            maxLength={6000}
            placeholder="Describe leasing activities, options, risks and significant judgements."
            value={narrative}
            onChange={(e) => setNarrative(e.target.value)}
          />
          <small>
            Included in Excel and print. Export before leaving this report. Notes are not saved to History.
          </small>
        </label>
        {narrative.trim() && <p className="note-print">{narrative}</p>}
      </section>
    </article>
  );
}
