'use client';
import type { Schedule } from '@/lib/types';
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import { tables, details, type Table } from '@/lib/tables';
import { formatNumber, formatDisplayDate } from '@/lib/formatters';
import { ArrowUpRight, Printer, X, Table2, AlignJustify, ChevronDown } from 'lucide-react';
import TableFinder, { ScrollColumns } from './TableFinder';
import { useReviewFocus } from './ReviewFocus';
import { balanceSeries, type Series } from '@/lib/plot';
import { destinationRow, journalSelection, type Destination, type Selection } from '@/lib/inspection';
import { BalanceInspector } from './BalanceInspector';
import { BalanceChart } from './BalanceChart';
import PeriodReview from './PeriodReview';

export type TableTarget = Destination | string;

function ResultTabs({
  title,
  grid,
  index,
  onChange,
}: {
  title: string;
  grid: ReturnType<typeof tables>;
  index: number;
  onChange: (i: number) => void;
}) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = nav.current!;
    const item = el.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!item) return;
    function sync() {
      if (!item?.offsetWidth) return;
      el.style.setProperty('--pill-x', item.offsetLeft + 'px');
      el.style.setProperty('--pill-width', item.offsetWidth + 'px');
      el.dataset.ready = 'true';
      el.dataset.overflow = String(el.scrollWidth > el.clientWidth + 1);
      const gap = 6;
      if (item.offsetLeft < el.scrollLeft + gap) el.scrollLeft = item.offsetLeft - gap;
      if (item.offsetLeft + item.offsetWidth > el.scrollLeft + el.clientWidth - gap)
        el.scrollLeft = item.offsetLeft + item.offsetWidth - el.clientWidth + gap;
    }
    sync();
    const resize = new ResizeObserver(sync);
    resize.observe(el);
    for (const child of el.children) resize.observe(child);
    return () => resize.disconnect();
  }, [index, grid]);
  return (
    <nav ref={nav} className="result-tabs non-printable" aria-label={title + ' tables'}>
      {grid.map((t, i) => (
        <button
          type="button"
          key={t.title}
          onClick={() => onChange(i)}
          aria-pressed={index === i}
          onKeyDown={(event) => {
            const last = grid.length - 1;
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? last
                  : event.key === 'ArrowRight'
                    ? (i + 1) % grid.length
                    : event.key === 'ArrowLeft'
                      ? (i + last) % grid.length
                      : undefined;
            if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            (nav.current?.children[next] as HTMLButtonElement)?.focus({ preventScroll: true });
            onChange(next);
          }}
        >
          {t.title}
        </button>
      ))}
    </nav>
  );
}

