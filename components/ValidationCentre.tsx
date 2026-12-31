'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleCheck,
  CircleMinus,
  Download,
  Files,
  Link2,
  ListChecks,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { validationSearch } from '@/lib/pageSearch';
import type { Mode } from '@/lib/types';
import type { ValidationReport } from '@/lib/validationReport';

type Comparison = ValidationReport['comparisons'][number];
type Scope = Mode | 'all';
type View = 'published' | 'schedules';

const modes = { all: 'All', lessee: 'Lessee', lessor: 'Lessor', saleandleaseback: 'Sale & leaseback' };
const integer = new Intl.NumberFormat('en-GB');
const amount = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat('en-GB', { signDisplay: 'exceptZero' });
const exampleURL = ({ mode, key }: { mode: Mode; key: string }) => '/?tab=' + mode + '&example=' + key;

// Only static reference data is included, never the visitor's calculator inputs.
function download(rows: Comparison[]) {
  const lines = [
    [
      'Source',
      'Publication',
      'Example',
      'Measure',
      'Published',
      'Calculator (CU)',
      'Whole-unit difference',
      'Reference URL',
      'Calculator URL',
    ],
    ...rows.flatMap((item) =>
      item.readings.map((r) => [
        item.reference,
        item.publication,
        item.title,
        r.label,
        r.published,
        r.actual.toFixed(8),
        r.difference,
        item.href ?? '',
        location.origin + exampleURL(item),
      ]),
    ),
  ];
  const csv = lines
    .map((line) => line.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const file = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = file;
  anchor.download = 'IFRS-16-published-comparisons.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(file), 10000);
}

function CopyLink({ id }: { id: string }) {
  const [result, setResult] = useState('');
  async function copy() {
    const url = location.origin + location.pathname + '#' + id;
    try {
      await navigator.clipboard.writeText(url);
      setResult('Copied');
    } catch {
      setResult(url);
    }
  }
  return (
    <>
      <button className="guide-link" type="button" onClick={copy}>
        {result === 'Copied' ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
        <span aria-live="polite">{result === 'Copied' ? result : 'Copy link'}</span>
      </button>
      {result.length > 6 && (
        <input
          aria-label="Link to this comparison"
          readOnly
          value={result}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  );
}

function ComparisonRow({ item, interactive }: { item: Comparison; interactive: boolean }) {
  const { differences, readings } = item;
  return (
    <details className="benchmark" id={item.id}>
      <summary>
        <span className="bench-title">
          <small>{modes[item.mode]}</small>
          <strong>{item.title}</strong>
        </span>
        <span className="bench-ref">{item.reference}</span>
        <span className="bench-state" data-review={!!differences || undefined}>
          {differences ? <CircleMinus size={16} aria-hidden /> : <CircleCheck size={16} aria-hidden />}
          {differences
            ? differences + (differences === 1 ? ' difference' : ' differences')
            : readings.length + ' of ' + readings.length + ' agree'}
        </span>
        <ChevronDown size={18} aria-hidden />
      </summary>
      <div className="bench-body">
        <div className="bench-narrative">
          <h3>Lease terms</h3>
          <p>{item.facts}</p>
          <h3>{differences ? 'Why the figures differ' : 'How to check'}</h3>
          <p>{item.method}</p>
          <div className="bench-source">
            <BookOpen size={17} aria-hidden />
            {item.href ? (
              <a href={item.href} target="_blank" rel="noopener noreferrer">
                {item.publisher} · {item.publication} (PDF) <ArrowUpRight size={14} aria-hidden />
              </a>
            ) : (
              <span>
                {item.publisher} · {item.publication}
              </span>
            )}
          </div>
        </div>
        <div className="bench-result">
          <table>
            <caption>{item.reference} · currency units</caption>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                <th scope="col">Published</th>
                <th scope="col">Calculator</th>
                <th scope="col">Difference</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((row) => (
                <tr key={row.label} data-review={!!row.difference || undefined}>
                  <th scope="row">{row.label}</th>
                  <td>{integer.format(row.published)}</td>
                  <td>{amount.format(row.actual)}</td>
                  <td>{signed.format(row.difference)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="bench-actions non-printable">
            <Link prefetch={false} className="guide-link" href={item.path}>
              <BookOpen size={16} aria-hidden /> View workings
            </Link>
            {interactive ? <CopyLink id={item.id} /> : <a href={'#' + item.id}>Case link</a>}
            <Link
              href={exampleURL(item)}
              prefetch={false}
              className="primary"
              aria-label={'Open example for ' + item.title}
            >
              Open example <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </details>
  );
}

function ScheduleRow({ item }: { item: ValidationReport['examples'][number] }) {
  return (
    <li className="bench-schedule">
      <div className="bench-title">
        <small>{modes[item.mode]}</small>
        <strong>
          <Link className="bench-read" prefetch={false} href={item.path}>
            {item.label}
          </Link>
        </strong>
      </div>
      <span>
        {item.rows} rows <span aria-hidden>·</span> {item.entries} entries
      </span>
      <span className="bench-state" data-review={!!item.issues.length || undefined}>
        {item.issues.length ? (
          <>
            <CircleMinus size={16} aria-hidden /> Review
          </>
        ) : (
          <>
            <CircleCheck size={16} aria-hidden /> Balanced
          </>
        )}
      </span>
      <Link
        className="guide-link"
        prefetch={false}
        href={exampleURL(item)}
        aria-label={'Open ' + modes[item.mode] + ' example ' + item.label}
      >
        Open <ArrowRight size={16} aria-hidden />
      </Link>
      {!!item.issues.length && <p>{item.issues.join(' ')}</p>}
    </li>
  );
}

export default function ValidationCentre({ report }: { report: ValidationReport }) {
  const { comparisons, examples, differences, figures, rows, entries, flagged } = report;
  // Both lists are in the initial HTML. A visitor with scripting off can
  // still navigate to each comparison and expand its native details.
  const [view, setView] = useState<View | null>(null);
  const [scope, setScope] = useState<Scope>('all');
  const [query, setQuery] = useState('');
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const published = view !== 'schedules';

  function reset() {
    setScope('all');
    setQuery('');
    setOnlyDifferences(false);
  }

  useEffect(() => {
    let frame: number;
    function readHash() {
      const id = window.location.hash.slice(1);
      const item = comparisons.find((c) => c.id === id);
      reset();
      setView(id === 'schedules' ? 'schedules' : 'published');
      cancelAnimationFrame(frame);
      if (item) {
        frame = requestAnimationFrame(() => {
          const target = document.getElementById(item.id);
          if (target instanceof HTMLDetailsElement) {
            target.open = true;
            target.scrollIntoView({ block: 'start' });
          }
        });
      }
    }
    const initial = requestAnimationFrame(readHash);
    window.addEventListener('hashchange', readHash);
    return () => {
      cancelAnimationFrame(initial);
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', readHash);
    };
  }, [comparisons]);

  function select(next: View) {
    reset();
    setView(next);
    window.history.replaceState(window.history.state, '', '#' + next);
  }
  const search = validationSearch(query);
  const references = comparisons.map((c) => ({
    ...c,
    terms: [c.publisher, c.reference, c.title, c.id, 'ref' + c.id.replace(/^\D+/, '')],
  }));
  const eligible = (mode: Mode) => scope === 'all' || mode === scope;
  const visible = references.filter(
    (c) =>
      eligible(c.mode) &&
      (!onlyDifferences || c.differences > 0) &&
      search(...c.terms, c.facts, c.method, modes[c.mode], ...c.readings.map((r) => r.label)),
  );
  const schedules = examples.filter((item) => {
    const source = references.find((c) => c.mode === item.mode && c.key === item.key);
    return (
      eligible(item.mode) &&
      search(
        modes[item.mode],
        item.label,
        item.label.replace(/\bIE (\d+[AB]?)/g, 'ie$1 ref$1'),
        ...(source?.terms ?? []),
      )
    );
  });
  const filtered = published ? visible.length : schedules.length;
  const total = published ? comparisons.length : examples.length;

  return (
    <div className="validation-centre">
      <nav className="bench-overview" aria-label="Validation reports">
        <a
          className="glass"
          href="#published"
          aria-current={published ? 'true' : undefined}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
              e.preventDefault();
              select('published');
            }
          }}
        >
          <span className="bench-icon">
            <BookOpen size={21} aria-hidden />
          </span>
          <span>
            <strong>Published comparisons</strong>
            <span>
              {integer.format(figures - differences)} of {figures} figures agree · {differences} differences
            </span>
          </span>
          <ChevronDown size={18} aria-hidden />
        </a>
        <a
          className="glass"
          href="#schedules"
          aria-current={!published ? 'true' : undefined}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
              e.preventDefault();
              select('schedules');
            }
          }}
        >
          <span className="bench-icon">
            <ListChecks size={21} aria-hidden />
          </span>
          <span>
            <strong>Schedule checks</strong>
            <span>
              {integer.format(rows)} rows · {integer.format(entries)} journal entries
            </span>
          </span>
          <ChevronDown size={18} aria-hidden />
        </a>
      </nav>

      <div className="bench-panel">
        {view && (
          <div className="bench-tools non-printable">
            <div className="bench-scopes" role="group" aria-label="Filter by calculator">
              {(Object.keys(modes) as Scope[]).map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={scope === value}
                  onClick={() => setScope(value)}
                >
                  {modes[value]}
                </button>
              ))}
            </div>
            <label className="bench-search">
              <Search size={17} aria-hidden />
              <input
                type="search"
                aria-label="Search examples"
                placeholder="Search cases"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {published && (
              <button
                className="secondary"
                type="button"
                onClick={() => download(visible)}
                disabled={!filtered}
              >
                <Download size={16} aria-hidden /> Save CSV
              </button>
            )}
          </div>
        )}
        <div className="bench-list" id="published" hidden={!published}>
          <div className="bench-list-heading">
            <div>
              <h2 aria-live="polite">
                {visible.length === comparisons.length
                  ? comparisons.length
                  : visible.length + ' of ' + comparisons.length}{' '}
                comparisons
              </h2>
              <p>We round the calculator value to whole units, then subtract the published figure.</p>
            </div>
            {view && (
              <label className="bench-difference non-printable">
                <input
                  type="checkbox"
                  checked={onlyDifferences}
                  onChange={(e) => setOnlyDifferences(e.target.checked)}
                />
                Differences only
              </label>
            )}
          </div>
          {visible.map((item) => (
            <ComparisonRow key={item.id} item={item} interactive={!!view} />
          ))}
        </div>
        <div className="bench-list" id="schedules" hidden={view === 'published'}>
          <div className="bench-list-heading">
            <div>
              <h2 aria-live="polite">
                {schedules.length === examples.length
                  ? examples.length
                  : schedules.length + ' of ' + examples.length}{' '}
                worked examples
              </h2>
              <p>We reconcile each row and check that debits equal credits in every journal entry.</p>
            </div>
            <strong className="bench-state" data-review={!!flagged || undefined}>
              {examples.length - flagged} of {examples.length} balanced overall
            </strong>
          </div>
          <ul>
            {schedules.map((item) => (
              <ScheduleRow key={item.id} item={item} />
            ))}
          </ul>
        </div>
        {view && filtered !== total && (
          <div className="bench-clear non-printable">
            {!filtered && <strong>No matching examples</strong>}
            <button type="button" className="guide-link" onClick={reset}>
              <SlidersHorizontal size={16} aria-hidden /> Clear filters
            </button>
          </div>
        )}
      </div>

      <aside className="bench-about">
        <Files size={20} aria-hidden />
        <div>
          <h2>What these checks cover</h2>
          <p>
            Each release runs the calculator against fixed sample leases. No saved leases are used. The{' '}
            {comparisons.length} comparisons cover selected amounts from published examples, including two
            payment methods for IFRS 16 Example 25. Dates are illustrative. Source amounts are in currency
            units.
          </p>
          <p>
            We compare unrounded values at the source’s precision and show calculator amounts to two decimals.
            A difference of one whole unit is still flagged. The CSV contains the visible comparisons and
            their sources.
          </p>
          <p>
            The {examples.length} schedule checks cover payment, financing and rental balances. They allow for
            balances transferred or removed at an early exit. Each journal group is checked separately to the
            cent, including buyer entries and additional leases where applicable.
          </p>
          <p>
            These checks cannot establish the right discount rate, classification or treatment for your
            contract. The comparisons do not imply endorsement by the publishers.
          </p>
          <Link className="guide-link" href="/feedback?topic=findings">
            Report a calculation difference <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </aside>
    </div>
  );
}
