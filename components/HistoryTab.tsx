'use client';
import { useEffect, useState } from 'react';
import { getCalculations } from '@/app/actions';
import { isMode, modes, restore, type Draft } from '@/lib/workspace';
import type { Mode } from '@/lib/types';
import { Locked, useUser } from './Account';

type Saved = Awaited<ReturnType<typeof getCalculations>>[number];
export type Action = 'open' | 'excel' | 'disclosures';
export default function HistoryTab({
  onLoad,
}: {
  onLoad: (mode: Mode, draft: Draft, action: Action) => void;
}) {
  const { isSignedIn, isLoaded, user } = useUser();
  const [items, setItems] = useState<Saved[]>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    getCalculations()
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [isSignedIn, user?.id, retry]);
  if (isLoaded && !isSignedIn)
    return (
      <Locked
        title="Calculation history"
        description="Sign in to review your last ten saved calculations. Guest drafts stay in this browser tab."
      />
    );
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-xl font-bold">Calculation history</h2>
      <p className="muted mt-2 mb-5">
        Your last ten calculations. Opening a saved lease recalculates it from the original terms.
      </p>
      {error ? (
        <div role="alert">
          History could not be loaded.{' '}
          <button
            className="secondary"
            onClick={() => {
              setError(false);
              setRetry((r) => r + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : !items ? (
        <p role="status">Loading history…</p>
      ) : !items.length ? (
        <p>No saved calculations yet.</p>
      ) : (
        items.map((item) => {
          const mode = item.calcType;
          if (!isMode(mode)) return null;
          const draft = restore(item.inputs);
          draft.entityName = item.entityName ?? '';
          draft.currency = item.currency || draft.currency;
          return (
            <div className="history-line" key={item.id}>
              <div className="min-w-0">
                <h3 className="font-semibold break-words">
                  {draft.entityName || 'Company Limited'} · {modes[mode]}
                </h3>
                <p className="hint mt-1">
                  {new Date(item.createdAt).toLocaleString()} · {draft.currency.slice(0, 3)} ·{' '}
                  {draft.frequency}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button className="secondary" onClick={() => onLoad(mode, draft, 'excel')}>
                  Excel
                </button>
                <button className="secondary" onClick={() => onLoad(mode, draft, 'disclosures')}>
                  Disclosures
                </button>
                <button className="primary" onClick={() => onLoad(mode, draft, 'open')}>
                  Open
                </button>
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
