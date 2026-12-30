import { useId } from 'react';
import { ArrowUpRight, Sigma } from 'lucide-react';
import { formatDisplayDate, formatNumber } from '@/lib/formatters';
import type { Selection } from '@/lib/inspection';
import { periodReview } from '@/lib/periodReview';
import type { Series } from '@/lib/plot';
import type { Table } from '@/lib/tables';
import type { Schedule } from '@/lib/types';

type Props = {
  schedule: Schedule;
  tables: Table[];
  series: Series;
  point: number;
  inspect: (target: Selection) => void;
};

export default function PeriodReview({ schedule, tables, series, point, inspect }: Props) {
  const equationId = useId();
  const review = periodReview(schedule, series, point, tables);
  const date = formatDisplayDate(review.date);
  const target = { kind: series.kind, point };
  const full = review.movements.length > 1;
  return (
    <div className="period-review non-printable">
      <button
        className="period-working"
        type="button"
        aria-haspopup="dialog"
        aria-describedby={equationId}
        onClick={() => inspect(target)}
        aria-label={
          'Explain ' + series.label.toLowerCase() + ' · ' + review.title.toLowerCase() + ' · ' + date
        }
      >
        <span className="period-sigma">
          <Sigma aria-hidden size={19} />
        </span>
        <span className="period-detail" aria-live="polite" aria-atomic="true">
          <span className="period-title">
            {review.title} <time dateTime={review.date}>{date}</time>
          </span>
          <span id={equationId} className="period-equation">
            {full &&
              review.movements.map(({ label, amount }, i) => (
                <span key={i} title={label}>
                  <span className="sr-only">{label} </span>
                  {i > 0 && (amount < 0 ? '− ' : '+ ')}
                  {formatNumber(i ? Math.abs(amount) : amount)}{' '}
                </span>
              ))}
            <strong>
              {full && (review.rounded ? '≈ ' : '= ')}
              {formatNumber(review.value)}
            </strong>
          </span>
          {full && review.rounded && <small>Movements are rounded. The balance uses full precision.</small>}
        </span>
      </button>
      {review.firstGroup !== undefined ? (
        <button
          className="period-journal"
          type="button"
          aria-haspopup="dialog"
          onClick={() => inspect({ ...target, group: review.firstGroup })}
        >
          {review.entryCount === 1 ? 'View journal entry' : 'View ' + review.entryCount + ' journal entries'}{' '}
          <ArrowUpRight aria-hidden size={16} />
        </button>
      ) : (
        <span className="period-empty">No entries for this period</span>
      )}
    </div>
  );
}
