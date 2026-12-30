'use client';
import { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, Files, History } from 'lucide-react';
import { prepareDisclosure, type Disclosure } from '@/lib/disclosures';
import DisclosureNote from './DisclosureNote';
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
      return { data: prepareDisclosure(sources, { date, from, compare }) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Review the reporting period.' };
    }
  }, [sources, date, from, compare, ready]);
  const data = useMemo(
    () => outcome?.data && { ...outcome.data, entity: entity.trim() || outcome.data.entity },
    [entity, outcome],
  );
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
            requestAnimationFrame(() => {
              const note = document.querySelector<HTMLElement>('#printable-disclosures .note-paper');
              note?.focus({ preventScroll: true });
              note?.scrollIntoView({ block: 'start' });
            });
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
      {data && <DisclosureNote note={data} narrative={narrative} setNarrative={setNarrative} />}
    </div>
  );
}
