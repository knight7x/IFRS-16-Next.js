'use client';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { CURRENCY_LIST, getCurrencySymbol } from '@/lib/formatters';
import { useFormData } from './Fields';

export default function CurrencySelector() {
  const { data, set } = useFormData();
  const [open, toggle] = useState(false);
  const [query, search] = useState('');
  const [index, highlight] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) toggle(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (open) list.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  }, [index, query, open]);
  const options = CURRENCY_LIST.filter((c) => c.toLowerCase().includes(query.trim().toLowerCase()));
  const code = data.currency.slice(0, 3);
  const symbol = getCurrencySymbol(data.currency);
  function close() {
    toggle(false);
    trigger.current?.focus();
  }
  function choose(v: string) {
    set('currency', v);
    close();
  }
  return (
    <div
      ref={wrap}
      className="unit-picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault();
          close();
        }
      }}
    >
      <button
        id="currency"
        ref={trigger}
        aria-label={'Currency, ' + (code || 'select currency')}
        type="button"
        className="currency-button"
        aria-expanded={open}
        onClick={() => {
          search('');
          highlight(Math.max(0, CURRENCY_LIST.indexOf(data.currency)));
          toggle(!open);
        }}
      >
        <span title={data.currency}>
          {code || 'Currency'}
          {code && symbol !== code ? ' · ' + symbol : ''}
        </span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="panel currency-options">
          <label className="search-line">
            <Search size={16} />
            <input
              autoFocus
              role="combobox"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls="currency-list"
              aria-activedescendant={options[index] ? 'currency-' + index : undefined}
              aria-label="Find currency"
              placeholder="Code or name"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                highlight(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (options[index]) choose(options[index]);
                }
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  highlight((n) =>
                    Math.max(0, Math.min(options.length - 1, n + (e.key === 'ArrowDown' ? 1 : -1))),
                  );
                }
              }}
            />
          </label>
          <div ref={list} id="currency-list" role="listbox" aria-label="Currencies">
            {options.map((c, i) => (
              <div
                role="option"
                aria-selected={c === data.currency}
                id={'currency-' + i}
                className={index === i ? 'pointed' : ''}
                key={c}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(c)}
              >
                {c}
                {c === data.currency && <Check size={15} />}
              </div>
            ))}
          </div>
          {!options.length && (
            <p role="status" className="hint p-2">
              No matching currency
            </p>
          )}
          <p className="hint p-2">Changing currency relabels amounts. No exchange rate is applied.</p>
        </div>
      )}
    </div>
  );
}
