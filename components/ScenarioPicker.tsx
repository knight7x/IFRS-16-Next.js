'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X, ArrowLeft, Files } from 'lucide-react';
import { hasTerms, matchesScenario, scenarios, type Scenario } from '@/lib/scenarios';
import { modes, type Draft } from '@/lib/workspace';
import type { Mode } from '@/lib/types';

type Props = {
  mode: Mode;
  drafts: Record<Mode, Draft>;
  initial?: Scenario;
  onPick: (s: Scenario) => void;
  onClose: () => void;
};
export default function ScenarioPicker({ mode, drafts, initial, onPick, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<Mode | ''>(mode);
  const [candidate, choose] = useState<Scenario | undefined>(initial);
  const replacing = !!candidate && hasTerms(drafts[candidate.mode]);
  const matches = scenarios.filter((s) => matchesScenario(s, query));
  const list = matches.filter((s) => !active || active === s.mode);
  useEffect(() => {
    const node = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    search.current?.focus();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  function pick(s: Scenario) {
    if (hasTerms(drafts[s.mode])) choose(s);
    else onPick(s);
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="examples-title"
      className="case-picker"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="case-dialog">
        <div className="case-head">
          <div className="flex items-center gap-3">
            <Files size={21} />
            <h2 id="examples-title">
              {candidate
                ? replacing
                  ? 'Replace current inputs?'
                  : 'Open worked example?'
                : 'Worked examples'}
            </h2>
          </div>
          <button className="icon-action" type="button" onClick={onClose} aria-label="Close examples">
            <X size={19} />
          </button>
        </div>
        {candidate ? (
          <div className="confirm-case">
            <p>
              Load <strong>{candidate.label}</strong> into the {modes[candidate.mode].toLowerCase()}{' '}
              calculator?
            </p>
            <p className="muted">
              {replacing
                ? 'This replaces the contract terms and reporting dates. Your entity, lease reference, currency and other calculators will stay the same.'
                : 'The example uses sample dates and amounts in your selected currency. Opening it does not add a record to History.'}
            </p>
            <div className="note-actions">
              <button
                type="button"
                className="secondary"
                autoFocus
                onClick={() => (initial ? onClose() : choose(undefined))}
              >
                <ArrowLeft size={16} />
                {replacing ? 'Keep my inputs' : 'Cancel'}
              </button>
              <button type="button" className="primary" onClick={() => onPick(candidate)}>
                Use this example
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="case-filters">
              <div className="field">
                <label className="search-line">
                  <Search size={17} />
                  <input
                    ref={search}
                    type="search"
                    aria-label="Search all examples"
                    placeholder="Search by topic or number"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(e.target.value ? '' : mode);
                    }}
                  />
                </label>
              </div>
              <div className="case-types" role="group" aria-label="Filter examples">
                {(['', ...Object.keys(modes)] as (Mode | '')[]).map((m) => (
                  <button key={m} type="button" aria-pressed={active === m} onClick={() => setActive(m)}>
                    {m ? modes[m] : 'All'} <span>{matches.filter((s) => !m || s.mode === m).length}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="case-list" key={active + query}>
              {list.map((s) => (
                <button key={s.mode + s.key} type="button" onClick={() => pick(s)}>
                  <span>
                    {!active && <small>{modes[s.mode]}</small>}
                    {s.label}
                  </span>
                  <ArrowUpRight size={17} />
                </button>
              ))}
              {!list.length && (
                <p className="muted p-5">
                  No matching examples.{' '}
                  <button
                    type="button"
                    className="guide-link"
                    onClick={() => {
                      setActive('');
                      setQuery('');
                      search.current?.focus();
                    }}
                  >
                    Show all
                  </button>
                </p>
              )}
            </div>
            <div className="case-foot hint">
              <span role="status">
                {list.length} {list.length === 1 ? 'example' : 'examples'}
              </span>
              <Link className="guide-link" href="/examples" prefetch={false} onClick={onClose}>
                Read the worked examples <ArrowUpRight size={15} aria-hidden />
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
