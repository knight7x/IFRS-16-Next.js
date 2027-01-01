'use client';

import { useEffect, useState } from 'react';
import { FileSpreadsheet, RotateCcw } from 'lucide-react';
import { readVersions } from '@/app/portfolioActions';
import { changedInputs, pageSize, type Lease } from '@/lib/portfolio';
import { currencyCode, reference } from '@/lib/history';
import { formatNumber } from '@/lib/formatters';
import { run } from '@/lib/workspace';
import { labels } from '@/lib/tables';
import { PortfolioDialog } from './PortfolioSave';

type Props = {
  owner: string;
  lease: Lease;
  close: () => void;
  excel: (source: Lease) => void;
  restore: (version: number) => Promise<boolean>;
};
function date(at: Date) {
  return new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
function amounts(lease: Lease): Record<string, number> | undefined {
  try {
    return run(lease.mode, lease.draft).kpis;
  } catch {
    return undefined;
  }
}
function Comparison({ then, now }: { then: Lease; now: Lease }) {
  const prior = amounts(then),
    current = amounts(now);
  const changed = changedInputs(then.draft, now.draft);
  const headers = (
    <tr>
      <th scope="col">Item</th>
      <th scope="col">Version {then.version}</th>
      <th scope="col">Current · {now.version}</th>
    </tr>
  );
  const number = (n: number) => (n === undefined ? '—' : formatNumber(n));
  return (
    <>
      {prior && current ? (
        <table className="portfolio-compare numbers">
          <caption>Recalculated amounts · {currencyCode(now.draft)}</caption>
          <thead>{headers}</thead>
          <tbody>
            {Array.from(new Set([...Object.keys(prior), ...Object.keys(current)])).map((k) => (
              <tr key={k}>
                <th scope="row">{labels[k] || k}</th>
                <td>{number(prior[k])}</td>
                <td>{number(current[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="notice">One version needs input review before the amounts can be compared.</p>
      )}
      {changed.length ? (
        <table className="portfolio-compare">
          <caption>Changed inputs · {changed.length}</caption>
          <thead>{headers}</thead>
          <tbody>
            {changed.map((row) => (
              <tr key={row.key}>
                <th scope="row">{row.label}</th>
                <td>{row.before || '—'}</td>
                <td>{row.after || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="hint">These versions have the same lease inputs.</p>
      )}
      <p className="hint">
        Both versions use today’s calculator. Keep exported workpapers for a record of the original amounts.
      </p>
    </>
  );
}
function Note({ lease }: { lease: Lease }) {
  return (
    <p className="portfolio-context">
      <strong>Version {lease.version}</strong> · {date(lease.createdAt)}
      {lease.restoredFrom && <span>Restored from version {lease.restoredFrom}</span>}
      {lease.note && <span>{lease.note}</span>}
    </p>
  );
}
export default function LeaseVersions({ owner, lease, close, excel, restore }: Props) {
  const [history, setHistory] = useState<Lease[]>([]);
  const [before, setBefore] = useState<number>();
  const [selected, choose] = useState(lease.version - 1);
  const [loaded, setLoaded] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    let active = true;
    readVersions(owner, +lease.id, before)
      .then((rows) => {
        if (!active) return;
        if (
          !rows?.length ||
          rows[0].version !== (before ?? lease.version + 1) - 1 ||
          rows[0].archived !== lease.archived
        ) {
          setError('This lease changed. Close this window and refresh the portfolio.');
          return;
        }
        const older = rows.slice(0, pageSize).filter((r) => r.version !== lease.version);
        setHistory((prev) => (before ? [...prev, ...older] : older));
        setMore(rows.length > pageSize);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError('Could not load versions. Close this window and try again.');
      });
    return () => {
      active = false;
    };
  }, [owner, lease, before]);
  const old = history.find((row) => row.version === selected);
  async function undo() {
    if (busy) return;
    setBusy(true);
    if (!(await restore(selected))) {
      setBusy(false);
      setError('Could not confirm the restore. Close this window and refresh before trying again.');
    }
  }
  return (
    <PortfolioDialog title="Version history" close={close} busy={busy}>
      <div className="portfolio-form">
        <p>
          <strong>{reference(lease)}</strong> · {lease.draft.entityName}
        </p>
        <Note lease={lease} />
        {error ? (
          <p role="alert" className="notice">
            {error}
          </p>
        ) : (
          <>
            {!loaded && <p role="status">Loading versions…</p>}
            {loaded && !old && (
              <p className="hint">
                This is the first version. Open the lease, recalculate after an edit and choose Save version
                to compare changes here.
              </p>
            )}
            {old && (
              <>
                <label className="field">
                  Compare with
                  <select
                    value={selected}
                    disabled={busy || !loaded}
                    onChange={(e) => {
                      choose(+e.target.value);
                      setConfirm(false);
                    }}
                  >
                    {history.map((r) => (
                      <option key={r.version} value={r.version}>
                        Version {r.version} · {date(r.createdAt)}
                      </option>
                    ))}
                  </select>
                </label>
                {more && (
                  <button
                    type="button"
                    disabled={!loaded || busy}
                    className="guide-link"
                    onClick={() => {
                      setLoaded(false);
                      setBefore(history.at(-1)!.version);
                    }}
                  >
                    Load earlier versions
                  </button>
                )}
                <Note lease={old} />
                <Comparison then={old} now={lease} />
                {confirm ? (
                  <div className="portfolio-confirm">
                    <p>
                      Use version {selected} as version {lease.version + 1}? All existing versions will remain
                      available.
                    </p>
                    <div className="note-actions">
                      <button
                        className="secondary"
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirm(false)}
                      >
                        Cancel
                      </button>
                      <button className="primary" type="button" disabled={busy} onClick={() => void undo()}>
                        {busy ? 'Restoring…' : 'Confirm restore'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="note-actions">
                    <button type="button" className="secondary" onClick={() => excel(old)}>
                      <FileSpreadsheet size={16} aria-hidden /> Excel · v{selected}
                    </button>
                    {!lease.archived && changedInputs(old.draft, lease.draft).length > 0 && (
                      <button type="button" className="primary" onClick={() => setConfirm(true)}>
                        <RotateCcw size={16} aria-hidden /> Restore version {selected}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </PortfolioDialog>
  );
}
