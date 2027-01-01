'use client';
import { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  FileSpreadsheet,
  FolderOpen,
  History,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { listPortfolios, readPortfolio, changeLease, changePortfolio } from '@/app/portfolioActions';
import { linkFor, type Lease, type Portfolio, type LeaseChange } from '@/lib/portfolio';
import { reference } from '@/lib/history';
import type { Mode } from '@/lib/types';
import HistoryBrowser from './HistoryBrowser';
import type { LoadSaved } from './HistoryTab';
import { PortfolioDialog } from './PortfolioSave';
import LeaseVersions from './LeaseVersions';

type Props = {
  owner: string;
  folder: number;
  setFolder: (id: number) => void;
  onLoad: LoadSaved;
  onRecent: () => void;
  onCalculator: (mode: Mode) => void;
};
type Data = { folders: Portfolio[]; current?: Portfolio; rows: Lease[] };
type Task =
  | { kind: 'rename' | 'remove' }
  | { kind: 'versions'; lease: Lease }
  | { kind: 'archive' | 'delete' | 'unarchive'; lease: Lease };
export default function PortfolioPanel({ owner, folder, setFolder, onLoad, onRecent, onCalculator }: Props) {
  const [restored, setRestored] = useState<number>();
  const [refresh, reload] = useState(0);
  const [data, setData] = useState<Data>();
  const [failed, setFailed] = useState(false);
  const [archived, showArchived] = useState(false);
  const [task, setTask] = useState<Task>();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      const folders = await listPortfolios(owner);
      if (!folders) throw Error();
      const current = folders.find((f) => f.id === folder) ?? folders[0];
      const rows = current ? await readPortfolio(owner, current.id) : [];
      if (!rows) throw Error();
      if (active) {
        setData({ folders, current, rows });
      }
    }
    void load().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [owner, folder, refresh]);
  const current = data?.current;
  const rows = data?.rows ?? [];
  const live = rows.filter((r) => !r.archived);
  const past = rows.filter((r) => r.archived);
  const viewingPast = archived && past.length > 0;
  const restoredLease = live.find((r) => +r.id === restored);
  function reset(id = folder, notice = '', keepArchive = false) {
    setMessage(notice);
    setRestored(undefined);
    setFailed(false);
    setError('');
    setData(undefined);
    setTask(undefined);
    setFolder(id);
    showArchived(keepArchive);
    reload((n) => n + 1);
  }
  function open(task: Task) {
    setError('');
    setMessage('');
    setTask(task);
    setName(current?.name ?? '');
  }
  async function apply(change: LeaseChange) {
    try {
      const ok = await changeLease(owner, change);
      if (ok)
        reset(
          current!.id,
          {
            archive: 'Lease archived. Its versions are still available under Archived.',
            unarchive: 'Lease returned to the active portfolio.',
            delete: 'Lease and its versions deleted.',
            restore: 'Restored as version ' + (change.version + 1) + '. Earlier versions are unchanged.',
          }[change.kind],
          change.kind === 'delete' && past.length > 1,
        );
      if (ok && change.kind === 'restore') setRestored(change.leaseId);
      return ok;
    } catch {
      return false;
    }
  }
  async function submit() {
    if (!current || !task || task.kind === 'versions' || busy) return;
    setBusy(true);
    setError('');
    try {
      if ('lease' in task) {
        const ok = await apply({ kind: task.kind, leaseId: +task.lease.id, version: task.lease.version });
        if (!ok) setError('Could not confirm this change. Close the window and refresh the portfolio.');
      } else {
        const ok = await changePortfolio(owner, {
          id: current.id,
          previous: current.name,
          name: task.kind === 'remove' ? null : name,
        });
        if (ok)
          reset(
            task.kind === 'remove' ? 0 : current.id,
            task.kind === 'remove' ? 'Empty portfolio deleted.' : 'Portfolio renamed.',
          );
        else setError('Check that the name is unique and refresh the portfolio before retrying.');
      }
    } catch {
      setError('Could not confirm this change. Close the window and refresh the portfolio.');
    } finally {
      setBusy(false);
    }
  }
  const heading = {
    rename: 'Rename portfolio',
    remove: 'Delete empty portfolio',
    archive: 'Archive lease',
    unarchive: 'Return to active leases',
    delete: 'Delete lease and versions',
    versions: 'Version history',
  };
  const close = () => setTask(undefined);
  return (
    <section className="panel note-pad history-panel portfolio-panel">
      <div className="note-heading">
        <div>
          <p className="note-label">
            <FolderOpen size={16} aria-hidden />
            Private workspace
          </p>
          <h2>Lease portfolios</h2>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={busy || (!data && !failed)}
          onClick={() => reset(current?.id, '', viewingPast)}
        >
          <RefreshCw size={15} aria-hidden /> Refresh
        </button>
      </div>
      {message && (
        <p role="status" className="portfolio-success">
          {message}{' '}
          {restoredLease && current && (
            <button
              type="button"
              className="guide-link"
              onClick={() => onLoad([restoredLease], 'open', linkFor(current, restoredLease))}
            >
              Open restored lease
            </button>
          )}
        </p>
      )}
      {failed ? (
        <p className="notice" role="alert">
          Could not load your portfolios. Refresh to try again.
        </p>
      ) : !data ? (
        <p role="status" className="muted mt-4">
          Loading portfolios…
        </p>
      ) : !current ? (
        <div className="note-box">
          <h3>Keep a lease beyond the last ten calculations</h3>
          <p className="hint my-3">
            Choose Save to portfolio on a calculated schedule or a recent entry. Give your portfolio a name
            and each lease a unique reference. Your first save creates the portfolio.
          </p>
          <div className="note-actions">
            <button className="primary" type="button" onClick={onRecent}>
              Choose from Recent
            </button>
            <button className="secondary" type="button" onClick={() => onCalculator('lessee')}>
              Open calculator
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="portfolio-bar">
            <label className="field">
              Portfolio
              <select value={current.id} onChange={(e) => reset(+e.target.value)}>
                {data.folders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.currency} · {p.active} active
                  </option>
                ))}
              </select>
            </label>
            <div className="portfolio-info">
              <strong>{current.entityName}</strong>
              <span>
                {current.currency} · {live.length} active · {past.length} archived
              </span>
            </div>
            <div className="note-actions">
              <button className="secondary" type="button" onClick={() => open({ kind: 'rename' })}>
                <Pencil size={15} aria-hidden />
                Rename
              </button>
              {!rows.length && (
                <button className="secondary" type="button" onClick={() => open({ kind: 'remove' })}>
                  Delete empty portfolio
                </button>
              )}
              {!!past.length && (
                <button
                  className="secondary"
                  type="button"
                  aria-pressed={viewingPast}
                  onClick={() => showArchived(!viewingPast)}
                >
                  <Archive size={15} aria-hidden />
                  {viewingPast ? 'Active leases' : 'Archived (' + past.length + ')'}
                </button>
              )}
            </div>
          </div>
          {viewingPast ? (
            <div>
              <h3 className="font-semibold mt-4">Archived leases</h3>
              <p className="hint">These leases are excluded from portfolio disclosures.</p>
              {past.map((r) => (
                <article key={r.id} className="note-record">
                  <div className="note-heading">
                    <strong>{reference(r)}</strong>
                    <div className="note-actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => open({ kind: 'versions', lease: r })}
                      >
                        Versions ({r.version})
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => open({ kind: 'unarchive', lease: r })}
                      >
                        <ArchiveRestore size={16} aria-hidden />
                        Unarchive
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => open({ kind: 'delete', lease: r })}
                      >
                        <Trash2 size={16} aria-hidden />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <>
              <p className="hint mt-3">
                Open a lease to edit it, then choose Save version on the schedule. Disclosures use the latest
                version of each selected lease.{' '}
                <button type="button" className="guide-link" onClick={onRecent}>
                  Add from Recent
                </button>
              </p>
              {live.length ? (
                <HistoryBrowser
                  portfolio
                  saved={live}
                  onPrepare={(chosen) => onLoad(chosen, 'disclosures')}
                  actions={(s, title, leave) => {
                    const lease = s as Lease;
                    return (
                      <div className="note-actions">
                        <button
                          className="secondary"
                          type="button"
                          title={'Archive ' + title}
                          aria-label={'Archive ' + title}
                          onClick={() => {
                            leave();
                            open({ kind: 'archive', lease });
                          }}
                        >
                          <Archive size={16} aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            leave();
                            open({ kind: 'versions', lease });
                          }}
                        >
                          <History size={16} aria-hidden /> Versions ({lease.version})
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            leave();
                            onLoad([s], 'excel');
                          }}
                        >
                          <FileSpreadsheet size={16} aria-hidden />
                          Excel
                        </button>
                        <button
                          type="button"
                          className="primary"
                          onClick={() => onLoad([s], 'open', linkFor(current, lease))}
                        >
                          Open <ArrowUpRight size={15} aria-hidden />
                        </button>
                      </div>
                    );
                  }}
                />
              ) : (
                <p className="note-box">No active leases in this portfolio.</p>
              )}
            </>
          )}
          {task?.kind === 'versions' ? (
            <LeaseVersions
              owner={owner}
              lease={task.lease}
              close={close}
              excel={(old) => {
                close();
                onLoad([old], 'excel');
              }}
              restore={(from) =>
                apply({ kind: 'restore', leaseId: +task.lease.id, version: task.lease.version, from })
              }
            />
          ) : (
            task && (
              <PortfolioDialog title={heading[task.kind]} close={close} busy={busy}>
                <form
                  className="portfolio-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit();
                  }}
                >
                  <p>
                    <strong>{current.name}</strong>
                    {'lease' in task && ' · ' + reference(task.lease)}
                  </p>
                  {task.kind === 'rename' && (
                    <label className="field">
                      Portfolio name
                      <input
                        required
                        value={name}
                        maxLength={100}
                        onChange={(e) => setName(e.target.value)}
                        disabled={busy}
                      />
                    </label>
                  )}
                  {task.kind === 'remove' && <p>Delete this empty portfolio permanently?</p>}
                  {task.kind === 'archive' && (
                    <p>
                      Move this lease to Archived? All versions are kept. You can return it to active leases
                      later.
                    </p>
                  )}
                  {task.kind === 'unarchive' && (
                    <p>Return this lease and its version history to active leases?</p>
                  )}
                  {task.kind === 'delete' && (
                    <p>
                      Delete this lease and all {task.lease.version} saved versions permanently? This cannot
                      be undone. Recent entries, open drafts and exported files are separate copies.
                    </p>
                  )}
                  {error && (
                    <p role="alert" className="notice">
                      {error}
                    </p>
                  )}
                  <div className="note-actions">
                    <button className="secondary" type="button" disabled={busy} onClick={close}>
                      Cancel
                    </button>
                    <button
                      className={
                        task.kind === 'delete' || task.kind === 'remove'
                          ? 'secondary portfolio-danger'
                          : 'primary'
                      }
                      disabled={busy || (task.kind === 'rename' && !name.trim())}
                    >
                      {busy
                        ? 'Updating…'
                        : {
                            delete: 'Delete permanently',
                            remove: 'Delete permanently',
                            archive: 'Confirm archive',
                            unarchive: 'Confirm unarchive',
                            rename: 'Save name',
                          }[task.kind]}
                    </button>
                  </div>
                </form>
              </PortfolioDialog>
            )
          )}
        </>
      )}
    </section>
  );
}
