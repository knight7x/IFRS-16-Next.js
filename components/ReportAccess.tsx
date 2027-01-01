'use client';
import { useMemo, useState, useRef } from 'react';
import { ArrowRight, FileText, History, X } from 'lucide-react';
import { SignInButton } from './Account';
import { modes } from '@/lib/workspace';
import { prepareDisclosure } from '@/lib/disclosures';
import { sampleLeases } from '@/lib/reviewExamples';
import type { Mode } from '@/lib/types';
import type { Saved } from '@/lib/history';
import HistoryBrowser from './HistoryBrowser';
import DisclosureNote from './DisclosureNote';

export default function ReportAccess({
  history = false,
  onCalculator,
}: {
  history?: boolean;
  onCalculator: (mode: Mode) => void;
}) {
  const [choice, select] = useState<Mode | 'combined'>('lessee');
  const [selection, setSelection] = useState<Saved[]>([]);
  const [yearCompare, compare] = useState(true);
  const preview = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const note = useMemo(() => {
    const rows = history
      ? selection
      : choice === 'combined'
        ? sampleLeases
        : [sampleLeases.find((s) => s.mode === choice)!];
    if (rows.length) return prepareDisclosure(rows, { date: '2027-12-31', compare: yearCompare });
  }, [choice, yearCompare, selection, history]);

  function previewSelection(sources: Saved[]) {
    setSelection(sources);
    requestAnimationFrame(() => {
      const target = sources.length ? preview.current : list.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
    });
  }
  const Icon = history ? History : FileText;
  return (
    <div className="sample-review">
      <section ref={list} tabIndex={-1} className="panel note-pad sample-header">
        <div className="note-heading">
          <div>
            <p className="note-label">
              <Icon size={15} aria-hidden />
              Example workspace
            </p>
            <h2>{history ? 'Calculation history' : 'Lease disclosures'}</h2>
          </div>
          <div className="note-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => onCalculator(choice === 'combined' ? 'lessee' : choice)}
            >
              Open calculator
            </button>
            <SignInButton>
              <button className="primary" type="button">
                Sign in <ArrowRight size={16} aria-hidden />
              </button>
            </SignInButton>
          </div>
        </div>
        <p className="muted mt-2">
          {history
            ? 'Try searching and combining four fictional leases. Sign in to keep lease portfolios, compare versions and manage your ten most recent calculations.'
            : 'Explore a fictional portfolio. Sign in to prepare notes from your own leases and export them to Excel or PDF.'}
        </p>
        {history ? (
          <HistoryBrowser saved={sampleLeases} onPrepare={previewSelection} />
        ) : (
          <div className="sample-controls">
            <div className="note-options" role="group" aria-label="Worked example">
              {([...Object.keys(modes), 'combined'] as (Mode | 'combined')[]).map((mode) => (
                <button type="button" key={mode} aria-pressed={mode === choice} onClick={() => select(mode)}>
                  {mode === 'combined' ? 'Combined' : modes[mode]}
                </button>
              ))}
            </div>
            <label className="change-toggle">
              <input type="checkbox" checked={yearCompare} onChange={(e) => compare(e.target.checked)} />
              Compare with prior year
            </label>
          </div>
        )}
      </section>
      {note && (
        <div ref={preview} tabIndex={-1} className="sample-report">
          {history && (
            <button type="button" className="secondary mt-5" onClick={() => previewSelection([])}>
              <X size={16} aria-hidden />
              Close preview
            </button>
          )}
          <DisclosureNote key={history ? selection.map((s) => s.id).join('/') : choice} note={note} />
        </div>
      )}
    </div>
  );
}
