'use client';

import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FileText,
  ListChecks,
  Pencil,
  X,
} from 'lucide-react';
import type { Schedule, Mode } from '@/lib/types';
import { previewMetrics, optionsSummary } from '@/lib/preview';
import { formatNumber as amount, formatDisplayDate as date } from '@/lib/formatters';
import { labels } from '@/lib/tables';
import { balanceSeries } from '@/lib/plot';
import { metricSource, type MetricSource } from '@/lib/dashboard';
import type { Draft } from '@/lib/workspace';
import { BalanceInspector } from './BalanceInspector';
import { ScheduleTable, type TableTarget } from './AmortizationTable';

type OpenTable = (target: TableTarget) => void;

function Working({
  label,
  value,
  code,
  detail,
  onClose,
  onJump,
}: {
  label: string;
  value: number;
  code: string;
  detail: Exclude<MetricSource, { selection: unknown }>;
  onClose: () => void;
  onJump: OpenTable;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="inspection-dialog metric-dialog non-printable"
      aria-labelledby="metric-heading"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="inspection-layout">
        <div className="inspection-heading">
          <div>
            <p>Calculation details · {code}</p>
            <h2 id="metric-heading">{label}</h2>
          </div>
          <button
            className="icon-action"
            type="button"
            onClick={onClose}
            aria-label="Close calculation details"
          >
            <X size={19} aria-hidden />
          </button>
        </div>
        <div className="metric-body" tabIndex={0} role="region" aria-label={label + ' breakdown'}>
          <p>{detail.note}</p>
          <dl>
            {detail.lines.map(([name, figure], i) => (
              <div key={i}>
                <dt>{name}</dt>
                <dd>{amount(figure)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="metric-total">
          <span>{label}</span>
          <strong>
            {amount(value)} {code}
          </strong>
        </div>
        <div className="metric-footer">
          <button
            type="button"
            className="primary"
            onClick={() => {
              onClose();
              onJump(detail.table);
            }}
          >
            View {detail.table.toLowerCase()} <ArrowRight size={17} aria-hidden />
          </button>
        </div>
      </div>
    </dialog>
  );
}

function ResultCards({ s, onJump }: { s: Schedule; onJump: OpenTable }) {
  const [metric, open] = useState<string>();
  const series = useMemo(() => balanceSeries(s), [s]);
  const detail = metric && metricSource(s, metric, series);
  const code = s.currency.slice(0, 3);
  const close = () => open(undefined);
  return (
    <section aria-label="Schedule summary" className="result-cards non-printable">
      {previewMetrics(s).map(([key, value]) => {
        const text = amount(value);
        return (
          <button
            key={key}
            type="button"
            className="result-card"
            aria-haspopup="dialog"
            onClick={() => open(key)}
          >
            <span className="card-label">
              {labels[key] ?? key}
              <ArrowUpRight size={17} aria-hidden />
            </span>
            <span
              className="card-amount"
              data-size={text.length > 15 ? 'huge' : text.length > 11 ? 'long' : 'normal'}
            >
              <strong>{text}</strong> <span>{code}</span>
            </span>
          </button>
        );
      })}
      {metric &&
        detail &&
        ('selection' in detail ? (
          <BalanceInspector
            schedule={s}
            series={series}
            start={detail.selection}
            context={labels[metric]}
            onClose={close}
            onJump={onJump}
          />
        ) : (
          <Working
            label={labels[metric] ?? metric}
            value={s.kpis[metric]}
            code={code}
            detail={detail}
            onClose={close}
            onJump={onJump}
          />
        ))}
    </section>
  );
}

type TermsProps = {
  s: Schedule;
  mode: Mode;
  draft: Draft;
  onEdit: (field?: string) => void;
  onReport?: () => void;
};
function ResultTerms({ s, mode, draft: d, onEdit, onReport }: TermsProps) {
  const [show, setShow] = useState(false);
  const sale = mode === 'saleandleaseback';
  const lessor = mode === 'lessor';
  const count =
    s.n + ' ' + (s.sale?.change?.kind === 'full' ? 'original periods' : s.n === 1 ? 'period' : 'periods');
  const title = sale ? 'Transaction terms' : lessor ? 'Lessor terms' : 'Lease terms';
  const custom = lessor
    ? d.useCustomSchedule === 'true'
    : sale
      ? d.paymentPlan === 'series'
      : d.paymentPlan === 'custom';
  const payment = sale ? 'payment' : lessor ? 'paymentAmount' : 'leasePayment';
  const series = sale ? 'salePayments' : lessor ? 'customPayments' : 'leasePayments';
  const term = mode === 'lessee' ? 'leaseTerm' : 'term';
  const unit = Number(d[term]) === 1 ? d.termUnit.replace(/s$/, '') : d.termUnit;
  const rows: [string, string, string][] = [
    [
      sale ? 'Transfer date' : 'Commencement date',
      date(s.commencementDate),
      sale ? 'transDate' : 'commencementDate',
    ],
    [
      sale ? 'Cash proceeds' : !lessor && d.termOptions === 'true' ? 'Non-cancellable term' : 'Lease term',
      sale ? amount(s.sale!.cash) : d[term] + ' ' + unit,
      sale ? 'salePrice' : term,
    ],
    [
      lessor
        ? 'Receipt per period'
        : sale && s.classification === 'financing'
          ? 'Repayment'
          : d.paymentPlan === 'increase'
            ? 'Starting payment'
            : !sale && d.allocation === 'split'
              ? 'Contract payment'
              : 'Payment per period',
      custom ? 'Custom schedule' : amount(Number(d[payment]?.replaceAll(',', '') || 0)),
      custom ? series : payment,
    ],
    ['Frequency', d.frequency, 'frequency'],
    [lessor ? 'Receipt timing' : 'Payment timing', s.timing === 'advance' ? 'Advance' : 'Arrears', 'timing'],
  ];
  if (sale)
    rows.splice(2, 0, [
      s.classification === 'financing' ? 'Financing term' : 'Leaseback term',
      d.term + ' ' + unit,
      'term',
    ]);
  if (!s.rentalRows) {
    const rate = sale
      ? d.rateSource === 'implicit'
        ? 'implicitRate'
        : 'marketIbr'
      : lessor
        ? 'implicitRate'
        : 'ibr';
    const solved =
      !d[rate] ||
      s.classification === 'financing' ||
      (mode === 'lessee' && d.discountSource === 'solve') ||
      (lessor && (d.rateMode === 'solve' || d.lessorType === 'dealer'));
    if (!solved)
      rows.push([lessor ? 'Annual implicit rate' : 'Annual discount rate', d[rate].trim() + '%', rate]);
    if (solved || s.frequency > 1)
      rows.push([
        'Rate per period',
        (s.rate * 100).toLocaleString('en-US', { maximumFractionDigits: 6 }) + '%',
        '',
      ]);
  }
  if (d.reportingDate) rows.push(['Reporting date', date(d.reportingDate), 'reportingDate']);
  return (
    <aside className="result-terms panel non-printable" aria-label={title}>
      <div className="terms-heading">
        <h2>
          <ListChecks size={20} aria-hidden />
          {title}
        </h2>
        <button type="button" className="guide-link" onClick={() => onEdit()}>
          <Pencil size={15} aria-hidden /> Edit inputs
        </button>
      </div>
      <button
        type="button"
        className="terms-expand"
        aria-expanded={show}
        aria-controls="term-list"
        onClick={() => setShow(!show)}
      >
        {date(s.commencementDate)} · {count} <ChevronDown size={17} aria-hidden />
      </button>
      <div id="term-list" data-visible={show}>
        <div className="term-summary">
          <p>
            {d.entityName.trim() || s.title} · {count}
          </p>
          <span>
            {s.currency.slice(0, 3)} · {optionsSummary(mode, d)}
          </span>
        </div>
        <dl>
          {rows.map(([key, value, field]) => (
            <div
              key={key}
              className={!field || value.length > 12 || key.length > 20 ? 'wide-term' : undefined}
            >
              <dt>{key}</dt>
              <dd>
                {!field ? (
                  <span>{value}</span>
                ) : (
                  <button
                    type="button"
                    aria-label={'Edit ' + key.toLowerCase() + ', ' + value}
                    onClick={() => onEdit(field)}
                  >
                    {value}
                    <Pencil aria-hidden size={13} />
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="terms-links">
          {onReport && (
            <button className="secondary" type="button" onClick={onReport}>
              <FileText size={16} aria-hidden />
              Prepare disclosures
            </button>
          )}
          <Link className="guide-link" href="/resources/documentation">
            <BookOpen size={16} aria-hidden /> Quick guide
          </Link>
        </div>
      </div>
    </aside>
  );
}

export default function ResultDashboard({
  navigationRef,
  error,
  ...terms
}: TermsProps & {
  navigationRef: RefObject<OpenTable | null>;
  error: string;
}) {
  const { s, draft } = terms;
  const info = { entity: draft.entityName, date: draft.reportingDate };
  return (
    <>
      <ResultCards s={s} onJump={(target) => navigationRef.current?.(target)} />
      {error && (
        <p role="alert" className="error-msg non-printable">
          {error}
        </p>
      )}
      {s.separateLeases?.length ? (
        <p className="notice non-printable">
          These figures cover the original contract.{' '}
          <a href="#additional-schedules">View separate schedules</a>
        </p>
      ) : null}
      <div className="report-grid">
        <ResultTerms {...terms} />
        <ScheduleTable s={s} {...info} navigationRef={navigationRef} dashboard />
      </div>
      {s.separateLeases?.length ? (
        <div id="additional-schedules" tabIndex={-1}>
          {s.separateLeases.map((item, i) => (
            <ScheduleTable key={i} s={item} {...info} />
          ))}
        </div>
      ) : null}
    </>
  );
}
