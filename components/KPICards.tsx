'use client';
import { useMemo } from 'react';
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
} from 'lucide-react';
import { useFormData } from './Fields';
import { previewMetrics } from '@/lib/preview';
import { run } from '@/lib/workspace';
import { scenarioDraft, starter } from '@/lib/scenarios';
import { BalanceChart } from './BalanceChart';
import type { Destination } from '@/lib/inspection';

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
  onJump: (target: Destination) => void;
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

export default function KPICards({
  s,
  mode,
  currency,
  confirmed,
  showExample,
  onLoad,
  onJump,
  ...guide
}: Props) {
  const sample = useMemo(
    () => (showExample ? run(mode, scenarioDraft(starter[mode])) : undefined),
    [showExample, mode],
  );
  const data = s ?? sample;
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
          <BalanceChart
            key={data.classification + data.commencementDate + data.n + (sample ? 'sample' : 'draft')}
            schedule={data}
            context={title}
            onJump={confirmed ? onJump : undefined}
          />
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
