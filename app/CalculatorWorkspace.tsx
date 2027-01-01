'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Landmark,
  ArrowLeftRight,
  Download,
  LockKeyhole,
  Pencil,
  History,
  BookOpen,
  RotateCcw,
  Files,
  LibraryBig,
  ArrowRight,
  ListChecks,
  ArrowDown,
  ShieldCheck,
  ArrowUp,
} from 'lucide-react';
import Link from 'next/link';
import LesseeCalculator from '@/components/LesseeCalculator';
import LessorCalculator from '@/components/LessorCalculator';
import SaleAndLeaseback from '@/components/SaleAndLeaseback';
import HistoryTab, { type Action } from '@/components/HistoryTab';
import PortfolioSave from '@/components/PortfolioSave';
import { matchesLease, validId, type LeaseLink } from '@/lib/portfolio';
import Disclosures from '@/components/Disclosures';
import CurrencySelector from '@/components/CurrencySelector';
import KPICards from '@/components/KPICards';
import ResultDashboard from '@/components/ResultDashboard';
import { useUser, SignInButton } from '@/components/Account';
import { FormContext } from '@/components/Fields';
import { blank, restore, run, isMode, modes, type Draft } from '@/lib/workspace';
import type { Mode, Schedule } from '@/lib/types';
import { hasTerms, linkedScenario, starter, scenarioDraft, type Scenario } from '@/lib/scenarios';
import { labels } from '@/lib/tables';
import type { TableTarget } from '@/components/AmortizationTable';
import { previewCalendar, previewFields, previewMetrics } from '@/lib/preview';
import { formatNumber } from '@/lib/formatters';
import { inputForError } from '@/lib/validation';
import ExcelDialog, { type ExportSource } from '@/components/ExcelDialog';
import ScenarioPicker from '@/components/ScenarioPicker';
import { eventPatch } from '@/lib/lesseeInputs';
import { wouldReplace, type Source } from '@/lib/history';
import { saveCalculation } from './actions';

const tabs = { ...modes, disclosures: 'Disclosures', history: 'History' };
const icons = {
  lessee: Building2,
  lessor: Landmark,
  saleandleaseback: ArrowLeftRight,
  disclosures: Files,
  history: History,
};
type Tab = keyof typeof tabs;
type State = {
  current: Mode;
  drafts: Record<Mode, Draft>;
  confirmed: Partial<Record<Mode, boolean>>;
  links?: Partial<Record<Mode, LeaseLink>>;
};
const fresh = (): State => ({
  current: 'lessee',
  drafts: { lessee: blank(), lessor: blank(), saleandleaseback: blank() },
  confirmed: {},
});
function read(id: string) {
  const initial = fresh();
  try {
    const raw = sessionStorage.getItem(id);
    if (!raw) return initial;
    const saved = JSON.parse(raw);
    if (isMode(saved.current)) initial.current = saved.current;
    initial.links = {};
    for (const mode of Object.keys(modes) as Mode[]) {
      initial.drafts[mode] = restore(saved.drafts?.[mode]);
      initial.confirmed[mode] = saved.confirmed?.[mode] === true;
      const link = saved.links?.[mode];
      if (
        link &&
        validId(link.portfolioId) &&
        validId(link.leaseId) &&
        validId(link.version) &&
        [link.name, link.reference, link.entityName, link.currency].every((v) => typeof v === 'string')
      )
        initial.links[mode] = link;
    }
  } catch {}
  return initial;
}

function attempt(mode: Mode, d: Draft) {
  try {
    return { result: run(mode, d), error: '' };
  } catch (e) {
    return {
      result: undefined,
      field: inputForError(mode, e),
      error: e instanceof Error ? e.message : 'Check your lease terms.',
    };
  }
}

// Open nested settings before moving keyboard focus, including after validation.
function focusInput(id?: string) {
  const target =
    (id && document.getElementById(id)) ||
    (id === 'timing' &&
      document.querySelector<HTMLButtonElement>(
        '[aria-labelledby="timing-label"] button[aria-pressed="true"]',
      )) ||
    document.getElementById('form-problem') ||
    document.getElementById('terms-panel');
  if (!target) return;
  let details = target.closest('details');
  while (details) {
    details.open = true;
    details = details.parentElement?.closest('details') ?? null;
  }
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: target.matches('input,select,textarea') ? 'center' : 'start' });
}

