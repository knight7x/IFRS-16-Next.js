'use client';
import { useId, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, ListTree } from 'lucide-react';
import { comparison, byLease, type Disclosure, type ComparativeGroup } from '@/lib/disclosures';
import { formatDisplayDate as display, formatNumber } from '@/lib/formatters';
import { useReviewFocus } from './ReviewFocus';

function Line({
  note,
  group,
  row,
  delta,
}: {
  note: Disclosure;
  group: ComparativeGroup;
  row: ComparativeGroup['rows'][number];
  delta: boolean;
}) {
  const [expanded, toggle] = useState(false);
  const [label, value, previous] = row;
  const canExpand = note.current.contracts.length > 1;
  const amounts = (now: number, before: number) => (
    <>
      <td data-period={display(note.current.date)}>{formatNumber(now)}</td>
      {note.prior && <td data-period={display(note.prior.date)}>{formatNumber(before)}</td>}
      {delta && (
        <td className="note-delta non-printable" data-period="Change">
          {formatNumber((Math.round(now * 100) - Math.round(before * 100)) / 100)}
        </td>
      )}
    </>
  );
  return (
    <>
      <tr
        className={expanded ? 'open-line' : ''}
        data-wide={Math.max(Math.abs(value), Math.abs(previous), Math.abs(value - previous)) >= 1_000_000}
      >
        <th scope="row">
          {canExpand ? (
            <button
              type="button"
              className="contributor"
              aria-expanded={expanded}
              onClick={() => toggle(!expanded)}
            >
              {expanded ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
              {label}
            </button>
          ) : (
            label
          )}
        </th>
        {amounts(value, previous)}
      </tr>
      {expanded &&
        canExpand &&
        byLease(note, group, label).map((item) => (
          <tr
            className="lease-part non-printable"
            key={item.id}
            data-wide={
              Math.max(Math.abs(item.current), Math.abs(item.prior), Math.abs(item.current - item.prior)) >=
              1_000_000
            }
          >
            <th scope="row">{item.reference}</th>
            {amounts(item.current, item.prior)}
          </tr>
        ))}
    </>
  );
}
export default function DisclosureNote({
  note,
  narrative = '',
  setNarrative,
}: {
  note: Disclosure;
  narrative?: string;
  setNarrative?: (s: string) => void;
}) {
  const { current, prior } = note;
  const groups = useMemo(() => comparison(note), [note]);
  const focus = useReviewFocus(note.entity + ' · ' + display(current.date) + ' · ' + note.currency);
  const [showChange, setShowChange] = useState(false);
  const delta = !!prior && showChange;
  const key = useId();
  const demo = !setNarrative;
  function go(suffix: string) {
    const section = document.getElementById(key + suffix);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start' });
  }
  const books = Array.from(new Set(groups.map((g) => g.book)));
  const periods = prior ? [current, prior] : [current];
  const warnings = periods.flatMap((p) =>
    p.contracts.flatMap((c) => c.warnings.map((t) => display(p.date) + ' · ' + c.reference + ' — ' + t)),
  );
  return (
    <article className="panel note-pad note-paper mt-5" tabIndex={-1} {...focus.frame}>
      {focus.bar}
      <div className="note-heading">
        <div>
          <p className="note-label">
            <BookOpen size={15} aria-hidden />
            {demo ? 'Illustrative lease note' : 'Notes to the financial statements'}
          </p>
          <h2>{note.entity}</h2>
        </div>
        <div className="note-actions">
          <span className="note-chip">
            {note.currency} · {demo ? 'Example' : 'Draft for review'}
          </span>
          {focus.button}
        </div>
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
      <div className="note-navigator non-printable">
        <label className="section-choose">
          <ListTree size={17} aria-hidden />
          <select value="" aria-label="Jump to report section" onChange={(e) => go(e.currentTarget.value)}>
            <option disabled value="">
              Jump to section
            </option>
            <option value="register">Lease register</option>
            {books.map((book) => (
              <optgroup key={book} label={book}>
                {groups.map(
                  (g, i) =>
                    g.book === book && (
                      <option key={g.title} value={'group' + i}>
                        {g.title}
                      </option>
                    ),
                )}
              </optgroup>
            ))}
            <option value="review">Review before reporting</option>
          </select>
          <ChevronDown size={16} aria-hidden />
        </label>
        <span>
          {current.contracts.length} {current.contracts.length > 1 ? 'leases' : 'lease'} · {groups.length}{' '}
          {groups.length === 1 ? 'table' : 'tables'}
        </span>
        {prior && (
          <label className="change-toggle">
            <input type="checkbox" checked={delta} onChange={(e) => setShowChange(e.target.checked)} />
            Show change
          </label>
        )}
      </div>
      {delta && (
        <p className="hint mt-2 non-printable">
          Change shows the current amount less the prior amount.{' '}
          {demo ? '' : 'Print and Excel keep the original columns.'}
        </p>
      )}
      <section className="note-box note-target" id={key + 'register'} tabIndex={-1}>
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
      {current.contracts.length > 1 && !!groups.length && (
        <p className="hint mt-4 non-printable">Select a row label to see each lease’s share of the amount.</p>
      )}
      {books.map((book) => (
        <section key={book} className="note-book">
          <h3>{book}</h3>
          <div className="note-grid">
            {groups
              .filter((g) => g.book === book)
              .map((g) => (
                <section
                  key={g.title}
                  className="note-block print-card note-target"
                  tabIndex={-1}
                  id={key + 'group' + groups.indexOf(g)}
                >
                  <h4>{g.title}</h4>
                  <div className="note-scroll" tabIndex={0} role="region" aria-label={g.title}>
                    <table className="note-table" data-columns={delta ? 3 : prior ? 2 : 1}>
                      <thead>
                        <tr>
                          <th>{note.currency}</th>
                          <th>{display(current.date)}</th>
                          {prior && <th>{display(prior.date)}</th>}
                          {delta && <th className="non-printable">Change</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {g.rows.map((row) => (
                          <Line key={row[0]} group={g} row={row} note={note} delta={delta} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
          </div>
        </section>
      ))}
      <section className="note-box note-target" tabIndex={-1} id={key + 'review'}>
        <h3>Review before reporting</h3>
        <ul className="hint list-disc pl-5 space-y-2 mt-3">
          {[...new Set([...warnings, ...note.review])].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {setNarrative && (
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
        )}
        {narrative.trim() && <p className="note-print">{narrative}</p>}
      </section>
      <button type="button" className="guide-link mt-4 non-printable" onClick={() => go('register')}>
        Back to lease register
      </button>
    </article>
  );
}
