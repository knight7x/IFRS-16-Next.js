'use client';
import { useMemo, useState, useEffect } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ArrowUpRight, Sigma } from 'lucide-react';
import { balanceSeries, type Series } from '@/lib/plot';
import type { Schedule } from '@/lib/types';
import { pointName, pointOnDate, type Destination } from '@/lib/inspection';
import { formatDisplayDate as date, formatNumber } from '@/lib/formatters';
import { BalanceInspector } from './BalanceInspector';

type Props = {
  schedule: Schedule;
  context: string;
  onJump?: (target: Destination) => void;
  fixedKind?: Series['kind'];
  period?: { point: number; select: (point: number) => void };
  onPeriod?: (row: number | undefined) => void;
};
export function BalanceChart({ schedule, context, onJump, fixedKind, period, onPeriod }: Props) {
  const series = useMemo(() => balanceSeries(schedule), [schedule]);
  const [index, select] = useState(0);
  const [localPoint, pin] = useState<number>();
  const pinned = period?.point ?? localPoint;
  const [hover, point] = useState<number>();
  const [open, show] = useState(false);
  const active = fixedKind ? series.find((line) => line.kind === fixedKind) : (series[index] ?? series[0]);
  const at = hover ?? pinned;
  useEffect(() => {
    if (!onPeriod) return;
    // The opening point and any closing journal event have no schedule row.
    onPeriod(at && !active?.points[at]?.event ? at - 1 : undefined);
    return () => onPeriod(undefined);
  }, [active, at, onPeriod]);
  if (!active) return null;
  const { label, points } = active;
  const last = points.length - 1;
  const cursor = Math.min(at ?? 0, last);
  const locked = Math.min(pinned ?? 0, last);
  const selected = points[cursor];
  const caption = pointName(points[locked], locked);
  const values = points.map((p) => p.value);
  const top = Math.max(...values, 0),
    bottom = Math.min(...values, 0);
  const x = (i: number) => 4 + (312 * i) / last;
  const y = (v: number) => 92 - ((v - bottom) * 84) / (top - bottom || 1);
  const xy = points.map((p, i) => x(i) + ',' + y(p.value)).join(' ');
  function pick(i: number | undefined) {
    point(undefined);
    if (period) period.select(i ?? 0);
    else pin(i);
  }
  function inspect() {
    pick(locked);
    show(true);
  }
  return (
    <div className="plot">
      <div className="plot-head">
        {series.length === 1 || fixedKind ? (
          <span>
            {label}
            {fixedKind && <small>{schedule.currency.slice(0, 3)}</small>}
          </span>
        ) : (
          <label className="plot-choose">
            <select
              aria-label="Balance to chart"
              value={label}
              onChange={(e) => {
                const next = e.currentTarget.selectedIndex;
                select(next);
                point(undefined);
                pin(
                  pinned === undefined
                    ? undefined
                    : (pointOnDate(series[next], points[locked].date) ?? series[next].points.length - 1),
                );
              }}
            >
              {series.map((s) => (
                <option key={s.kind}>{s.label}</option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden />
          </label>
        )}
        <div className="chart-steps">
          <button
            type="button"
            aria-label="Previous chart period"
            disabled={!locked}
            onClick={() => pick(locked - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button type="button" title="Show calculation" aria-haspopup="dialog" onClick={inspect}>
            {caption}
          </button>
          <button
            type="button"
            aria-label="Next chart period"
            disabled={locked === last}
            onClick={() => pick(locked + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div
        className="plot-area"
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          const box = e.currentTarget.getBoundingClientRect();
          const fraction = (((e.clientX - box.left) / box.width) * 320 - 4) / 312;
          point(Math.max(0, Math.min(last, Math.round(last * fraction))));
        }}
        onPointerLeave={() => point(undefined)}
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
            className="balance-curve"
            key={label}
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
          last <= 9 || i === cursor || !i || i === last || p.event ? (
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

        {fixedKind && at !== undefined && (
          <span
            className="chart-value"
            aria-hidden
            style={{
              left: x(cursor) / 3.2 + '%',
              transform: `translateX(-${x(cursor) / 3.2}%)`,
              ...(y(selected.value) > 50
                ? { bottom: `calc(${100 - y(selected.value)}% + 12px)` }
                : { top: `calc(${y(selected.value)}% + 12px)` }),
            }}
          >
            {date(selected.date)} <strong>{formatNumber(selected.value)}</strong>
          </span>
        )}
        <input
          type="range"
          min={0}
          max={last}
          value={locked}
          aria-label={'Explore ' + label + ' balances'}
          aria-valuetext={
            pointName(points[locked], locked) +
            ' · ' +
            date(points[locked].date) +
            ' · ' +
            formatNumber(points[locked].value)
          }
          onChange={(e) => pick(Number(e.target.value))}
          onPointerDown={() => pick(locked)}
          onFocus={() => pick(locked)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') pick(undefined);
            if (e.key === 'Enter') {
              e.preventDefault();
              inspect();
            }
          }}
        />
      </div>
      <div className="plot-caption" aria-live={hover === undefined ? 'polite' : 'off'}>
        {at === undefined || fixedKind ? (
          <>
            <span>{date(points[0].date)}</span>
            <span>{date(points[last].date)}</span>
          </>
        ) : (
          <>
            <span>{date(selected.date)}</span>
            <strong>
              {formatNumber(selected.value)} {schedule.currency.slice(0, 3)}
            </strong>
          </>
        )}
      </div>
      <button type="button" className="explain-button" aria-haspopup="dialog" onClick={inspect}>
        <Sigma size={16} aria-hidden />
        {locked ? 'Explain ' + pointName(points[locked], locked).toLowerCase() : 'How was this calculated?'}
        <ArrowUpRight size={16} aria-hidden />
      </button>
      {open && (
        <BalanceInspector
          schedule={schedule}
          context={context}
          series={series}
          start={{ kind: active.kind, point: locked }}
          onClose={(next) => {
            if (next && (!fixedKind || next.kind === fixedKind)) {
              select(series.findIndex((item) => item.kind === next.kind));
              pick(next.point);
            }
            show(false);
          }}
          onJump={onJump}
        />
      )}
    </div>
  );
}
