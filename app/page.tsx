'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Landmark,
  ArrowLeftRight,
  FileText,
  History,
  SlidersHorizontal,
  BookOpen,
  RotateCcw,
  Calculator,
  Files,
} from 'lucide-react';
import Link from 'next/link';
import LesseeCalculator from '@/components/LesseeCalculator';
import LessorCalculator from '@/components/LessorCalculator';
import SaleAndLeaseback from '@/components/SaleAndLeaseback';
import HistoryTab, { type Action } from '@/components/HistoryTab';
import Disclosures from '@/components/Disclosures';
import CurrencySelector from '@/components/CurrencySelector';
import KPICards from '@/components/KPICards';
import { ScheduleTable } from '@/components/AmortizationTable';
import { useUser } from '@/components/Account';
import { Field, FormContext } from '@/components/Fields';
import { blank, restore, run, isMode, modes, example, type Draft } from '@/lib/workspace';
import type { Mode, Schedule } from '@/lib/types';
import { saleExamples, saleExample } from '@/lib/saleExamples';
import { lessorExamples, lessorExample } from '@/lib/lessorExamples';
import { examples, lesseeExample } from '@/lib/lesseeExamples';
import { eventPatch } from '@/lib/lesseeInputs';
import { wouldReplace, type Source } from '@/lib/history';
import { saveCalculation } from './actions';

const tabs = { ...modes, disclosures: 'Disclosures', history: 'History' };
const icons = {
  lessee: Building2,
  lessor: Landmark,
  saleandleaseback: ArrowLeftRight,
  disclosures: FileText,
  history: History,
};
type Tab = keyof typeof tabs;
type State = { current: Mode; drafts: Record<Mode, Draft>; confirmed: Partial<Record<Mode, boolean>> };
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
    for (const mode of Object.keys(modes) as Mode[]) {
      initial.drafts[mode] = restore(saved.drafts?.[mode]);
      initial.confirmed[mode] = saved.confirmed?.[mode] === true;
    }
  } catch {}
  return initial;
}

function attempt(mode: Mode, d: Draft) {
  try {
    return { result: run(mode, d), error: '' };
  } catch (e) {
    return { result: undefined, error: e instanceof Error ? e.message : 'Check your lease terms.' };
  }
}

