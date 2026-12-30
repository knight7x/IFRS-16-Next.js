'use client';

import { useEffect, useRef, useState } from 'react';
import { pageSearch } from '@/lib/pageSearch';
import { ChevronDown, List, Search, X } from 'lucide-react';

type Item = { id: string; title: string };

export default function SectionNav({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(new Map<string, string>());

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((s): s is HTMLElement => !!s);
    const buildIndex = requestAnimationFrame(() => {
      setIndex(new Map(sections.map((section) => [section.id, section.innerText])));
    });
    let frame = 0;
    function locate() {
      frame = 0;
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > Math.min(160, window.innerHeight / 3)) break;
        current = section;
      }
      if (current) setActive(current.id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(locate);
    }
    locate();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(buildIndex);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  useEffect(() => {
    if (!expanded) return;
    // Leave room below the toggle for the results, even on short phone screens.
    const bounds = nav.current?.getBoundingClientRect();
    if (bounds && bounds.bottom + Math.min(window.innerHeight * 0.55, 500) + 8 > window.innerHeight)
      nav.current?.scrollIntoView({ block: 'start' });
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) setExpanded(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [expanded]);

  const term = query.trim();
  const match = pageSearch(term);
  const matches = items
    .map((item, i) => ({ ...item, number: i + 1 }))
    .filter((item) => match(item.title, index.get(item.id) ?? ''));
  return (
    <nav
      ref={nav}
      className="section-nav site-panel"
      aria-label="On this page"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        if (query) {
          setQuery('');
          event.preventDefault();
        } else if (expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}
    >
      <button
        className="section-toggle"
        type="button"
        ref={toggle}
        aria-expanded={expanded}
        aria-controls="chapter-links"
        onClick={() => setExpanded(!expanded)}
      >
        <List size={19} aria-hidden />
        On this page
        <ChevronDown size={17} aria-hidden />
      </button>
      <div id="chapter-links" data-expanded={expanded}>
        <div className="section-label">
          <List size={19} aria-hidden />
          On this page
        </div>
        {items.length > 5 && (
          <label className="site-search">
            <Search aria-hidden size={17} />
            <input
              type="search"
              aria-label="Search this guide"
              placeholder="Search this guide"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && term && !event.nativeEvent.isComposing)
                  nav.current?.querySelector<HTMLAnchorElement>('li a')?.click();
              }}
            />
          </label>
        )}
        <div role="status" className={term ? 'section-count' : 'sr-only'}>
          {term &&
            (matches.length
              ? matches.length + ' matching section' + (matches.length === 1 ? '' : 's')
              : 'No matching sections')}
        </div>
        <ol>
          {matches.map(({ id, title, number }) => (
            <li key={id}>
              <a
                href={'#' + id}
                aria-current={id === active ? 'location' : undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  setExpanded(false);
                  document.getElementById(id)?.focus({ preventScroll: true });
                }}
              >
                <span aria-hidden>{String(number).padStart(2, '0')}</span>
                {title}
              </a>
            </li>
          ))}
        </ol>
        {term && (
          <button
            type="button"
            className="guide-link"
            onClick={() => {
              setQuery('');
              nav.current?.querySelector('input')?.focus();
            }}
          >
            <X size={15} aria-hidden /> Clear search
          </button>
        )}
      </div>
    </nav>
  );
}
