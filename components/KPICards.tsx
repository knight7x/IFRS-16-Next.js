import React from 'react';
import { formatAccounting, getCurrencySymbol } from '@/lib/formatters';

interface Props {
  kpis: { [key: string]: string | number };
  currency: string;
}

export default function KPICards({ kpis, currency }: Props) {
  const currSym = getCurrencySymbol(currency);
  
  const formattedKpis = Object.entries(kpis).map(([key, val]) => {
    // If it's a number, format it. If it's a string, leave as is.
    const formattedVal = typeof val === 'number' ? formatAccounting(val, currSym) : val;
    
    // Create a human readable label based on the key
    const labelMap: Record<string, string> = {
      initialLiability: 'Initial Lease Liability',
      initialROU: 'Initial ROU Asset',
      totalPayments: 'Total Lease Payments',
      totalInterest: 'Total Interest Expense',
      exemptExpense: 'Total Rent Expense',
      consideration: 'Consideration Received',
      rouRecognized: 'ROU Asset Recognized',
      leaseLiability: 'Lease Liability',
      profitLoss: 'Profit/(Loss) on Disposal',
      financialLiability: 'Financial Liability'
    };
    
    const label = labelMap[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
    
    return { label, value: formattedVal };
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {formattedKpis.map((kpi, idx) => (
        <div key={idx} className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] border-t-4 border-t-[#0B2545] dark:border-t-sky-400 rounded-xl p-6 shadow-sm min-w-0 overflow-hidden">
          <div className="text-[13px] text-slate-500 dark:text-slate-400 font-semibold mb-2 uppercase tracking-wide">
            {kpi.label}
          </div>
          <div 
            className="text-lg md:text-xl lg:text-2xl font-bold text-[#0B2545] dark:text-[#D7DADC] font-mono break-words whitespace-normal min-w-0"
            style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
          >
            {kpi.value}
          </div>
        </div>
      ))}
    </div>
  );
}
