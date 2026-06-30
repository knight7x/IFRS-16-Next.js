import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check } from 'lucide-react';
import { CURRENCY_LIST } from '@/lib/formatters';

interface CurrencySelectorProps {
  value: string;
  onChange: (value: string) => void;
}

export default function CurrencySelector({ value, onChange }: CurrencySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCurrencies = CURRENCY_LIST.filter(c => 
    c.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative" ref={wrapperRef}>
      <div 
        className="w-full flex items-center justify-between border border-slate-300 dark:border-[#343536] rounded-lg px-3 py-2 text-sm bg-white dark:bg-[#272729] cursor-pointer text-slate-900 dark:text-white"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="truncate">{value || 'Select Currency'}</span>
        <ChevronDown className="w-4 h-4 text-slate-500" />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-[#272729] border border-slate-200 dark:border-[#343536] rounded-lg shadow-xl max-h-64 flex flex-col overflow-hidden">
          <div className="p-2 border-b border-slate-100 dark:border-[#343536] flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search currency..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-transparent border-none focus:outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
              autoFocus
            />
          </div>
          <div className="overflow-y-auto flex-1 p-1">
            {filteredCurrencies.length > 0 ? (
              filteredCurrencies.map(currency => (
                <div
                  key={currency}
                  className={`flex items-center justify-between px-3 py-2 text-sm rounded-md cursor-pointer ${value === currency ? 'bg-[#00C2D4]/10 text-[#00C2D4] dark:bg-sky-400/10 dark:text-sky-400 font-medium' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A1A1B]'}`}
                  onClick={() => {
                    onChange(currency);
                    setIsOpen(false);
                    setSearch('');
                  }}
                >
                  {currency}
                  {value === currency && <Check className="w-4 h-4" />}
                </div>
              ))
            ) : (
              <div className="px-3 py-4 text-sm text-center text-slate-500">
                No currencies found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
