import type { Schedule, Mode } from '@/lib/types';
import { labels } from '@/lib/tables';
import { formatNumber, formatDisplayDate } from '@/lib/formatters';
import { ChartNoAxesCombined, CircleCheck } from 'lucide-react';

function Curve({ s }: { s: Schedule }) {
  const main = s.classification === 'financing' ? s.financingRows : s.liabilityRows;
  const path = main?.length
    ? [main[0].openingBalance, ...main.map((r) => r.closingBalance)]
    : s.rouRows.length
      ? [s.rouRows[0].opening, ...s.rouRows.map((r) => r.closing)]
      : [];
  const terminationDate =
    s.modData?.scope === 1
      ? s.modData.date
      : s.sale?.change?.kind === 'full'
        ? s.sale.change.date
        : undefined;
  if (terminationDate) path.push(0);
  const peak = path.reduce((a, b) => Math.max(a, b), 0);
  if (!peak) return null;
  const xy = path.map((v, i) => [(i * 320) / (path.length - 1), 78 - (v * 72) / peak].join(',')).join(' ');
  return (
    <div className="pt-4 mt-4 border-t border-white/15 text-[13px] text-slate-200">
      <p className="mb-2">
        {s.classification === 'operating'
          ? 'Asset carrying amount'
          : s.classification === 'finance'
            ? 'Net investment'
            : s.classification === 'financing'
              ? 'Financing balance'
              : 'Lease liability'}{' '}
        by period
      </p>
      <svg
        viewBox="0 0 320 82"
        preserveAspectRatio="none"
        className="w-full h-24"
        role="img"
        aria-label="Closing balances over the term"
      >
        <defs>
          <linearGradient id="balanceFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#58e3cb" stopOpacity=".34" />
            <stop offset="1" stopColor="#58e3cb" stopOpacity=".025" />
          </linearGradient>
        </defs>
        {[6, 42, 78].map((y) => (
          <line
            key={y}
            x1="0"
            x2="320"
            y1={y}
            y2={y}
            stroke="#ffffff"
            strokeOpacity=".16"
            strokeDasharray="4 4"
          />
        ))}
        <polygon points={'0,78 ' + xy + ' 320,78'} fill="url(#balanceFill)" />
        <polyline points={xy} fill="none" stroke="#64e4d0" strokeWidth="2.7" strokeLinejoin="round" />
      </svg>
      <div className="flex justify-between">
        <span>{formatDisplayDate(s.commencementDate)}</span>
        <span>{formatDisplayDate(terminationDate ?? (main?.length ? main : s.rouRows).at(-1)?.date)}</span>
      </div>
    </div>
  );
}
export default function KPICards({
  s,
  mode,
  currency,
  confirmed,
}: {
  s?: Schedule;
  mode: Mode;
  currency: string;
  confirmed: boolean;
}) {
  const guidance = {
    lessee: [
      'Initial lease liability',
      'Discount payments still due at commencement.',
      'Right-of-use asset',
      'Add rent paid at the start, direct costs and restoration obligations. Deduct incentives received.',
    ],
    lessor: [
      'Finance lease',
      'Discount future receipts and the residual value to find the net investment.',
      'Operating lease',
      'Spread net rent over the term and continue depreciating the asset.',
    ],
    saleandleaseback: [
      'Transfer of control',
      'Assess the sale under IFRS 15 before entering the terms.',
      'Rights retained',
      'For a sale, recognise only the gain or loss on the rights transferred.',
    ],
  }[mode];
  return (
    <section aria-label="Lease overview" className="summary">
      <div className="flex items-center gap-2 text-base font-semibold">
        {confirmed ? (
          <CircleCheck size={20} className="text-[#6fe8d2]" />
        ) : (
          <ChartNoAxesCombined size={21} className="text-[#6fe8d2]" />
        )}
        {confirmed ? 'Schedule summary' : s ? 'Live preview' : 'Measurement guide'}
        <span className="ml-auto rounded-md px-2 py-1 bg-white/10 text-xs tracking-wider">
          {currency.slice(0, 3)}
        </span>
      </div>
      {s ? (
        <>
          {Object.entries(s.kpis).map(([key, val], i) => (
            <div key={key} className={i === 0 ? 'main-metric' : 'metric'}>
              <span>{labels[key] ?? key}</span>
              <strong>{formatNumber(val)}</strong>
            </div>
          ))}
          <Curve s={s} />
        </>
      ) : (
        <div className="mt-6">
          {[0, 2].map((i) => (
            <div key={i} className="pt-4 mt-4 border-t border-white/15">
              <h3 className="text-[#70e9d4] font-semibold text-base">{guidance[i]}</h3>
              <p className="text-[15px] text-slate-200 mt-1.5 leading-relaxed">{guidance[i + 1]}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