// Keep the invitation in the URL until the user decides. The account may
// finish loading and restore its own draft while the dialog is open.
function clearExampleLink() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('example')) return;
  url.searchParams.delete('example');
  window.history.replaceState(window.history.state, '', url);
}

export default function CalculatorWorkspace() {
  const { user, isSignedIn } = useUser();
  const accountKey = 'ifrs16-workspace-v2-' + (user?.id ?? 'guest');
  const editedInTab = useRef(false);
  const previousAccount = useRef('');
  const [ready, setReady] = useState('');
  const [state, setState] = useState<State>(fresh);
  const [tab, setTab] = useState<Tab>('lessee');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [picker, setPicker] = useState<false | 'browse' | Scenario>(false);
  const [invalid, setInvalid] = useState<string>();
  const [clearMenu, setClearMenu] = useState(false);
  const revision = useRef(0);
  const [refresh, setRefresh] = useState(0);
  const [exportSource, setExportSource] = useState<ExportSource>();
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState<Source[]>();
  const [editing, setEditing] = useState(false);
  const [portfolio, setPortfolio] = useState<number>();
  const results = useRef<HTMLDivElement>(null);
  const navigateTable = useRef<((target: TableTarget) => void) | null>(null);
  const mode = isMode(tab) ? tab : state.current;
  const d = state.drafts[mode];
  const linked = state.links?.[mode];
  const preview = useMemo(() => attempt(mode, d), [mode, d]);
  const core = previewFields(mode, d);
  const periods = useMemo(() => previewCalendar(mode, d), [mode, d]);
  const mainMetric = preview.result ? previewMetrics(preview.result)[0] : undefined;
  const missing = core.filter(({ name }) => !d[name]?.trim());
  const showExample = !preview.result && !hasTerms(d) && !error;
  const nextField =
    preview.field && (d[preview.field]?.trim() || !missing.length) ? preview.field : missing[0]?.name;
  const s = state.confirmed[mode] ? preview.result : undefined;
  const dashboard = isMode(tab) && !editing && ready === accountKey ? s : undefined;
  const choices = useMemo(
    () =>
      (Object.keys(modes) as Mode[])
        .filter((m) => state.confirmed[m])
        .map((m) => ({ id: 'draft-' + m, mode: m, draft: state.drafts[m] })),
    [state],
  );
  const activeMode = state.current;
  const reportSources = useMemo(() => {
    if (selection) return selection;
    const current = choices.find((c) => c.mode === activeMode) ?? choices[0];
    return current ? [current] : [];
  }, [choices, activeMode, selection]);
  useEffect(() => {
    const saved = read(accountKey);
    const frame = requestAnimationFrame(() => {
      const ready = previousAccount.current;
      previousAccount.current = accountKey;
      if (ready && ready !== accountKey) {
        setExportSource(undefined);
        setPortfolio(undefined);
        if (editedInTab.current && isSignedIn && ready.endsWith('-guest')) {
          const guest = read(ready);
          const currentDraft = guest.drafts[guest.current];
          const returning = saved.drafts[guest.current];
          if (
            (currentDraft.commencementDate || currentDraft.transDate) &&
            !returning.commencementDate &&
            !returning.transDate
          ) {
            saved.drafts[guest.current] = guest.drafts[guest.current];
            saved.confirmed[guest.current] = guest.confirmed[guest.current];
            saved.current = guest.current;
          }
        }
        try {
          sessionStorage.removeItem(ready);
        } catch {}
      }
      editedInTab.current = false;
      setReady(accountKey);
      setState(saved);
      setError('');
      setStatus('');
      route();
    });
    function route() {
      setEditing(false);
      const url = new URL(window.location.href);
      const sample = linkedScenario(url.searchParams);
      setPicker(sample ?? false);
      setClearMenu(false);
      setInvalid(undefined);
      revision.current++;
      setSelection(undefined);
      const t = url.searchParams.get('tab');
      setTab(t && Object.hasOwn(tabs, t) ? (t as Tab) : saved.current);
      setError('');
      setStatus('');
    }
    window.addEventListener('popstate', route);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('popstate', route);
    };
    // Only rehydrate on identity changes. Never restore another signed-in user's drafts.
  }, [accountKey, isSignedIn]);

  useEffect(() => {
    if (ready === accountKey) {
      try {
        sessionStorage.setItem(accountKey, JSON.stringify(state));
      } catch {}
    }
  }, [state, ready, accountKey]);

  function navigate(next: Tab, sources?: Source[]) {
    setEditing(false);
    setSelection(sources);
    setPicker(false);
    setClearMenu(false);
    setInvalid(undefined);
    revision.current++;
    const url = new URL(location.href);
    url.searchParams.delete('example');
    url.searchParams.set('tab', next);
    window.history.pushState(null, '', url);
    setTab(next);
    setError('');
    setStatus('');
    if (isMode(next) && state.confirmed[next]) setState((prev) => ({ ...prev, current: next }));
  }
  function update(name: string, value: string) {
    setPicker(false);
    setClearMenu(false);
    setInvalid(undefined);
    revision.current++;
    editedInTab.current = true;
    const info = ['reportingDate', 'entityName', 'reportFrom', 'leaseReference'].includes(name);
    const patch: Draft = mode === 'lessee' ? eventPatch(d, name, value) : { [name]: value };
    if (
      name === 'assetModel' &&
      d.valueSeries &&
      !window.confirm('Clear entered valuation amounts when changing the measurement model?')
    )
      return;
    if (name === 'assetModel') Object.assign(patch, { valueSeries: '', valueOn: 'false' });
    if (mode === 'lessor' && name === 'classification') patch.lessorChange = 'none';
    if (name === 'depreciationMethod') patch.usefulLife = '';
    if (name === 'exemptionType' && value !== 'none') {
      if (
        (d.purchaseOption ||
          d.grv ||
          d.endPenalty ||
          d.assetModel !== 'cost' ||
          d.valueOn === 'true' ||
          d.lesseeIdc ||
          d.lesseeDismantling ||
          d.ownershipTransfer === 'true' ||
          d.modified === 'true') &&
        !window.confirm('Clear asset, end payment and modification terms to use the exemption?')
      )
        return;
      Object.assign(patch, {
        purchaseOption: '',
        endPenalty: '',
        hasOption: String(d.hasOption === 'true' || Number(d.purchaseOption?.replaceAll(',', '')) > 0),
        trackProvision: 'false',
        valueOn: 'false',
        assetModel: 'cost',
        residualAsset: '',
        usefulLife: '',
        valueSeries: '',
        restoreCash: '',
        provisionRate: '',
        grv: '',
        lesseeIdc: '',
        lesseeDismantling: '',
        ownershipTransfer: 'false',
        modified: 'false',
      });
    }
    setState((prev) => ({
      ...prev,
      drafts: { ...prev.drafts, [mode]: { ...prev.drafts[mode], ...patch } },
      confirmed: info ? prev.confirmed : { ...prev.confirmed, [mode]: false },
    }));
    setError('');
    setStatus('');
  }
  function replace(which: Mode, draft: Draft, confirmed: boolean, link?: LeaseLink) {
    setEditing(false);
    setPicker(false);
    setClearMenu(false);
    setInvalid(undefined);
    revision.current++;
    editedInTab.current = true;
    setState((prev) => ({
      ...prev,
      current: which,
      drafts: { ...prev.drafts, [which]: draft },
      confirmed: { ...prev.confirmed, [which]: confirmed },
      links: { ...prev.links, [which]: link },
    }));
    setRefresh((r) => r + 1);
    setError('');
    setStatus('');
  }
  async function calculate() {
    const check = attempt(mode, d);
    if (!check.result) {
      setError(check.error);
      setInvalid(check.field);
      setClearMenu(false);
      requestAnimationFrame(() => focusInput(check.field));
      return;
    }
    replace(mode, d, true, linked);
    scrollResults();
    if (!isSignedIn) return;
    setSaving(true);
    const token = revision.current;
    try {
      const saved = await saveCalculation({
        entityName: d.entityName.trim() || 'Company Limited',
        calcType: mode,
        currency: d.currency,
        inputs: d,
      });
      if (!saved) throw Error();
      if (token === revision.current)
        setStatus(
          linked && matchesLease(d, linked)
            ? 'Saved to Recent. Choose Save version to update the portfolio.'
            : 'Calculation saved to your history.',
        );
    } catch {
      if (token === revision.current) setStatus('The schedule is ready. History could not be saved.');
    } finally {
      setSaving(false);
    }
  }
  function excel(schedule: Schedule, draft: Draft) {
    if (!isSignedIn) return;
    setError('');
    setExportSource({ schedule, draft });
  }
  function savedLease(link: LeaseLink) {
    revision.current++;
    setState((prev) => ({
      ...prev,
      links: { ...prev.links, [mode]: link },
      drafts: {
        ...prev.drafts,
        [mode]: { ...prev.drafts[mode], leaseReference: link.reference, entityName: link.entityName },
      },
    }));
    setPortfolio(link.portfolioId);
    setStatus('Version ' + link.version + ' saved to ' + link.name + ' · History → Portfolios');
  }
  function fromHistory(sources: Source[], action: Action, link?: LeaseLink) {
    setError('');
    if (action === 'disclosures') {
      navigate('disclosures', sources);
      return;
    }
    const { mode: which, draft } = sources[0];
    const check = attempt(which, draft);
    if (action === 'excel') {
      if (check.result) excel(check.result, draft);
      else setError('Review this saved calculation before exporting. ' + check.error);
      return;
    }
    if (
      wouldReplace(state.drafts[which], draft) &&
      !window.confirm(
        'Replace the current ' +
          modes[which] +
          ' draft with this saved calculation? Any unsaved changes to this draft will be lost.',
      )
    )
      return;
    navigate(which);
    replace(which, draft, !!check.result, link);
    if (link) setPortfolio(link.portfolioId);
    if (check.error) setError('Review the saved inputs. ' + check.error);
    else scrollResults();
  }
  function editInputs(field?: string) {
    setEditing(true);
    setStatus('');
    setError('');
    requestAnimationFrame(() => focusInput(field || 'terms-panel'));
  }
  function scrollResults() {
    setEditing(false);
    requestAnimationFrame(() => {
      results.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }
  function reset() {
    if (
      !window.confirm(
        'Clear drafts and results for all three calculators in this tab? Saved history will remain.',
      )
    )
      return;
    setPicker(false);
    setClearMenu(false);
    setInvalid(undefined);
    revision.current++;
    setEditing(false);
    setState({ ...fresh(), current: mode });
    setRefresh((n) => n + 1);
    setStatus('');
    setError('');
    try {
      for (const k of ['lessee', 'lessor', 'slb', 'saleandleaseback'])
        for (const tag of ['inputs', 'result']) sessionStorage.removeItem(k + '-' + tag);
    } catch {}
  }
  function loadSample(sample: Scenario) {
    clearExampleLink();
    const next = scenarioDraft(sample, state.drafts[sample.mode]);
    if (tab !== sample.mode) navigate(sample.mode);
    replace(sample.mode, next, true);
    setStatus('Worked example · ' + sample.label);
    scrollResults();
  }
  return (
    <div className={'workspace calculator-page' + (dashboard ? ' has-dashboard' : '')}>
      {isSignedIn && ready === accountKey && exportSource && (
        <ExcelDialog source={exportSource} onClose={() => setExportSource(undefined)} />
      )}
      {ready === accountKey && picker && (
        <ScenarioPicker
          key={picker === 'browse' ? picker : picker.mode + '-' + picker.key}
          mode={mode}
          drafts={state.drafts}
          initial={picker === 'browse' ? undefined : picker}
          onPick={loadSample}
          onClose={() => {
            clearExampleLink();
            setPicker(false);
          }}
        />
      )}
      <div className="non-printable">
        <div className="workspace-title">
          {dashboard ? (
            <div className="report-heading">
              <div className="report-name">
                <h1>{d.leaseReference.trim() || dashboard.title + ' schedule'}</h1>
                <button
                  type="button"
                  className="icon-action"
                  aria-label="Edit lease reference"
                  onClick={() => editInputs('leaseReference')}
                >
                  <Pencil size={18} aria-hidden />
                </button>
              </div>
              {linked && matchesLease(d, linked) && !saving && !status && (
                <p className="dashboard-status">
                  {linked.name} · Based on version {linked.version}
                </p>
              )}
              {(saving || status) && (
                <p className="dashboard-status" role="status">
                  {saving ? 'Saving calculation…' : status}
                </p>
              )}
            </div>
          ) : (
            <div className="workspace-intro">
              <h1>IFRS 16 lease calculator</h1>
              {isMode(tab) && <p>Lease schedules and journal entries for finance teams and auditors.</p>}
            </div>
          )}
          <div className="workspace-tools">
            <button
              type="button"
              className="glass"
              disabled={ready !== accountKey}
              onClick={() => setPicker('browse')}
            >
              <LibraryBig size={20} aria-hidden /> Worked examples
            </button>
            {dashboard && isSignedIn && user && (
              <PortfolioSave
                key={accountKey + mode + refresh}
                owner={user.id}
                source={{ id: 'current', mode, draft: d }}
                link={linked}
                onSaved={savedLease}
                disabled={saving}
              />
            )}
            {dashboard ? (
              isSignedIn ? (
                <button type="button" className="primary export-action" onClick={() => excel(dashboard, d)}>
                  <Download size={18} aria-hidden /> Export to Excel
                </button>
              ) : (
                <SignInButton mode="modal">
                  <button type="button" className="primary export-action">
                    <LockKeyhole size={16} aria-hidden /> Sign in for Excel
                  </button>
                </SignInButton>
              )
            ) : (
              <Link className="glass" href="/resources/documentation">
                <BookOpen size={20} aria-hidden /> Quick guide
              </Link>
            )}
          </div>
        </div>
        <nav className="workspace-tabs glass" aria-label="Accounting workspace">
          {(Object.keys(tabs) as Tab[]).map((t) => {
            const Icon = icons[t];
            return (
              <button
                key={t}
                disabled={ready !== accountKey}
                aria-pressed={tab === t}
                onClick={() => {
                  if (t !== tab) navigate(t);
                }}
              >
                <Icon size={20} aria-hidden />
                {tabs[t]}
              </button>
            );
          })}
        </nav>
      </div>
      {/* The server renders a blank public form. Hide all drafts during account switches. */}
      {ready && ready !== accountKey ? (
        <p className="muted" role="status">
          Loading workspace…
        </p>
      ) : tab === 'history' ? (
        <>
          {error && (
            <p role="alert" className="notice mb-4">
              {error}
            </p>
          )}
          {saving ? (
            <p role="status">Saving calculation…</p>
          ) : (
            <HistoryTab
              key={accountKey}
              onLoad={fromHistory}
              onCalculator={navigate}
              portfolio={portfolio}
              onView={setPortfolio}
            />
          )}
        </>
      ) : tab === 'disclosures' ? (
        <Disclosures
          key={accountKey}
          sources={reportSources}
          choices={choices}
          onCalculator={navigate}
          onHistory={() => navigate('history')}
          onSwitch={(s) => setSelection([s])}
        />
      ) : dashboard ? (
        <div
          className="results-anchor"
          role="region"
          aria-label={dashboard.title + ' results'}
          ref={results}
          tabIndex={-1}
          key={mode + refresh}
        >
          <ResultDashboard
            s={dashboard}
            mode={mode}
            draft={d}
            navigationRef={navigateTable}
            error={error}
            onEdit={editInputs}
            onReport={
              isSignedIn
                ? () => navigate('disclosures', [{ id: 'draft-' + mode, mode, draft: d }])
                : undefined
            }
          />
        </div>
      ) : (
        <FormContext.Provider value={{ data: d, set: update, invalid, message: error, core, periods }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ready === accountKey) void calculate();
            }}
            inert={!ready}
            className="work-grid non-printable"
            key={mode}
          >
            <div className="panel terms-panel min-w-0" id="terms-panel" tabIndex={-1}>
              <div className="form-top">
                <h2>
                  <ListChecks size={21} aria-hidden />
                  {mode === 'saleandleaseback'
                    ? 'Transaction terms'
                    : mode === 'lessor'
                      ? 'Lessor terms'
                      : 'Lease terms'}
                </h2>
                <div className="term-actions">
                  <CurrencySelector />
                  <button
                    type="button"
                    className="plain-button"
                    aria-expanded={clearMenu}
                    onClick={() => setClearMenu(!clearMenu)}
                  >
                    <RotateCcw size={15} />
                    Reset
                  </button>
                </div>
              </div>
              {clearMenu && (
                <div className="reset-choice" role="group" aria-label="Reset inputs">
                  <span>Choose which drafts to clear. Saved history stays intact.</span>
                  <div className="note-actions">
                    <button type="button" className="secondary" onClick={() => replace(mode, blank(), false)}>
                      Clear this calculator
                    </button>
                    <button type="button" className="secondary" onClick={reset}>
                      Clear all
                    </button>
                    <button type="button" className="plain-button" onClick={() => setClearMenu(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                className="mini-preview"
                onClick={() =>
                  focusInput(showExample || mainMetric ? 'lease-preview' : nextField || 'lease-preview')
                }
              >
                {mainMetric ? (
                  <>
                    <span>{labels[mainMetric[0]] ?? mainMetric[0]}</span>
                    <strong>
                      {formatNumber(mainMetric[1])} {d.currency.slice(0, 3)}
                    </strong>
                    <ArrowDown size={16} aria-hidden />
                  </>
                ) : showExample || !nextField ? (
                  <>
                    <span>{showExample ? 'Worked example' : 'Review your inputs'}</span>
                    <strong>{showExample ? 'View figures' : 'See details'}</strong>
                    <ArrowDown size={16} aria-hidden />
                  </>
                ) : (
                  <>
                    <span>{d[nextField]?.trim() || !missing.length ? 'Review' : 'Next'}</span>
                    <strong>{core.find((f) => f.name === nextField)?.label ?? 'Lease options'}</strong>
                    <ArrowRight size={16} aria-hidden />
                  </>
                )}
              </button>
              <div className="form-body">
                {mode === 'lessee' ? (
                  <LesseeCalculator />
                ) : mode === 'lessor' ? (
                  <LessorCalculator />
                ) : (
                  <SaleAndLeaseback />
                )}

                <div className="submit-area">
                  {error && (
                    <p role="alert" id="form-problem" tabIndex={-1} className="error-msg">
                      {error}
                    </p>
                  )}
                  {status && (
                    <p role="status" className="notice mt-4">
                      {status}
                    </p>
                  )}
                  <div className="form-bottom">
                    <p className="hint">
                      <ShieldCheck size={14} aria-hidden />
                      {isSignedIn
                        ? 'Calculating saves your inputs to your private history.'
                        : 'Guest drafts stay in this browser tab.'}
                    </p>
                    {s && (
                      <button type="button" className="secondary view-schedule" onClick={scrollResults}>
                        <ArrowDown size={16} />
                        View schedule
                      </button>
                    )}
                    <button type="submit" className="primary" disabled={!ready || saving}>
                      {saving ? 'Saving…' : 'Calculate schedule'}
                      {!saving && <ArrowRight size={17} aria-hidden />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <aside className="min-w-0" id="lease-preview" tabIndex={-1} aria-label="Preview">
              <KPICards
                key={mode}
                s={preview.result}
                mode={mode}
                currency={d.currency}
                confirmed={!!s}
                showExample={showExample}
                issue={preview.error}
                problemField={preview.field}
                onFocusField={focusInput}
                onLoad={() => loadSample(starter[mode])}
                onJump={(target) => {
                  setEditing(false);
                  requestAnimationFrame(() => navigateTable.current?.(target));
                }}
              />
              <button
                type="button"
                className="preview-return guide-link"
                onClick={() => focusInput('terms-panel')}
              >
                <ArrowUp size={16} aria-hidden /> Back to inputs
              </button>
            </aside>
          </form>
          <nav className="work-guides glass non-printable" aria-label="Workpaper guides">
            <Link href="/capabilities/accountants">
              <ListChecks size={19} aria-hidden /> Prepare the close <ArrowRight size={16} aria-hidden />
            </Link>
            <Link href="/capabilities/auditors">
              <BookOpen size={19} aria-hidden /> Review a schedule <ArrowRight size={16} aria-hidden />
            </Link>
            <Link href="/validation">
              <ShieldCheck size={19} aria-hidden /> Check the figures <ArrowRight size={16} aria-hidden />
            </Link>
          </nav>
        </FormContext.Provider>
      )}
    </div>
  );
}