export default function Home() {
  const { user, isSignedIn } = useUser();
  const accountKey = 'ifrs16-workspace-v2-' + (user?.id ?? 'guest');
  const editedInTab = useRef(false);
  const previousAccount = useRef('');
  const [ready, setReady] = useState('');
  const [state, setState] = useState<State>(fresh);
  const [tab, setTab] = useState<Tab>('lessee');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [pendingExample, setPendingExample] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState<Source[]>();
  const results = useRef<HTMLDivElement>(null);
  const mode = isMode(tab) ? tab : state.current;
  const d = state.drafts[mode];
  const samples: Record<string, string> =
    mode === 'lessor' ? lessorExamples : mode === 'saleandleaseback' ? saleExamples : examples;
  const preview = useMemo(() => attempt(mode, d), [mode, d]);
  const s = state.confirmed[mode] ? preview.result : undefined;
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
      setSelection(undefined);
      setReady(accountKey);
      setState(saved);
      setError('');
      setStatus('');
      route();
    });
    function route() {
      setSelection(undefined);
      const t = new URLSearchParams(window.location.search).get('tab');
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
    setSelection(sources);
    setPendingExample('');
    const url = new URL(location.href);
    url.searchParams.set('tab', next);
    window.history.pushState(null, '', url);
    setTab(next);
    setError('');
    setStatus('');
    if (isMode(next) && state.confirmed[next]) setState((prev) => ({ ...prev, current: next }));
  }
  function update(name: string, value: string) {
    setPendingExample('');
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
  function replace(which: Mode, draft: Draft, confirmed: boolean) {
    setPendingExample('');
    editedInTab.current = true;
    setState((prev) => ({
      ...prev,
      current: which,
      drafts: { ...prev.drafts, [which]: draft },
      confirmed: { ...prev.confirmed, [which]: confirmed },
    }));
    setRefresh((r) => r + 1);
    setError('');
    setStatus('');
  }
  async function calculate() {
    const check = attempt(mode, d);
    if (!check.result) {
      setError(check.error);
      requestAnimationFrame(() => document.querySelector('.error-msg')?.scrollIntoView({ block: 'nearest' }));
      return;
    }
    replace(mode, d, true);
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }));
    if (!isSignedIn) return;
    setSaving(true);
    try {
      const saved = await saveCalculation({
        entityName: d.entityName.trim() || 'Company Limited',
        calcType: mode,
        currency: d.currency,
        inputs: d,
      });
      if (!saved) throw Error();
      setStatus('Calculation saved to your history.');
    } catch {
      setStatus('The schedule is ready. History could not be saved.');
    } finally {
      setSaving(false);
    }
  }
  async function excel(schedule: Schedule, draft: Draft) {
    if (!isSignedIn) return;
    try {
      const { download } = await import('@/lib/export');
      download(schedule, draft.entityName, draft.reportingDate);
    } catch {
      setError('Excel could not be generated. Check the reporting date and try again.');
    }
  }
  function fromHistory(sources: Source[], action: Action) {
    setError('');
    if (action === 'disclosures') {
      navigate('disclosures', sources);
      return;
    }
    const { mode: which, draft } = sources[0];
    const check = attempt(which, draft);
    if (action === 'excel') {
      if (check.result) void excel(check.result, draft);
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
    replace(which, draft, !!check.result);
    if (check.error) setError('Review the saved inputs. ' + check.error);
  }
  function reset() {
    if (
      !window.confirm(
        'Clear drafts and results for all three calculators in this tab? Saved history will remain.',
      )
    )
      return;
    setPendingExample('');
    setState({ ...fresh(), current: mode });
    setRefresh((n) => n + 1);
    setStatus('');
    setError('');
    try {
      for (const k of ['lessee', 'lessor', 'slb', 'saleandleaseback'])
        for (const tag of ['inputs', 'result']) sessionStorage.removeItem(k + '-' + tag);
    } catch {}
  }
  function loadSample(sample = 'basic', confirmed = false) {
    if (mode !== 'lessee') {
      const defaults = blank();
      const hasInputs = Object.keys(d).some(
        (k) => k !== 'entityName' && k !== 'currency' && (d[k] || '') !== (defaults[k] || ''),
      );
      if (hasInputs && !confirmed) {
        setPendingExample(sample);
        setStatus('');
        return;
      }
    } else if (
      (d.commencementDate || d.transDate || d.leasePayment || d.paymentAmount || d.payment) &&
      !window.confirm('Replace this calculator’s current inputs with the example?')
    )
      return;
    const draft = example(mode, d);
    draft.leaseReference = d.leaseReference || '';
    if (mode === 'lessee') Object.assign(draft, lesseeExample(sample));
    if (mode === 'lessor') Object.assign(draft, lessorExample(sample));
    if (mode === 'saleandleaseback') Object.assign(draft, saleExample(sample));
    replace(mode, draft, true);
    setStatus('Example loaded. Edit the terms to use your own figures.');
  }
  return (
    <div className="workspace">
      <div className="non-printable">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1>IFRS 16 lease calculator</h1>
          <Link className="guide-link" href="/resources/documentation">
            <BookOpen size={17} />
            Calculator guide
          </Link>
        </div>
        <nav className="workspace-tabs" aria-label="Accounting workspace">
          {(Object.keys(tabs) as Tab[]).map((t) => {
            const Icon = icons[t];
            return (
              <button key={t} aria-pressed={tab === t} onClick={() => navigate(t)}>
                <Icon size={17} />
                {tabs[t]}
              </button>
            );
          })}
        </nav>
      </div>
      {ready !== accountKey ? (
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
            <HistoryTab key={accountKey} onLoad={fromHistory} onCalculator={navigate} />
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
      ) : (
        <>
          <FormContext.Provider value={{ data: d, set: update }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void calculate();
              }}
              className="work-grid non-printable"
              key={mode}
            >
              <div className="panel min-w-0">
                <div className="form-top">
                  <h2>
                    <SlidersHorizontal size={18} />
                    {mode === 'saleandleaseback' ? 'Transaction details' : 'Lease details'}
                  </h2>
                  <div className="flex items-center gap-3 sm:gap-5">
                    <label className="example-picker guide-link">
                      <Files size={16} />
                      Load example
                      <select
                        aria-label={
                          'Load ' + (mode === 'saleandleaseback' ? 'sale and leaseback' : mode) + ' example'
                        }
                        value=""
                        onChange={(e) => {
                          if (e.target.value) loadSample(e.target.value);
                        }}
                      >
                        <option value="" disabled>
                          Choose a worked example
                        </option>
                        {Object.entries(samples).map(([key, label]) => (
                          <option value={key} key={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="plain-button" onClick={reset}>
                      <RotateCcw size={15} />
                      Clear all
                    </button>
                  </div>
                </div>
                <div className="form-body">
                  {mode !== 'lessee' && pendingExample && (
                    <div
                      className="notice mb-5"
                      role="group"
                      aria-label={'Replace ' + modes[mode] + ' inputs'}
                    >
                      <p aria-live="polite">
                        Replace the current {mode === 'lessor' ? 'lessor' : 'sale and leaseback'} terms and
                        reporting dates with <strong>{samples[pendingExample]}</strong>? Your entity and
                        currency will stay the same.
                      </p>
                      <div className="mt-3 flex gap-2 flex-wrap">
                        <button
                          type="button"
                          className="primary"
                          onClick={() => loadSample(pendingExample, true)}
                        >
                          Use this example
                        </button>
                        <button type="button" className="secondary" onClick={() => setPendingExample('')}>
                          Keep my inputs
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="fields entity-fields">
                    <Field name="entityName" label="Entity name" type="text" placeholder="Optional" />
                    <Field
                      name="leaseReference"
                      label="Lease reference"
                      type="text"
                      placeholder="e.g. Lahore office 01"
                    />
                    <Field name="reportingDate" label="Reporting date" type="date" />
                    <CurrencySelector />
                  </div>
                  {mode === 'lessee' ? (
                    <LesseeCalculator />
                  ) : mode === 'lessor' ? (
                    <LessorCalculator />
                  ) : (
                    <SaleAndLeaseback />
                  )}
                </div>
              </div>
              <aside className="min-w-0">
                <KPICards s={preview.result} mode={mode} currency={d.currency} confirmed={!!s} />
                <div className="submit-area">
                  {error && (
                    <p role="alert" className="error-msg">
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
                      {isSignedIn
                        ? 'Calculating saves your inputs to your private history.'
                        : 'Guest drafts stay in this browser tab.'}
                    </p>
                    <button type="submit" className="primary" disabled={saving}>
                      <Calculator size={18} />
                      {saving ? 'Saving…' : 'Calculate schedule'}
                    </button>
                  </div>
                </div>
              </aside>
            </form>
          </FormContext.Provider>
          {s && (
            <div ref={results} key={mode + refresh} className="scroll-mt-5">
              {isSignedIn && (
                <div className="note-actions justify-end non-printable my-3">
                  <button
                    className="secondary"
                    onClick={() => navigate('disclosures', [{ id: 'draft-' + mode, mode, draft: d }])}
                  >
                    <FileText size={16} />
                    Prepare disclosures
                  </button>
                </div>
              )}
              <ScheduleTable
                s={s}
                entity={d.entityName}
                date={d.reportingDate}
                onDownload={() => void excel(s, d)}
              />
              {s.separateLeases?.map((item) => (
                <ScheduleTable key={item.title} s={item} entity={d.entityName} date={d.reportingDate} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