export function ScheduleTable({
  s,
  entity,
  date,
  dashboard = false,
  navigationRef,
}: {
  s: Schedule;
  entity: string;
  date: string;
  dashboard?: boolean;
  navigationRef?: Ref<(target: TableTarget) => void>;
}) {
  const grid = useMemo(() => tables(s), [s]);
  const series = useMemo(() => balanceSeries(s), [s]);
  const [selection, inspect] = useState<Selection>();
  const [linked, setLinked] = useState<Destination>();
  const [compact, setCompact] = useState(false);
  const [periods, setPeriods] = useState<Partial<Record<Selection['kind'], number>>>({});
  const body = useRef<HTMLTableSectionElement>(null);
  const focus = useReviewFocus(
    s.title + ' schedule · ' + (entity || 'Company Limited') + ' · ' + s.currency.slice(0, 3),
  );
  // Highlight the period without rendering a large table on every pointer move.
  const markPeriod = useCallback((row: number | undefined) => {
    const rows = body.current;
    if (!rows) return;
    rows.querySelector('[data-chart-row]')?.removeAttribute('data-chart-row');
    if (row !== undefined) rows.rows.item(row)?.setAttribute('data-chart-row', '');
  }, []);
  const selectedRow = useRef<HTMLTableRowElement>(null);
  const [index, setIndex] = useState(0);
  const jump = useCallback(
    (target: TableTarget) => {
      const title = typeof target === 'string' ? target : target.table;
      const i = grid.findIndex((t) => t.title === title);
      if (i < 0) return;
      if (typeof target === 'string') {
        setLinked(undefined);
        setIndex(i);
        requestAnimationFrame(() => {
          const wrapper = body.current?.closest<HTMLElement>('.sheet-wrap');
          wrapper?.scrollTo(0, 0);
          wrapper?.focus({ preventScroll: true });
          wrapper?.scrollIntoView({ block: 'center' });
        });
        return;
      }
      const row = destinationRow(grid[i], target);
      if (row < 0) return;
      const line = series.find((item) => item.table === title);
      if (line?.points[row + 1] && !line.points[row + 1].event) {
        setPeriods((prev) => ({ ...prev, [line.kind]: row + 1 }));
      }
      setIndex(i);
      setLinked({ ...target, row });
    },
    [grid, series],
  );
  useImperativeHandle(navigationRef, () => jump, [jump]);
  useEffect(() => {
    if (!linked) return;
    const frame = requestAnimationFrame(() => {
      const row = selectedRow.current;
      if (!row) return;
      const wrapper = row.closest('.sheet-wrap');
      if (wrapper) wrapper.scrollLeft = 0;
      row.focus({ preventScroll: true });
      row.scrollIntoView({ block: 'center', inline: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [linked]);
  const table = grid[index] ?? grid[0];
  const balance = series.find((line) => line.table === table.title);
  const review = dashboard && !focus.active ? balance : undefined;
  const current = review ? Math.min(periods[review.kind] ?? 1, review.points.length - 1) : 0;
  const tabPoint = current && !review?.points[current].event ? current : 1;
  const selectPeriod = useCallback(
    (point: number) => {
      if (!review) return;
      setLinked(undefined);
      setPeriods((prev) => ((prev[review.kind] ?? 1) === point ? prev : { ...prev, [review.kind]: point }));
    },
    [review],
  );
  // Follow a pinned chart point within the scrollable sheet without moving the page.
  useLayoutEffect(() => {
    if (!review || linked || !current || review.points[current].event) return;
    const rows = body.current;
    const row = rows?.rows.item(current - 1);
    const sheet = rows?.closest<HTMLElement>('.sheet-wrap');
    if (!row || !sheet) return;
    const header = rows?.previousElementSibling?.getBoundingClientRect().height ?? 0;
    const top = row.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
    if (top < header) sheet.scrollTop += top - header - 1;
    else if (top + row.offsetHeight > sheet.clientHeight)
      sheet.scrollTop += top + row.offsetHeight - sheet.clientHeight;
  }, [current, review, linked]);
  const journal = table.title === 'Journal entries' || table.title === 'Buyer journal';
  const extra = details(s);
  const hasDates = table.headers.length > 1 && /^\d\d-\w{3}-\d{4}$/.test(String(table.rows[0]?.[0]));
  const hasInfo = !!(extra.length || s.modData || s.notes.length || s.upfront);
  function switchTable(i: number) {
    setLinked(undefined);
    setIndex(i);
  }
  function printTable() {
    const panel = focus.frame.ref.current!;
    const details = panel.querySelector('details');
    const collapsed = details && !details.open;
    if (collapsed) details.open = true;
    panel.setAttribute('data-print-table', '');
    try {
      window.print();
    } finally {
      panel.removeAttribute('data-print-table');
      if (collapsed) details.open = false;
    }
  }
  return (
    <section
      {...focus.frame}
      className="panel result-panel mt-6"
      data-compact={compact}
      data-dashboard={dashboard}
    >
      {focus.bar}
      <div className="schedule-toolbar">
        <div className="schedule-heading">
          <div className="schedule-title">
            <p className="note-label non-printable">
              <Table2 size={15} aria-hidden />
              {s.currency.slice(0, 3)} · {s.n}{' '}
              {s.sale?.change?.kind === 'full' ? 'original periods' : s.n === 1 ? 'period' : 'periods'}
            </p>
            <h2 className="text-xl font-bold">{s.title} schedule</h2>
            <p className="hint mt-1">
              {entity || 'Company Limited'}{' '}
              <span className="hidden print:inline">
                · {s.currency.slice(0, 3)} · {s.n} periods
              </span>
              {!s.rentalRows && ' · ' + (s.rate * 100).toFixed(4) + '% per period'}
              {date && ' · Reporting ' + formatDisplayDate(date)}
            </p>
          </div>
          <div className="note-actions non-printable">
            {focus.button}
            <button type="button" className="secondary" onClick={printTable}>
              <Printer size={16} />
              Print table
            </button>
          </div>
        </div>
        {hasInfo && (
          <details
            key={String(focus.active)}
            className="schedule-info"
            open={!focus.active && (!dashboard || !!s.notes.length || s.modData?.scope === 1)}
          >
            <summary className="non-printable">
              Schedule details{' '}
              {s.notes.length > 0 && ' · ' + s.notes.length + (s.notes.length === 1 ? ' note' : ' notes')}{' '}
              <ChevronDown size={15} aria-hidden />
            </summary>
            {!!extra.length && (
              <dl className="schedule-metrics">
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
                The lease ended on {formatDisplayDate(s.modData.date)}. The final scheduled row shows the
                balance immediately before termination. The termination journal clears both balances.
              </p>
            ) : (
              s.modData && (
                <p className="hint mt-4">
                  Last change on {formatDisplayDate(s.modData.date)} at {(s.modData.rate * 100).toFixed(4)}%
                  per period. The revised opening reflects the change and any advance payment. Open Changes to
                  trace each event.
                </p>
              )
            )}
            {!!s.upfront && (
              <p className="hint mt-3">
                The opening balance already excludes the first payment. Later advance payments are applied
                before interest.
              </p>
            )}
            {s.work && s.work.changes.length > 1 && (
              <p className="hint mt-2">
                Summary figures show the latest of {s.work.changes.length} changes. Earlier movements appear
                in Changes.
              </p>
            )}
            {s.notes.map((note) => (
              <p className="notice mt-3" key={note}>
                {note}
              </p>
            ))}
          </details>
        )}
      </div>
      <ResultTabs title={s.title} grid={grid} index={index} onChange={switchTable} />
      {review && (
        <div className="result-chart non-printable">
          <BalanceChart
            key={review.kind}
            schedule={s}
            context={s.title + ' schedule'}
            fixedKind={review.kind}
            period={{ point: current, select: selectPeriod }}
            onPeriod={markPeriod}
            onJump={jump}
          />
        </div>
      )}
      <div className="table-tools non-printable">
        <div className="table-identity">
          <label className="table-choose">
            <select
              aria-label="Schedule table"
              value={grid.indexOf(table)}
              onChange={(e) => switchTable(Number(e.target.value))}
            >
              {grid.map((t, i) => (
                <option key={t.title} value={i}>
                  {t.title}
                </option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden />
          </label>
          <span>
            {table.rows.length.toLocaleString('en-US')} {table.rows.length === 1 ? 'row' : 'rows'}
          </span>
          <button
            type="button"
            className="compact-toggle"
            aria-label="Compact rows"
            aria-pressed={compact}
            onClick={() => setCompact((c) => !c)}
            title="Compact rows"
          >
            <AlignJustify size={16} aria-hidden />
            <span>Compact rows</span>
          </button>
        </div>
        <TableFinder table={table} body={body} key={table.title + '-' + (linked?.row ?? '')} />
      </div>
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
      {(journal || balance || linked) && (
        <div className="trace-hint non-printable">
          {linked && (
            <button type="button" aria-label="Clear highlight" onClick={() => setLinked(undefined)}>
              {linked.group !== undefined ? 'Entry ' + linked.group : 'Row ' + (linked.row + 1)} highlighted{' '}
              <X size={14} aria-hidden />
            </button>
          )}
          {journal
            ? 'Select an entry date to review its period.'
            : review
              ? 'Select a row for the balance breakdown or a date for the full calculation.'
              : balance
                ? 'Select a period end to see the calculation and journal entries.'
                : null}
        </div>
      )}
      <ScrollColumns body={body} key={'columns' + table.title} />
      <div
        className="sheet-wrap"
        role="region"
        tabIndex={0}
        aria-label={table.title}
        key={table.title}
        data-freeze={hasDates}
      >
        <table className={table.title === 'Basis' ? 'sheet basis-sheet' : 'sheet'}>
          <thead>
            <tr>
              {table.headers.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={i < 1 || typeof table.rows[0]?.[i] === 'string' ? 'align-start' : ''}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={body}>
            {table.rows.map((_, i) => (
              <ScheduleRow
                key={i}
                table={table}
                i={i}
                s={s}
                series={series}
                balance={balance}
                linked={linked}
                selectedRow={selectedRow}
                inspect={inspect}
                isCurrent={current === i + 1}
                tabStop={i + 1 === tabPoint}
                selectPeriod={review ? selectPeriod : undefined}
              />
            ))}
          </tbody>
        </table>
      </div>
      {review && (
        <PeriodReview schedule={s} series={review} point={current} tables={grid} inspect={inspect} />
      )}
      <p className="hint mt-3">
        {journal
          ? s.work
            ? 'Entries use the net asset method. Interest and depreciation use changes in rounded balances so that the ledger clears to the cent.'
            : 'Each journal balances to the cent.'
          : 'Figures are shown to two decimal places. Calculations use unrounded amounts.'}
      </p>
      {selection && (
        <BalanceInspector
          schedule={s}
          series={series}
          context={s.title + ' schedule'}
          start={selection}
          onClose={(next) => {
            if (next && review?.kind === next.kind) selectPeriod(next.point);
            inspect(undefined);
          }}
          onJump={jump}
        />
      )}
    </section>
  );
}

// A chart scrub can move through hundreds of periods. Re-render just the two
// rows whose selection changed, leaving the other cells and search marks intact.
const ScheduleRow = memo(function ScheduleRow({
  s,
  table,
  i,
  series,
  balance,
  linked,
  selectedRow,
  inspect,
  isCurrent,
  tabStop,
  selectPeriod,
}: {
  s: Schedule;
  table: Table;
  i: number;
  series: Series[];
  balance?: Series;
  linked?: Destination;
  selectedRow: Ref<HTMLTableRowElement>;
  inspect: (selection: Selection) => void;
  isCurrent: boolean;
  tabStop: boolean;
  selectPeriod?: (point: number) => void;
}) {
  const row = table.rows[i];
  const journal = table.title === 'Journal entries' || table.title === 'Buyer journal';
  const entries = table.title === 'Buyer journal' ? s.sale!.buyerJournal : s.journalEntries;
  const closingColumn = table.headers.indexOf('Closing');

  const entry = journal ? entries[i] : null;
  const groupStart = entry && entry.group !== entries[i - 1]?.group;
  const point = balance?.points[i + 1];
  const link = groupStart
    ? journalSelection(series, entry, table.title === 'Buyer journal')
    : balance && point && !point.event && row[0] === formatDisplayDate(point.date)
      ? { kind: balance.kind, point: i + 1 }
      : undefined;
  const canSelect = !!selectPeriod && !!link;
  const target = linked?.row === i;
  const highlight = target || (linked?.group !== undefined && entry?.group === linked.group);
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
      ref={target ? selectedRow : undefined}
      data-period={canSelect ? i + 1 : undefined}
      onClick={
        canSelect
          ? (event) => {
              if ((event.target as Element).closest('button') || window.getSelection()?.isCollapsed === false)
                return;
              selectPeriod(i + 1);
            }
          : undefined
      }
      tabIndex={target ? -1 : undefined}
      className={[changed ? 'revised' : groupStart ? 'group-start' : '', highlight ? 'linked-row' : '']
        .join(' ')
        .trim()}
    >
      {row.map((v, j) => (
        <td key={j} className={typeof v === 'string' ? 'align-start' : ''}>
          {j === 0 && link ? (
            <button
              type="button"
              className="trace-date"
              aria-haspopup="dialog"
              aria-label={(entry ? 'Inspect entry ' + entry.group : 'Explain period ' + (i + 1)) + ' · ' + v}
              onClick={() => {
                if (canSelect) selectPeriod(i + 1);
                inspect(link);
              }}
            >
              {v}
              <ArrowUpRight size={14} aria-hidden />
            </button>
          ) : canSelect && j === closingColumn && typeof v === 'number' ? (
            <button
              type="button"
              className="period-amount"
              aria-label={'Review period ' + (i + 1) + ' · ' + row[0] + ' · ' + formatNumber(v)}
              aria-pressed={isCurrent}
              tabIndex={tabStop ? 0 : -1}
              onKeyDown={(event) => {
                if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
                const rows = event.currentTarget.closest('tbody')?.rows;
                if (!rows) return;
                const next =
                  event.key === 'ArrowUp'
                    ? i - 1
                    : event.key === 'ArrowDown'
                      ? i + 1
                      : event.key === 'Home'
                        ? 0
                        : event.key === 'End'
                          ? balance!.points.findLastIndex((p) => !p.event) - 1
                          : undefined;
                if (next === undefined) return;
                event.preventDefault();
                const button = rows[next]?.querySelector<HTMLButtonElement>('.period-amount');
                if (button) {
                  button.focus({ preventScroll: true });
                  selectPeriod(next + 1);
                }
              }}
              onClick={() => selectPeriod(i + 1)}
            >
              {formatNumber(v)}
            </button>
          ) : typeof v === 'number' ? (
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
});
