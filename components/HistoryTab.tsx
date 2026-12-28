'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, FileSpreadsheet, Files, Pencil, Trash2, Search, FileText } from 'lucide-react';
import { deleteCalculation, getCalculations, renameCalculation } from '@/app/actions';
import {
  filterHistory,
  savedSource,
  reference,
  startDate,
  currencyCode,
  selectionIssue,
  type Source,
  type Saved,
} from '@/lib/history';
import { formatDisplayDate as display } from '@/lib/formatters';
import { modes } from '@/lib/workspace';
import type { Mode } from '@/lib/types';
import { useUser } from './Account';
import ReportAccess from './ReportAccess';

type Row = Awaited<ReturnType<typeof getCalculations>>[number];
export type Action = 'open' | 'excel' | 'disclosures';
type Props = { onLoad: (sources: Source[], action: Action) => void; onCalculator: (mode: Mode) => void };
export default function HistoryTab(props: Props) {
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) return <p role="status">Loading history…</p>;
  if (!isSignedIn) return <ReportAccess history onCalculator={props.onCalculator} />;
  return <Records key={user?.id} {...props} />;
}
function Records({ onLoad, onCalculator }: Props) {
  const [rows, setRows] = useState<Row[]>();
  const [failed, setFailed] = useState(false);
  const [retry, reload] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState('latest');
  const [ids, select] = useState<string[]>([]);
  const [edit, setEdit] = useState<{ id: number; action: 'rename' | 'delete' }>();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    getCalculations()
      .then((result) => {
        if (active) setRows(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  function refresh() {
    setFailed(false);
    setRows(undefined);
    select([]);
    setEdit(undefined);
    setError('');
    setMessage('');
    reload((n) => n + 1);
  }
  async function change() {
    if (!edit || busy) return;
    const { id, action } = edit;
    const next = name.trim();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const done = action === 'delete' ? await deleteCalculation(id) : await renameCalculation(id, next);
      if (!done) {
        setError('This entry is unavailable. Refresh your history and try again.');
        return;
      }
      setRows((prev) =>
        action === 'delete'
          ? prev?.filter((r) => r.id !== id)
          : prev?.map((r) =>
              r.id !== id ? r : { ...r, inputs: { ...(r.inputs as object), leaseReference: next } },
            ),
      );
      if (action === 'delete') select((prev) => prev.filter((k) => k !== String(id)));
      setMessage(action === 'delete' ? 'Saved calculation deleted.' : 'Lease reference updated.');
      setEdit(undefined);
    } catch {
      setError('Could not confirm this change. Refresh the list before retrying.');
    } finally {
      setBusy(false);
    }
  }
  function editor(id: number, title: string) {
    if (edit?.id !== id) return null;
    return (
      <form
        className="note-edit"
        onSubmit={(e) => {
          e.preventDefault();
          void change();
        }}
      >
        {edit.action === 'rename' ? (
          <label className="field">
            Lease reference
            <input
              required
              type="text"
              maxLength={255}
              value={name}
              disabled={busy}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        ) : (
          <p>
            Delete <strong>{title}</strong> from your history? This is permanent. Open calculator drafts will
            stay in this tab.
          </p>
        )}
        <div className="note-actions">
          <button
            className={edit.action === 'delete' ? 'secondary note-danger' : 'primary'}
            disabled={busy || (edit.action === 'rename' && !name.trim())}
          >
            {busy ? 'Updating…' : edit.action === 'delete' ? 'Confirm delete' : 'Save reference'}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              setEdit(undefined);
              setError('');
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }
  const parsed = rows?.map((r) => ({ r, s: savedSource(r) })) ?? [];
  const saved = parsed.map((p) => p.s).filter((s): s is Saved => !!s);
  const chosen = saved.filter((s) => ids.includes(s.id));
  const issue = chosen.length ? selectionIssue(chosen) : '';
  const visible = filterHistory(saved, search, filter, order);
  function request(id: number, action: 'delete' | 'rename', value = '') {
    setEdit({ id, action });
    setName(value);
    setMessage('');
    setError('');
  }
  return (
    <section className="panel note-pad">
      <div className="note-heading">
        <div>
          <p className="note-label">
            <Files size={15} />
            Private workspace
          </p>
          <h2>Calculation history</h2>
        </div>
        {!!rows?.length && <span className="note-chip">{rows.length} of 10 saved</span>}
      </div>
      <p className="muted mt-2">
        Your ten most recent calculations. Opening a lease recalculates its original inputs with the current
        engine.
      </p>
      {failed ? (
        <div role="alert" className="notice">
          History could not be loaded.{' '}
          <button className="secondary" onClick={refresh}>
            Try again
          </button>
        </div>
      ) : !rows ? (
        <p role="status" className="mt-5">
          Loading history…
        </p>
      ) : !rows.length ? (
        <div className="note-box">
          <h3 className="font-semibold">No saved calculations yet</h3>
          <p className="hint my-2">Calculate a schedule while signed in to save its inputs here.</p>
          <button className="primary" onClick={() => onCalculator('lessee')}>
            Open calculator
          </button>
        </div>
      ) : (
        <>
          <div className="note-tools">
            <label className="field">
              <span className="flex gap-2 items-center">
                <Search size={15} />
                Search history
              </span>
              <input
                type="search"
                placeholder="Reference, entity, asset or currency"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label className="field">
              Calculator
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">All calculators</option>
                {Object.entries(modes).map(([key, text]) => (
                  <option key={key} value={key}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Sort by
              <select value={order} onChange={(e) => setOrder(e.target.value)}>
                <option value="latest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="entity">Entity name</option>
                <option value="date">Reporting date</option>
              </select>
            </label>
          </div>
          <div className="note-select">
            <div className="min-w-0">
              <strong aria-live="polite">
                {chosen.length ? chosen.length + ' selected' : 'Combined disclosures'}
              </strong>
              <p className="hint">
                {chosen.length
                  ? chosen.map(reference).join(' · ')
                  : 'Select one version of each lease for the same entity and currency.'}
              </p>
              {issue && (
                <p role="alert" className="mt-1 text-sm font-semibold">
                  {issue}
                </p>
              )}
            </div>
            <div className="note-actions">
              {chosen.length > 0 && (
                <button className="plain-button" onClick={() => select([])}>
                  Clear selection
                </button>
              )}
              <button
                className="primary"
                disabled={!chosen.length || !!issue || busy}
                onClick={() => onLoad(chosen, 'disclosures')}
              >
                <FileText size={16} />
                Prepare disclosures
              </button>
            </div>
          </div>
          {error && (
            <div role="alert" className="notice">
              {error}{' '}
              <button className="secondary" onClick={refresh}>
                Refresh
              </button>
            </div>
          )}
          {!visible.length && saved.length > 0 && (
            <div className="py-5">
              No matches.{' '}
              <button
                className="guide-link"
                onClick={() => {
                  setFilter('');
                  setSearch('');
                }}
              >
                Clear filters
              </button>
            </div>
          )}
          {visible.map((s) => {
            const { id, draft: d, mode } = s;
            const title = reference(s);
            return (
              <article key={id} className="note-record" data-selected={ids.includes(id)}>
                <div className="note-heading">
                  <div className="flex gap-3 items-start min-w-0">
                    <input
                      type="checkbox"
                      className="mt-1"
                      aria-label={'Select ' + title}
                      checked={ids.includes(id)}
                      onChange={(e) => select(e.target.checked ? [...ids, id] : ids.filter((n) => n !== id))}
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold">{title}</h3>
                      <p className="muted text-sm mt-1">
                        {d.entityName || 'Company Limited'} · {modes[mode]} ·{' '}
                        {currencyCode(d) || 'Review currency'}
                      </p>
                      <p className="hint mt-1">
                        {display(startDate(s)) || 'Review date'} ·{' '}
                        {d.reportingDate ? 'Report ' + display(d.reportingDate) : 'No report date'}
                      </p>
                      <p className="hint mt-1">
                        Saved{' '}
                        {new Date(s.createdAt).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="note-actions">
                    <button
                      disabled={busy}
                      className="secondary note-icon"
                      aria-label={'Rename ' + title}
                      title="Rename reference"
                      onClick={() => request(+id, 'rename', d.leaseReference || '')}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      disabled={busy}
                      className="secondary note-icon"
                      aria-label={'Delete ' + title}
                      title="Delete saved calculation"
                      onClick={() => request(+id, 'delete')}
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      disabled={busy || !currencyCode(d)}
                      className="secondary"
                      onClick={() => onLoad([s], 'excel')}
                    >
                      <FileSpreadsheet size={16} />
                      Excel
                    </button>
                    <button disabled={busy} className="secondary" onClick={() => onLoad([s], 'disclosures')}>
                      Disclosures
                    </button>
                    <button disabled={busy} className="primary" onClick={() => onLoad([s], 'open')}>
                      Open
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </div>
                {editor(+id, title)}
              </article>
            );
          })}
          {parsed
            .filter((p) => !p.s)
            .map(({ r }) => (
              <article className="note-record" key={r.id}>
                Unsupported saved inputs · {r.entityName || '#' + r.id}{' '}
                <button disabled={busy} className="secondary" onClick={() => request(r.id, 'delete')}>
                  Delete
                </button>
                {editor(r.id, 'record ' + r.id)}
              </article>
            ))}
        </>
      )}
      <p role="status" className="hint">
        {message}
      </p>
    </section>
  );
}
