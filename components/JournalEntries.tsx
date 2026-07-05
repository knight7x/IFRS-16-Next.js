import React from 'react';
import { JournalEntry } from '@/lib/types';
import { formatAccounting, formatDisplayDate, getCurrencySymbol } from '@/lib/formatters';

interface Props {
  entries: JournalEntry[];
  currency: string;
}

export default function JournalEntries({ entries, currency }: Props) {
  const currSym = getCurrencySymbol(currency);

  return (
    <div className="max-h-[520px] overflow-auto border border-slate-200 dark:border-[#343536] rounded-lg shadow-sm">
      <table className="w-full text-sm font-tabular-nums text-right">
        <thead className="bg-[#0B2545] text-white sticky top-0 z-10">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider w-[15%]">Date</th>
            <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider w-[45%]">Account</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-[20%]">Debit</th>
            <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider w-[20%]">Credit</th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-[#1A1A1B]">
          {(() => {
            let lastDate = "";
            let lastWasSpacer = true;
            const rows: JSX.Element[] = [];

            entries.forEach((entry, i) => {
              if (entry.isHeader) {
                if (!lastWasSpacer) {
                  rows.push(
                    <tr key={`spacer-${i}`} className="bg-slate-50 dark:bg-[#030303] border-b border-slate-200 dark:border-[#343536]">
                      <td colSpan={4} className="h-4"></td>
                    </tr>
                  );
                  lastWasSpacer = true;
                }
                return;
              }
              
              let displayDate = "";
              if (entry.date) {
                if (!lastWasSpacer && rows.length > 0) {
                  rows.push(
                    <tr key={`spacer-date-${i}`} className="bg-slate-50 dark:bg-[#030303] border-b border-slate-200 dark:border-[#343536]">
                      <td colSpan={4} className="h-4"></td>
                    </tr>
                  );
                }
                lastDate = formatDisplayDate(entry.date);
                displayDate = lastDate;
                lastWasSpacer = false;
              } else if (!entry.isCredit && entry.debit !== null && entry.debit !== undefined) {
                // It's a new debit row (e.g. start of a new pair), so show the rolling date
                displayDate = lastDate;
                lastWasSpacer = false;
              } else {
                lastWasSpacer = false;
              }
              
              rows.push(
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#272729]">
                  <td className="px-4 py-2 text-left font-semibold text-[#0B2545] dark:text-[#D7DADC] whitespace-nowrap">
                    {displayDate}
                  </td>
                  <td className={`px-4 py-2 text-left ${entry.isCredit ? 'pl-9 text-slate-600 dark:text-slate-300' : 'font-medium text-slate-800 dark:text-[#D7DADC]'}`}>
                    {entry.account}
                  </td>
                  <td className="px-4 py-2 text-slate-700 dark:text-slate-300">
                    {entry.debit !== null && entry.debit !== undefined ? formatAccounting(entry.debit, currSym) : ''}
                  </td>
                  <td className="px-4 py-2 text-slate-700 dark:text-slate-300">
                    {entry.credit !== null && entry.credit !== undefined ? formatAccounting(entry.credit, currSym) : ''}
                  </td>
                </tr>
              );
            });
            return rows;
          })()}
        </tbody>
      </table>
    </div>
  );
}
