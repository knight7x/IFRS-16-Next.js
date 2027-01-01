'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FolderPlus, Save, X } from 'lucide-react';
import { listPortfolios, saveLease } from '@/app/portfolioActions';
import { matchesLease, normalized, type LeaseLink, type Portfolio } from '@/lib/portfolio';
import { currencyCode, type Source } from '@/lib/history';
import { modes } from '@/lib/workspace';

export function PortfolioDialog({
  title,
  busy,
  close,
  children,
}: {
  title: string;
  busy: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="case-picker portfolio-dialog"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (!busy && e.target === ref.current) close();
      }}
    >
      <div>
        <div className="case-head">
          <h2 id={id}>{title}</h2>
          <button
            type="button"
            className="icon-action"
            aria-label="Close dialog"
            disabled={busy}
            onClick={close}
          >
            <X size={19} aria-hidden />
          </button>
        </div>
        <div className="portfolio-body">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}

type Props = {
  owner: string;
  source: Source;
  link?: LeaseLink;
  onSaved: (link: LeaseLink) => void;
  recent?: boolean;
  disabled?: boolean;
};
export default function PortfolioSave(props: Props) {
  const [open, setOpen] = useState(false);
  const { link, source, recent, disabled } = props;
  const append = link && matchesLease(source.draft, link);
  return (
    <>
      <button
        type="button"
        className={recent ? 'secondary' : 'glass portfolio-save'}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {append ? <Save size={17} aria-hidden /> : <FolderPlus size={17} aria-hidden />}
        {append ? 'Save version' : 'Save to portfolio'}
      </button>
      {open && <SaveDialog {...props} link={append ? link : undefined} close={() => setOpen(false)} />}
    </>
  );
}

function SaveDialog({ owner, source, link, onSaved, close, recent }: Props & { close: () => void }) {
  const { draft, mode } = source;
  const code = currencyCode(draft);
  const [portfolios, setPortfolios] = useState<Portfolio[]>();
  const [dest, setDest] = useState(link ? 'version' : 'new');
  const [entity, setEntity] = useState(
    normalized(draft.entityName || '') === 'company limited' ? '' : draft.entityName || '',
  );
  const [name, setName] = useState('');
  const [reference, setReference] = useState(draft.leaseReference || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  const [retry, refresh] = useState(0);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    let current = true;
    listPortfolios(owner)
      .then((items) => {
        if (!current) return;
        if (!items) {
          setFailed(true);
          return;
        }
        setPortfolios(items);
        const options = items.filter(
          (p) => p.currency === code && normalized(p.entityName) === normalized(draft.entityName || ''),
        );
        if (!link && options.length === 1) setDest(String(options[0].id));
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
      active.current = false;
    };
  }, [owner, code, draft.entityName, link, retry]);
  const existing = portfolios?.find((p) => String(p.id) === dest);
  const append = dest === 'version' && link;
  const company = append ? link.entityName : (existing?.entityName ?? entity);
  const ref = append ? link.reference : reference;
  const mismatch = !!existing && !!entity.trim() && normalized(entity) !== normalized(existing.entityName);
  async function submit() {
    if (busy) return;
    if (mismatch) {
      setError('This lease is for another entity. Choose a matching portfolio or create a new one.');
      return;
    }
    if (!company.trim() || normalized(company) === 'company limited' || !ref.trim()) {
      setError('Enter a specific entity name and a unique lease reference.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await saveLease(owner, {
        mode,
        draft: { ...draft, entityName: company, leaseReference: ref },
        note,
        destination: append
          ? { kind: 'append', leaseId: link.leaseId, version: link.version }
          : existing
            ? { kind: 'add', portfolioId: existing.id }
            : { kind: 'create', name },
      });
      if (!active.current) return;
      if (!result.link) {
        setError(result.error);
        return;
      }
      onSaved(result.link);
      close();
    } catch {
      setError('Could not confirm this save. Check History → Portfolios before trying again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <PortfolioDialog title={append ? 'Save a new version' : 'Save to portfolio'} busy={busy} close={close}>
      {failed ? (
        <div role="alert" className="notice">
          Portfolios could not be loaded.{' '}
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setFailed(false);
              refresh((n) => n + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : !portfolios ? (
        <p role="status">Loading portfolios…</p>
      ) : (
        <form
          className="portfolio-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p className="hint">
            {modes[mode]} · {code} {append && ' · Version ' + link.version + ' → ' + (link.version + 1)}
          </p>
          <label className="field">
            Destination
            <select
              value={dest}
              disabled={busy}
              onChange={(e) => {
                setDest(e.target.value);
                setError('');
              }}
            >
              {link && (
                <option value="version">
                  New version · {portfolios.find((p) => p.id === link.portfolioId)?.name || link.name}
                </option>
              )}
              <option value="new">Create a portfolio</option>
              {portfolios.map((p) => (
                <option value={p.id} key={p.id} disabled={p.currency !== code}>
                  {p.name} · {p.entityName} · {p.currency}
                </option>
              ))}
            </select>
          </label>
          {dest === 'new' && (
            <label className="field">
              Portfolio name
              <input
                required
                maxLength={100}
                placeholder="Property leases"
                value={name}
                disabled={busy}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          {append ? (
            <p className="portfolio-context">
              <strong>{ref}</strong> · {company}
            </p>
          ) : (
            <>
              <label className="field">
                Entity name
                <input
                  required
                  maxLength={255}
                  placeholder="Reporting entity"
                  value={existing?.entityName ?? entity}
                  readOnly={!!existing}
                  disabled={busy}
                  onChange={(e) => setEntity(e.target.value)}
                />
              </label>
              {mismatch && (
                <p className="notice" role="alert">
                  The lease belongs to {entity}. Choose a matching portfolio or create a new one.
                </p>
              )}
              <label className="field">
                Lease reference
                <input
                  required
                  maxLength={255}
                  placeholder="Office 01"
                  value={reference}
                  disabled={busy}
                  onChange={(e) => setReference(e.target.value)}
                />
              </label>
            </>
          )}
          <label className="field">
            Version note (optional)
            <input
              maxLength={500}
              value={note}
              placeholder={append ? 'What changed?' : 'Initial agreement'}
              disabled={busy}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <p className="hint">
            {append
              ? 'This keeps all earlier versions.'
              : recent
                ? 'This saves a separate copy and keeps the recent calculation unchanged.'
                : 'Find this lease in History → Portfolios. It stays there until you delete it.'}
          </p>
          {error && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
          <div className="note-actions">
            <button type="button" className="secondary" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary"
              disabled={busy || mismatch || (!append && !existing && !name.trim())}
            >
              {busy
                ? 'Saving…'
                : append
                  ? 'Save version ' + (link.version + 1)
                  : existing
                    ? 'Save lease'
                    : 'Create and save'}
            </button>
          </div>
        </form>
      )}
    </PortfolioDialog>
  );
}
