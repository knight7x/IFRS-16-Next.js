'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { Example } from '@/lib/examples/directory';
import { areas, matchExamples, type Area } from '@/lib/examples/search';

type Filter = { area: Area; query: string };
const empty: Filter = { area: 'all', query: '' };

export default function ExampleDirectory({ items }: { items: Example[] }) {
  const [filters, setFilters] = useState<Filter | null>(null);
  const { area, query } = filters ?? empty;
  // Hash state keeps the reader's filters when returning from a case. The
  // server and sitemap always see a single, complete directory.
  useEffect(() => {
    function restore() {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const area = hash.get('area') ?? '';
      setFilters({
        area: Object.hasOwn(areas, area) ? (area as Area) : 'all',
        query: (hash.get('q') ?? '').slice(0, 100),
      });
    }
    const frame = requestAnimationFrame(restore);
    window.addEventListener('hashchange', restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', restore);
    };
  }, []);
  function update(next: Filter) {
    setFilters(next);
    const hash = new URLSearchParams();
    if (next.area !== 'all') hash.set('area', next.area);
    if (next.query) hash.set('q', next.query);
    const url = new URL(window.location.href);
    url.hash = hash.toString();
    window.history.replaceState(window.history.state, '', url);
  }
  const results = matchExamples(items, query, area);
  return (
    <>
      {filters && (
        <div className="example-tools glass non-printable">
          <label className="example-search">
            <Search aria-hidden size={19} />
            <input
              type="search"
              placeholder="Try CPI, residual value or IE 18"
              aria-label="Search worked examples"
              maxLength={100}
              value={query}
              onChange={(e) => update({ area, query: e.target.value })}
            />
          </label>
          <div className="example-filters" role="group" aria-label="Accounting area">
            {(Object.keys(areas) as Area[]).map((a) => (
              <button
                type="button"
                key={a}
                aria-pressed={area === a}
                onClick={() => update({ area: a, query })}
              >
                {areas[a]}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="example-count">
        <span role="status">
          {results.length === items.length ? items.length : results.length + ' of ' + items.length} examples
        </span>
        {(area !== 'all' || query) && (
          <button type="button" className="guide-link" onClick={() => update(empty)}>
            <X size={16} aria-hidden /> Clear filters
          </button>
        )}
      </div>
      {!results.length && (
        <div className="site-panel example-empty">
          <h2>No examples found</h2>
          <p>Try a shorter phrase or clear the accounting area filter.</p>
        </div>
      )}
      <ul className="example-grid">
        {results.map((item) => (
          <li key={item.slug}>
            <Link className="site-panel example-tile" href={'/examples/' + item.slug} prefetch={false}>
              <div className="example-kicker">
                <span>{areas[item.mode]}</span>
                <ArrowUpRight size={18} aria-hidden />
              </div>
              <h2>{item.title}</h2>
              <p>{item.question}</p>
              <small>{item.comparison?.label ?? item.reference}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
