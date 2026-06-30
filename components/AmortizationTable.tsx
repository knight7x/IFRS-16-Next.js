import React from 'react';
import { AmortizationRow } from '@/lib/types';
import { formatAccounting, formatDisplayDate, getCurrencySymbol } from '@/lib/formatters';

interface Props {
  rows: AmortizationRow[];
  currency: string;
  modDate?: string;
  type?: 'liability' | 'lessor';
}

export default function AmortizationTable({ rows, currency, modDate, type = 'liability' }: Props) {
  const currSym = getCurrencySymbol(currency);

  return (
    <div className="max-h-[520px] overflow-y-auto border border-slate-200 dark:border-[#343536] rounded-lg shadow-sm">
      <table className="w-full text-sm font-tabular-nums text-right">
        <thead className="bg-[#0B2545] text-white sticky top-0 z-10">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider">Date</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Period</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Opening Balance</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">
              {type === 'lessor' ? 'Interest Income' : 'Interest Expense'}
            </th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Lease Payment</th>
            {type === 'lessor' && (
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Principal Recovery</th>
            )}
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider">Closing Balance</th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-[#1A1A1B] divide-y divide-slate-100">
          {rows.map((row, i) => {
            const isModRow = modDate && row.date === modDate;
            
            return (
              <React.Fragment key={i}>
                {isModRow && (
                  <tr>
                    <td colSpan={type === 'lessor' ? 7 : 6} className="text-center font-semibold text-[#134074] dark:text-sky-400 bg-slate-100 dark:bg-slate-700 py-3 border-y-2 border-slate-300 dark:border-[#343536]">
                      --- Lease Modified: {formatDisplayDate(modDate)} ---
                    </td>
                  </tr>
                )}
                <tr className={i % 2 === 0 ? 'bg-white dark:bg-[#1A1A1B] hover:bg-slate-50 dark:hover:bg-[#272729]' : 'bg-slate-50 dark:bg-[#030303] hover:bg-slate-100 dark:hover:bg-[#272729]'}>
                  <td className="px-4 py-3 text-left font-semibold text-slate-700 dark:text-slate-300">{formatDisplayDate(row.date)}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.period}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{formatAccounting(row.openingBalance ?? row.opening, currSym)}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{formatAccounting(row.interest, currSym)}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{formatAccounting(row.payment, currSym)}</td>
                  {type === 'lessor' && (
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{formatAccounting(row.principal, currSym)}</td>
                  )}
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{formatAccounting(row.closingBalance ?? row.closing, currSym)}</td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
