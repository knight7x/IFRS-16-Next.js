'use client';
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Equal,
  Minus,
  Plus,
  Sigma,
  X,
} from 'lucide-react';
import { formatDisplayDate as date, formatNumber as amount } from '@/lib/formatters';
import {
  calculation,
  journalGroups,
  pointName,
  pointOnDate,
  type Destination,
  type Selection,
} from '@/lib/inspection';
import type { Series } from '@/lib/plot';
import { tables, type Table } from '@/lib/tables';
import type { Schedule } from '@/lib/types';

type Props = {
  schedule: Schedule;
  series: Series[];
  context: string;
  start: Selection;
  onClose: (selection?: Selection) => void;
  onJump?: (target: Destination) => void;
};

// Reuse the same measurements and discount factors as the on-screen tables and workbook.
function WorkingTable({ table }: { table: Table }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <details className="source-details" onToggle={(e) => setExpanded(e.currentTarget.open)}>
      <summary>
        {table.title}
        <ChevronDown size={15} aria-hidden />
      </summary>
      {expanded && (
        <div className="source-scroll" role="region" tabIndex={0} aria-label={table.title + ' working'}>
          <table>
            <thead>
              <tr>
                {table.headers.map((h, i) => (
                  <th scope="col" key={i}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td key={j}>{typeof v === 'number' ? amount(v) : v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
export function BalanceInspector({ schedule: s, series, context, start, onClose, onJump }: Props) {
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [choice, choose] = useState(start);
  const [journalPage, showJournal] = useState(start.group !== undefined);
  const active = series.find((line) => line.kind === choice.kind) ?? series[0];
  const at = Math.min(choice.point, active.points.length - 1);
  const selected = active.points[at];
  const name = pointName(selected, at);
  const buyer = !!choice.buyer;
  const ledger = buyer ? s.sale!.buyerJournal : s.journalEntries;
  const entries = journalGroups(ledger, active, at);
  const sources = useMemo(
    () =>
      at
        ? []
        : tables(s).filter((t) =>
            ['Initial measurement', 'PV workings', 'PV of receipts', 'Discounting'].includes(t.title),
          ),
    [s, at],
  );
  const detail = calculation(s, active, at, sources);
  const code = s.currency.slice(0, 3);
  const counterpart = s.sale?.buyer === 'lender' ? 'Lender' : 'Buyer';
  const book = s.sale?.buyer === 'lender' ? 'Borrower' : 'Seller';
  const selectedEntry = choice.group;
  useLayoutEffect(() => {
    const node = dialog.current!;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = oldOverflow;
    };
  }, []);
  useLayoutEffect(() => {
    const container = body.current!;
    const group = container.querySelector<HTMLElement>('[data-selected="true"]');
    container.scrollTop = 0;
    if (group) group.scrollIntoView({ block: 'nearest' });
  }, [at, active, buyer, journalPage, selectedEntry]);

  function close() {
    onClose({ kind: active.kind, point: at });
  }
  function jump(target: Destination) {
    close();
    onJump?.(target);
  }
  function changePoint(point: number) {
    choose({ kind: active.kind, point, buyer });
  }
  const title = at
    ? selected.event
      ? 'Balance after ' + name.toLowerCase()
      : 'Closing balance'
    : 'Opening balance';
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      className="inspection-dialog non-printable"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="inspection-layout">
        <div className="inspection-heading">
          <div>
            <p>
              {context} <span aria-hidden>·</span> {code}
            </p>
            <h2 id={heading}>Calculation details</h2>
          </div>
          <button
            className="icon-action"
            type="button"
            aria-label="Close calculation details"
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        <div className="inspection-tools">
          <label className="inspect-choose">
            <select
              value={active.kind}
              aria-label="Balance to explain"
              onChange={(e) => {
                const next = series.find((line) => line.kind === e.target.value)!;
                choose({
                  kind: next.kind,
                  point: pointOnDate(next, selected.date) ?? next.points.length - 1,
                  buyer,
                });
              }}
            >
              {series.map((line) => (
                <option key={line.kind} value={line.kind}>
                  {line.label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
          <div className="inspection-period">
            <button
              type="button"
              aria-label="Previous period"
              disabled={!at}
              onClick={() => changePoint(at - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            <label className="inspect-choose">
              <select
                aria-label="Period to explain"
                value={at}
                onChange={(e) => changePoint(Number(e.target.value))}
              >
                {active.points.map((p, i) => (
                  <option key={i} value={i}>
                    {pointName(p, i)} · {date(p.date)}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden />
            </label>
            <button
              type="button"
              aria-label="Next period"
              disabled={at === active.points.length - 1}
              onClick={() => changePoint(at + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
        <div className="inspect-tabs" role="group" aria-label="Details to show">
          <button type="button" aria-pressed={!journalPage} onClick={() => showJournal(false)}>
            Calculation
          </button>
          <button type="button" aria-pressed={journalPage} onClick={() => showJournal(true)}>
            Journal entries
          </button>
        </div>
        <div ref={body} className="inspection-body" data-journal={journalPage}>
          <section className="inspect-figures" aria-label="Balance calculation">
            <div className="inspect-topline" aria-live="polite" aria-atomic="true">
              <span>{title}</span>
              <strong key={at + active.kind}>
                {amount(selected.value)} <small>{code}</small>
              </strong>
            </div>
            <dl className="movement-list">
              {detail.lines.map(([label, value, working], i) => (
                <div key={label + i}>
                  <dt>
                    {value < 0 ? (
                      <Minus size={14} aria-label="Subtract" />
                    ) : i ? (
                      <Plus size={14} aria-label="Add" />
                    ) : (
                      <Sigma size={14} aria-hidden />
                    )}
                    {working ? (
                      <span>
                        {label}
                        <small>{working}</small>
                      </span>
                    ) : (
                      label
                    )}
                  </dt>
                  <dd>{amount(Math.abs(value))}</dd>
                </div>
              ))}
              <div className="movement-total">
                <dt>
                  <Equal size={14} aria-hidden />
                  {title}
                </dt>
                <dd>{amount(selected.value)}</dd>
              </div>
            </dl>
            <p className="inspect-note">{detail.note}</p>
            {sources.map((t) => (
              <WorkingTable key={t.title} table={t} />
            ))}
            {onJump && (
              <button type="button" className="inspect-link" onClick={() => jump(detail.table)}>
                View {detail.table.table === 'ROU asset' ? 'ROU asset' : detail.table.table.toLowerCase()}{' '}
                <ArrowUpRight size={15} aria-hidden />
              </button>
            )}
          </section>
          <section className="inspect-book" aria-label="Linked journal entries">
            <div className="book-head">
              <h3>
                <BookOpen size={17} aria-hidden />
                Journal entries
              </h3>
              {!!s.sale?.buyerJournal.length && (
                <div role="group" aria-label="Accounting party" className="book-switch">
                  {[false, true].map((other) => (
                    <button
                      type="button"
                      key={String(other)}
                      aria-pressed={buyer === other}
                      onClick={() => choose({ kind: active.kind, point: at, buyer: other })}
                    >
                      {other ? counterpart : book}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="inspect-note">
              {at
                ? 'All postings after ' +
                  date(active.points[at - 1].date) +
                  ' through ' +
                  date(selected.date) +
                  '.'
                : 'All postings through commencement on ' + date(selected.date) + '.'}
              {buyer &&
                ' The calculation shows the ' +
                  book.toLowerCase() +
                  '’s balance. These entries are from the ' +
                  counterpart.toLowerCase() +
                  '’s books.'}
            </p>
            {!entries.length && <p className="no-postings">No entries for these dates.</p>}
            {entries.map((group) => {
              const first = group.lines[0];
              const entryLabel = 'Entry ' + first.group;
              return (
                <article
                  key={first.group}
                  className="linked-entry"
                  data-selected={selectedEntry === first.group}
                >
                  <div className="entry-head">
                    {onJump ? (
                      <button
                        type="button"
                        aria-label={
                          'Open ' +
                          entryLabel.toLowerCase() +
                          ' in ' +
                          (buyer ? 'buyer journal' : 'journal entries')
                        }
                        onClick={() =>
                          jump({
                            table: buyer ? 'Buyer journal' : 'Journal entries',
                            row: group.first,
                            group: first.group,
                          })
                        }
                      >
                        {entryLabel}
                        <ArrowUpRight size={14} aria-hidden />
                      </button>
                    ) : (
                      <span>{entryLabel}</span>
                    )}
                    <time dateTime={first.date}>{date(first.date)}</time>
                  </div>
                  <h4>{first.description ?? s.title}</h4>
                  <table
                    aria-label={entryLabel}
                    className={Math.max(group.debit, group.credit) >= 1_000_000 ? 'large-entry' : undefined}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Account</th>
                        <th scope="col">Debit</th>
                        <th scope="col">Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.lines.map((line, i) => (
                        <tr key={i}>
                          <th scope="row">{line.account}</th>
                          <td data-empty={line.debit === null}>{amount(line.debit)}</td>
                          <td data-empty={line.credit === null}>{amount(line.credit)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row">Total</th>
                        <td>{amount(group.debit)}</td>
                        <td>{amount(group.credit)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </article>
              );
            })}
            {at === 1 && (
              <button type="button" className="inspect-link" onClick={() => changePoint(0)}>
                View opening entries
                <ChevronLeft size={15} aria-hidden />
              </button>
            )}
          </section>
        </div>
        <p className="inspection-foot">
          Calculations use full precision. Journal entries are rounded to cents and can differ from the
          displayed movements.
        </p>
      </div>
    </dialog>,
    document.body,
  );
}
