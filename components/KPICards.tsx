'use client';
import { useMemo, useState } from 'react';
import type { Schedule, Mode } from '@/lib/types';
import { labels } from '@/lib/tables';
import { formatNumber, formatDisplayDate as date } from '@/lib/formatters';
import {
  ArrowRight,
  ClipboardList,
  CalendarClock,
  CircleAlert,
  Circle,
  BookOpen,
  CircleCheck,
  ChevronDown,
} from 'lucide-react';
import { useFormData } from './Fields';
import { previewMetrics } from '@/lib/preview';
import { run } from '@/lib/workspace';
import { scenarioDraft, starter } from '@/lib/scenarios';
import { balanceSeries, type Series } from '@/lib/plot';

function Plot({ series }: { series: Series[] }) {
  const [index, select] = useState(0);
  const [position, point] = useState<number>();
  const { label, points } = series[index] ?? series[0];
  const last = points.length - 1;
  const at = position === undefined ? undefined : Math.min(position, last);
  const values = points.map((p) => p.value);
  const top = Math.max(...values, 0),
    bottom = Math.min(...values, 0);
  const x = (i: number) => 4 + (312 * i) / last;
  const y = (v: number) => 92 - ((v - bottom) * 84) / (top - bottom || 1);
  const xy = points.map((p, i) => x(i) + ',' + y(p.value)).join(' ');
  const cursor = at ?? 0;
  const selected = points[cursor];
  const caption = selected.event ?? (cursor ? 'Period ' + cursor : 'Opening');
  return (
    <div className="plot">
      <div className="plot-head">
        {series.length === 1 ? (
          <span>{label}</span>
        ) : (
          <label className="plot-choose">
            <select
              aria-label="Balance to chart"
              value={label}
              onChange={(e) => {
                select(e.currentTarget.selectedIndex);
                point(undefined);
              }}
            >
              {series.map((s) => (
                <option key={s.label}>{s.label}</option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
        )}
        <span>{at === undefined ? 'By period' : caption}</span>
      </div>
      <div
        className="plot-area"
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          const box = e.currentTarget.getBoundingClientRect();
          point(Math.max(0, Math.min(last, Math.round((last * (e.clientX - box.left)) / box.width))));
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse' && !e.currentTarget.matches(':focus-within')) point(undefined);
        }}
      >
        <svg viewBox="0 0 320 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="balanceFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--plot)" stopOpacity=".36" />
              <stop offset="1" stopColor="var(--plot)" stopOpacity=".015" />
            </linearGradient>
            <linearGradient id="balanceStroke" gradientUnits="userSpaceOnUse" x1="4" x2="316" y1="0" y2="0">
              <stop offset="0" stopColor="var(--plot)" />
              <stop offset="1" stopColor="var(--plot-end)" />
            </linearGradient>
          </defs>
          {[8, 36, 64, 92].map((v) => (
            <line
              key={v}
              x1="4"
              x2="316"
              y1={v}
              y2={v}
              stroke="var(--text-secondary)"
              strokeOpacity=".2"
              strokeDasharray="3 4"
            />
          ))}
          <polygon points={'4,' + y(0) + ' ' + xy + ' 316,' + y(0)} fill="url(#balanceFill)" />
          <polyline
            points={xy}
            fill="none"
            stroke="url(#balanceStroke)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {at !== undefined && (
            <line x1={x(cursor)} x2={x(cursor)} y1="5" y2="94" stroke="var(--accent)" strokeDasharray="3 3" />
          )}
        </svg>
        {/* Keep markers circular as the plot stretches to fit the panel width. */}
        {points.map((p, i) =>
          last <= 9 || i === cursor || !i || i === last ? (
            <span
              key={i}
              className={i === at ? 'plot-marker selected' : 'plot-marker'}
              aria-hidden
              style={{
                left: x(i) / 3.2 + '%',
                top: y(p.value) + '%',
                borderColor: `color-mix(in srgb, var(--plot-end) ${(100 * i) / last}%, var(--plot))`,
              }}
            />
          ) : null,
        )}
        <input
          type="range"
          min={0}
          max={last}
          value={cursor}
          aria-label={'Explore ' + label + ' balances'}
          aria-valuetext={caption + ' · ' + date(selected.date) + ' · ' + formatNumber(selected.value)}
          onChange={(e) => point(Number(e.target.value))}
          onFocus={() => point(cursor)}
          onBlur={() => point(undefined)}
        />
      </div>
      <div className="plot-caption">
        {at === undefined ? (
          <>
            <span>{date(points[0].date)}</span>
            <span>{date(points[last].date)}</span>
          </>
        ) : (
          <>
            <span>{date(selected.date)}</span>
            <strong>{formatNumber(selected.value)}</strong>
          </>
        )}
      </div>
    </div>
  );
}

type Props = {
  s?: Schedule;
  mode: Mode;
  currency: string;
  confirmed: boolean;
  showExample: boolean;
  issue: string;
  problemField?: string;
  onFocusField: (id: string) => void;
  onLoad: () => void;
};

