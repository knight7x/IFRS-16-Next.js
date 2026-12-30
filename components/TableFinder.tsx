'use client';
import { useEffect, useLayoutEffect, useMemo, useState, type RefObject } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import type { Table } from '@/lib/tables';
import { findColumn, findRows, tableIndex } from '@/lib/tableSearch';

export default function TableFinder({
  table,
  body,
}: {
  table: Table;
  body: RefObject<HTMLTableSectionElement | null>;
}) {
  const [query, edit] = useState('');
  const [cursor, set] = useState(0);
  const searching = !!query.trim();
  const index = useMemo(() => (searching ? tableIndex(table) : []), [searching, table]);
  const matches = useMemo(() => findRows(index, query), [index, query]);
  const current = matches[cursor];
  useLayoutEffect(() => {
    if (current === undefined) return;
    const row = body.current?.rows.item(current);
    const view = row?.closest<HTMLElement>('.sheet-wrap');
    if (!row || !view) return;
    row.setAttribute('data-found', '');
    // Scroll the sheet only. Keep the user's cursor in the search field.
    const header = body.current?.previousElementSibling?.getBoundingClientRect().height ?? 0;
    view.scrollTop +=
      row.getBoundingClientRect().top -
      view.getBoundingClientRect().top -
      (view.clientHeight + header - row.offsetHeight) / 2;
    const column = findColumn(index[current], query);
    const cell = row.cells[column];
    cell.setAttribute('data-match', '');
    const pinned = view.dataset.freeze === 'true' ? row.cells[0].offsetWidth : 0;
    const rect = cell.getBoundingClientRect(),
      bounds = view.getBoundingClientRect();
    if (column === 0) view.scrollLeft = 0;
    else if (rect.left < bounds.left + pinned || rect.right > bounds.right) {
      view.scrollLeft +=
        rect.left - bounds.left - pinned - Math.max(0, (view.clientWidth - pinned - rect.width) / 2);
    }
    return () => {
      row.removeAttribute('data-found');
      cell.removeAttribute('data-match');
    };
  }, [body, current, index, query]);
  function step(direction: number) {
    if (matches.length) set((n) => (n + direction + matches.length) % matches.length);
  }
  return (
    <div className="table-finder">
      <Search size={16} aria-hidden />
      <input
        type="search"
        aria-label="Find in table"
        placeholder="Find in table"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          edit(e.target.value);
          set(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            step(e.shiftKey ? -1 : 1);
          }
          if (e.key === 'Escape' && query) {
            e.preventDefault();
            edit('');
            set(0);
          }
        }}
      />
      {searching && (
        <>
          <span role="status">{matches.length ? cursor + 1 + ' / ' + matches.length : 'No matches'}</span>
          <button
            type="button"
            aria-label="Previous match"
            disabled={matches.length < 2}
            onClick={() => step(-1)}
          >
            <ChevronUp size={16} />
          </button>
          <button type="button" aria-label="Next match" disabled={matches.length < 2} onClick={() => step(1)}>
            <ChevronDown size={16} />
          </button>
          <button
            type="button"
            aria-label="Clear table search"
            onClick={() => {
              edit('');
              set(0);
            }}
          >
            <X size={15} />
          </button>
        </>
      )}
    </div>
  );
}

export function ScrollColumns({ body }: { body: RefObject<HTMLTableSectionElement | null> }) {
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const view = body.current?.closest<HTMLElement>('.sheet-wrap');
    const sheet = body.current?.closest('table');
    if (!view || !sheet) return;
    const update = () => {
      const left = view.scrollLeft > 1,
        right = view.scrollWidth - view.clientWidth - view.scrollLeft > 1;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    const observer = new ResizeObserver(update);
    observer.observe(view);
    observer.observe(sheet);
    view.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      view.removeEventListener('scroll', update);
    };
  }, [body]);
  if (!edges.left && !edges.right) return null;
  function shift(direction: number) {
    const view = body.current!.closest<HTMLElement>('.sheet-wrap')!;
    const frozen = view.dataset.freeze === 'true' ? (body.current!.rows[0]?.cells[0]?.offsetWidth ?? 0) : 0;
    view.scrollBy({
      left: direction * Math.max(80, view.clientWidth - frozen - 30),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  return (
    <div className="column-scroll non-printable">
      <span>Scroll columns</span>
      <button type="button" aria-label="Scroll columns left" disabled={!edges.left} onClick={() => shift(-1)}>
        <ChevronLeft size={16} aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Scroll columns right"
        disabled={!edges.right}
        onClick={() => shift(1)}
      >
        <ChevronRight size={16} aria-hidden />
      </button>
    </div>
  );
}
