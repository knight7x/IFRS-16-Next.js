import React from 'react';
import { formatAccounting, getCurrencySymbol } from '@/lib/formatters';

interface Props {
  kpis: { [key: string]: string | number };
  currency: string;
}

export default function KPICards({ kpis, currency }: Props) {
  const currSym = getCurrencySymbol(currency);
  
  const formattedKpis = (() => {
    if ('label1' in kpis) {
      const cleanVal = (val: string | number) => {
        if (typeof val === 'number') {
          return formatAccounting(val, currSym);
        }
        let str = String(val);
        if (currency) {
          const escapedCurrency = currency.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
          const regex = new RegExp(escapedCurrency, 'g');
          str = str.replace(regex, currSym);
          
          const normalizedCurrency = currency.replace('—', '-').replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
          const regexNorm = new RegExp(normalizedCurrency, 'g');
          str = str.replace(regexNorm, currSym);
        }
        
        str = str.replace(/^[A-Z]{3}\s*[-—]\s*/g, currSym + ' ');
        str = str.replace(/^[A-Z]{3}\s+/g, currSym + ' ');
        return str;
      };

      return [
        { label: kpis.label1 ? String(kpis.label1).toUpperCase() : 'NET INVESTMENT IN LEASE', value: cleanVal(kpis.val1) },
        { label: kpis.label2 ? String(kpis.label2).toUpperCase() : 'UNEARNED FINANCE INCOME', value: cleanVal(kpis.val2) },
        { label: kpis.label3 ? String(kpis.label3).toUpperCase() : 'GROSS INVESTMENT', value: cleanVal(kpis.val3) },
        { label: kpis.label4 ? String(kpis.label4).replace(/\s*\(GRV\s*\+\s*UGRV\)\s*/i, '').toUpperCase() : 'PV OF RESIDUAL VALUE', value: cleanVal(kpis.val4) }
      ];
    }

    return Object.entries(kpis).map(([key, val]) => {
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
  })();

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
