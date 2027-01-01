'use client';
import { useState, type ReactNode } from 'react';
import { FileText, Search, X, ArrowUpRight } from 'lucide-react';
import { filterHistory, selectionIssue, reference, currencyCode, startDate, type Saved } from '@/lib/history';
import { modes } from '@/lib/workspace';
import { formatDisplayDate as display } from '@/lib/formatters';
import { useReviewFocus } from './ReviewFocus';

type Props = {
  saved: Saved[];
  onPrepare: (selected: Saved[]) => void;
  busy?: boolean;
  portfolio?: boolean;
  actions?: (record: Saved, title: string, leave: () => void) => ReactNode;
  editor?: (id: number, title: string) => ReactNode;
  status?: ReactNode;
};

export default function HistoryBrowser({
  saved,
  onPrepare,
  busy,
  actions,
  editor,
  status,
  portfolio,
}: Props) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [order, setOrder] = useState('latest');
  const [ids, select] = useState<string[]>([]);
  const [onlyChosen, setOnlyChosen] = useState(false);
  const demo = !actions;
  const focus = useReviewFocus(
    demo ? 'Example history · Orchard Limited' : portfolio ? 'Portfolio leases' : 'Calculation history',
  );
  const chosen = saved.filter((s) => ids.includes(s.id));
  const issue = chosen.length ? selectionIssue(chosen) : '';
  const filtered = filterHistory(saved, search, filter, order);
  const selectedOnly = onlyChosen && chosen.length > 0;
  const visible = selectedOnly ? chosen : filtered;
  function resetFilters() {
    setSearch('');
    setFilter('');
    setOnlyChosen(false);
  }
  function remove(id: string) {
    select(ids.filter((v) => v !== id));
    if (chosen.length === 1) setOnlyChosen(false);
  }
  function prepare(rows: Saved[]) {
    focus.leave();
    onPrepare(rows);
  }
  return (
    <section className="history-browser" {...focus.frame}>
      {focus.bar}
      <div className="history-controls">
        <div className="note-tools">
          <label className="field">
            <span className="flex gap-2 items-center">
              <Search size={15} />
              {portfolio ? 'Search leases' : 'Search history'}
            </span>
            <input
              type="search"
              placeholder="Reference, entity or currency"
              value={search}
              disabled={selectedOnly}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label className="field">
            Calculator
            <select value={filter} disabled={selectedOnly} onChange={(e) => setFilter(e.target.value)}>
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
            <select value={order} disabled={selectedOnly} onChange={(e) => setOrder(e.target.value)}>
              <option value="latest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="entity">Entity name</option>
              <option value="date">Reporting date</option>
            </select>
          </label>
        </div>

        {focus.button}
      </div>
      <div className="note-select select-history">
        <div className="min-w-0">
          <strong aria-live="polite">
            {chosen.length ? chosen.length + ' selected' : 'Combined disclosures'}
          </strong>
          {chosen.length ? (
            <div className="selected-refs">
              {chosen.map((s) => (
                <button
                  key={s.id}
                  aria-label={'Remove ' + reference(s) + ' from selection'}
                  onClick={() => remove(s.id)}
                  type="button"
                >
                  <span>{reference(s)}</span>
                  <X size={14} aria-hidden />
                </button>
              ))}
            </div>
          ) : (
            <p className="hint">Select one version of each lease for the same entity and currency.</p>
          )}
          {issue && (
            <p role="alert" className="mt-2 text-sm font-semibold">
              {issue}
            </p>
          )}
        </div>
        <div className="note-actions">
          {portfolio && !selectedOnly && filtered.some((s) => !ids.includes(s.id)) && (
            <button
              className="secondary"
              type="button"
              disabled={busy}
              onClick={() => select([...new Set([...ids, ...filtered.map((s) => s.id)])])}
            >
              {filtered.length === saved.length ? 'Select all leases' : 'Select matches'}
            </button>
          )}
          {!!chosen.length && (
            <button
              className="plain-button"
              type="button"
              onClick={() => {
                select([]);
                setOnlyChosen(false);
              }}
            >
              Clear selection
            </button>
          )}
          <button
            type="button"
            className="primary"
            disabled={!chosen.length || !!issue || busy}
            onClick={() => prepare(chosen)}
          >
            <FileText size={16} aria-hidden />
            {demo ? 'Preview combined note' : 'Prepare disclosures'}
          </button>
        </div>
      </div>
      {status}
      <div className="history-count">
        <span role="status">
          {visible.length} of {saved.length} {demo ? 'examples' : portfolio ? 'leases' : 'calculations'}
        </span>
        {(filter || search) && (
          <button type="button" className="guide-link" onClick={resetFilters}>
            Clear filters
          </button>
        )}
        {!!chosen.length && (
          <button
            type="button"
            className="guide-link"
            aria-pressed={selectedOnly}
            onClick={() => setOnlyChosen(!selectedOnly)}
          >
            {selectedOnly ? 'Back to list' : 'Show selected'}
          </button>
        )}
      </div>
      {!visible.length && !!saved.length && (
        <div className="note-box">
          <strong>No matching calculations</strong>
          <p className="hint">Try a different reference, entity, currency or calculator.</p>
        </div>
      )}
      {visible.map((s) => {
        const { id, draft: d, mode } = s;
        const title = reference(s);
        return (
          <article className="note-record" key={id} data-selected={ids.includes(id)}>
            <div className="note-heading">
              <label className="record-title">
                <input
                  type="checkbox"
                  aria-label={'Select ' + title}
                  checked={ids.includes(id)}
                  onChange={(e) => {
                    if (e.target.checked) select([...ids, id]);
                    else remove(id);
                  }}
                />
                <span>
                  <strong>{title}</strong>
                  <span className="hint">
                    {d.entityName || 'Company Limited'} · {currencyCode(d) || 'Review currency'}
                  </span>
                  <span className="record-mode">{modes[mode]}</span>
                </span>
              </label>
              <dl className="record-dates">
                <div>
                  <dt>Commencement</dt>
                  <dd>{display(startDate(s)) || 'Review date'}</dd>
                </div>
                <div>
                  <dt>Reporting date</dt>
                  <dd>{display(d.reportingDate) || 'Not set'}</dd>
                </div>
                {!demo && (
                  <div>
                    <dt>Saved</dt>
                    <dd>
                      {new Date(s.createdAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </dd>
                  </div>
                )}
              </dl>
              {actions ? (
                actions(s, title, focus.leave)
              ) : (
                <div className="note-actions">
                  <button type="button" className="secondary" onClick={() => prepare([s])}>
                    Preview note <ArrowUpRight size={15} aria-hidden />
                  </button>
                </div>
              )}
            </div>
            {editor?.(+id, title)}
          </article>
        );
      })}
    </section>
  );
}