function PreviewGuide({
  issue,
  problemField,
  onFocusField,
}: Pick<Props, 'issue' | 'problemField' | 'onFocusField'>) {
  const { data, core } = useFormData();
  const pending = core.filter(({ name }) => !data[name]?.trim());
  const entered = core.length - pending.length;
  const review = issue && (!pending.length || (problemField && data[problemField]?.trim()));
  return (
    <div className="preview-guide">
      <div className="guide-title">
        <ClipboardList size={19} aria-hidden />
        <h2>{review ? 'Review your inputs' : 'Complete your preview'}</h2>
        <span>
          {entered} of {core.length} entered
        </span>
      </div>
      <progress aria-label="Main inputs entered" value={entered} max={core.length} />
      {review && (
        <div className="review-note">
          <CircleAlert aria-hidden size={17} />
          <div>
            {issue}
            {problemField && (
              <button type="button" className="guide-link" onClick={() => onFocusField(problemField)}>
                Review field <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      )}
      {pending.length > 0 && (
        <p className="hint">
          Select a field to enter or edit it. Figures update as soon as the inputs are valid.
        </p>
      )}
      <ul>
        {core.map(({ name, label }) => {
          const filled = !!data[name]?.trim();
          const issue = review && name === problemField;
          return (
            <li key={name}>
              <button
                type="button"
                onClick={() => onFocusField(name)}
                className={issue ? 'needs-review' : filled ? 'entered' : ''}
              >
                {issue ? (
                  <CircleAlert size={17} aria-hidden />
                ) : filled ? (
                  <CircleCheck size={17} aria-hidden />
                ) : (
                  <Circle size={16} aria-hidden />
                )}
                <span className="sr-only">{issue ? 'Check ' : filled ? 'Edit ' : 'Enter '}</span>
                {label}
                <ArrowRight size={15} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PaymentDates() {
  const { periods, data } = useFormData();
  const first = periods[0];
  if (!first) return null;
  const custom =
    data.useCustomSchedule === 'true' ||
    data.paymentPlan === 'custom' ||
    data.paymentPlan === 'series' ||
    (data.paymentPlan === 'increase' && Number(data.freePeriods) > 0);
  return (
    <dl className="preview-dates">
      <div>
        <dt>
          <CalendarClock size={15} aria-hidden />
          Original periods
        </dt>
        <dd>{periods.length}</dd>
      </div>
      <div>
        <dt>{custom ? 'First period starts' : 'First due date'}</dt>
        <dd>{date(custom || data.timing === 'advance' ? first.start : first.date)}</dd>
      </div>
      <div>
        <dt>Original end</dt>
        <dd>{date(periods[periods.length - 1].date)}</dd>
      </div>
    </dl>
  );
}

export default function KPICards({ s, mode, currency, confirmed, showExample, onLoad, ...guide }: Props) {
  const sample = useMemo(
    () => (showExample ? run(mode, scenarioDraft(starter[mode])) : undefined),
    [showExample, mode],
  );
  const data = s ?? sample;
  const series = useMemo(() => (data ? balanceSeries(data) : []), [data]);
  const lines = data ? previewMetrics(data) : [];
  const title = confirmed ? 'Schedule summary' : s ? 'Live preview' : 'Worked example';
  const code = currency.slice(0, 3);
  const wide = lines.slice(1).some(([, value]) => formatNumber(value).length > 12);
  return (
    <section aria-label="Lease overview" className="summary finance-summary">
      <p className="sr-only" role="status" aria-atomic="true">
        {s &&
          title + '. ' + (labels[lines[0][0]] ?? lines[0][0]) + ' ' + formatNumber(lines[0][1]) + ' ' + code}
      </p>
      {data ? (
        <>
          <dl className={wide ? 'preview-figures long-figures' : 'preview-figures'}>
            {lines.map(([key, val], i) => (
              <div key={key} className={!i ? 'main-metric' : 'metric'}>
                <dt>
                  {labels[key] ?? key}
                  {i === 0 && (
                    <span className={sample ? 'preview-state sample' : 'preview-state'}>
                      {sample ? (
                        <BookOpen size={14} aria-hidden />
                      ) : confirmed ? (
                        <CircleCheck size={15} aria-hidden />
                      ) : (
                        <span className="live-dot" />
                      )}
                      {title}
                    </span>
                  )}
                </dt>
                <dd
                  data-currency={!i ? code : undefined}
                  aria-label={!i ? formatNumber(val) + ' ' + code : undefined}
                >
                  <span key={formatNumber(val)}>{formatNumber(val)}</span>
                </dd>
              </div>
            ))}
          </dl>
          {!!series.length && (
            <Plot key={data.classification + data.commencementDate + data.n} series={series} />
          )}
          {sample && (
            <div className="sample-info">
              <p className="sample-caption">
                {mode === 'lessee'
                  ? '3 years · 10,000 annually in advance · 10%'
                  : mode === 'lessor'
                    ? '5 years · 25,000 annually in arrears · 8% · 5,000 residual'
                    : 'Sale at 100,000 · Book value 80,000 · 3 years · 10,000 annually in arrears · 10%'}
              </p>
              <button type="button" className="use-sample" onClick={onLoad}>
                Load this example <ArrowRight size={15} aria-hidden />
              </button>
            </div>
          )}
        </>
      ) : (
        <PreviewGuide {...guide} />
      )}
      {!sample && <PaymentDates />}
    </section>
  );
}
