'use client';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { CURRENCY_LIST, getCurrencySymbol } from '@/lib/formatters';
import { useFormData } from './Fields';

export default function CurrencySelector() {
  const { data, set } = useFormData();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const options = CURRENCY_LIST.filter((c) => c.toLowerCase().includes(query.trim().toLowerCase()));
  const code = data.currency.slice(0, 3);
  const symbol = getCurrencySymbol(data.currency);
  const choose = (value: string) => {
    set('currency', value);
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <div
      ref={wrap}
      className="relative field"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <label htmlFor="currency">Currency</label>
      <button
        id="currency"
        ref={trigger}
        type="button"
        className="currency-button"
        aria-expanded={open}
        onClick={() => {
          setQuery('');
          setOpen(!open);
        }}
      >
        <span title={data.currency}>
          {code}
          {symbol !== code ? ' · ' + symbol : ''}
        </span>
        <ChevronDown size={16} className="muted shrink-0" />
      </button>
      {open && (
        <div className="panel absolute z-30 top-full mt-1 left-0 w-full shadow-lg p-2">
          <div className="flex items-center gap-2">
            <Search size={17} />
            <input
              autoFocus
              aria-label="Find currency"
              placeholder="Code or name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (options[0]) choose(options[0]);
                }
              }}
            />
          </div>
          <div className="max-h-56 overflow-y-auto mt-2">
            {!options.length && <p className="hint p-2">No matching currency</p>}
            {options.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => choose(c)}
                className="text-left flex items-center gap-1 w-full hover:bg-slate-100 dark:hover:bg-slate-800 p-2 text-sm rounded-md"
              >
                {c}
                {c === data.currency && <Check size={15} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
