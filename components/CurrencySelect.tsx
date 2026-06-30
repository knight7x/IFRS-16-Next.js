'use client';
import { useState, useRef, useEffect } from 'react';
import { CURRENCY_LIST } from '@/lib/formatters';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function CurrencySelect(
  { value, onChange }: Props
) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && 
          !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handler);
    return () => 
      document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const filtered = CURRENCY_LIST.filter(c =>
    c.toLowerCase()
      .includes(query.toLowerCase())
  );

  const display = CURRENCY_LIST.find(
    c => c === value
  ) ?? value;

  return (
    <div className="relative w-full" ref={ref}>
      
      {/* Trigger */}
      <div
        onClick={() => setOpen(prev => !prev)}
        className="w-full flex items-center 
          justify-between border border-slate-200 dark:border-[#343536] 
          rounded-md px-3 py-2 text-sm bg-white dark:bg-[#1A1A1B] 
          cursor-pointer hover:border-[#134074] dark:border-sky-400 
          focus-within:ring-2 
          focus-within:ring-[#134074]
          transition-all duration-150 select-none">
        <span className="text-slate-700 dark:text-slate-300 truncate 
          flex-1">
          {display}
        </span>
        <svg
          className={`w-4 h-4 text-slate-400 
            ml-2 flex-shrink-0 transition-transform 
            duration-200 
            ${open ? 'rotate-180' : 'rotate-0'}`}
          fill="none" viewBox="0 0 24 24"
          stroke="currentColor">
          <path strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 
          right-0 mt-1 bg-white dark:bg-[#1A1A1B] border 
          border-slate-200 dark:border-[#343536] rounded-lg shadow-xl 
          z-50 overflow-hidden">
          
          {/* Search */}
          <div className="p-2 border-b 
            border-slate-100 dark:border-[#343536] bg-slate-50 dark:bg-[#030303]">
            <input ref={inputRef} type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search currency..." onClick={e => e.stopPropagation()} className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#134074] dark:placeholder-slate-400 dark:bg-[#272729] dark:border-[#343536] dark:text-white"
            />
          </div>

          {/* List */}
          <ul className="max-h-52 overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-sm 
                text-slate-400 text-center">
                No currency found
              </li>
            ) : (
              filtered.map(c => (
                <li
                  key={c}
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`flex items-center 
                    gap-2 px-3 py-2 text-sm 
                    cursor-pointer transition-colors 
                    duration-100
                    ${value === c
                      ? 'bg-[#134074] text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#272729]'
                    }`}>
                  <span className="font-semibold 
                    w-10 flex-shrink-0 text-xs">
                    {c.split('—')[0]?.trim()}
                  </span>
                  <span className="truncate 
                    text-xs opacity-80">
                    {c.split('—')[1]?.trim()}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
