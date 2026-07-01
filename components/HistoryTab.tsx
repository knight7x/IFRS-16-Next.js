"use client";

import { useEffect, useState } from "react";
import { getCalculations } from "@/app/actions";
import { scheduleStore } from "@/lib/store";

interface Props {
  setActiveTab: (tab: any) => void;
  setEntityName: (name: string) => void;
  setReportingDate: (date: string) => void;
  setCurrency: (curr: string) => void;
}

export default function HistoryTab({ setActiveTab, setEntityName, setReportingDate, setCurrency }: Props) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRowId, setExpandedRowId] = useState<number | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const result = await getCalculations();
        setData(result);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleAction = (row: any, action: 'recalculate' | 'excel' | 'disclosures') => {
    // Populate form data
    if (row.entityName) setEntityName(row.entityName);
    if (row.currency) setCurrency(row.currency);
    
    // Setup inputs and results in session storage and store
    sessionStorage.setItem(`${row.calcType}-inputs`, JSON.stringify(row.inputs));
    sessionStorage.setItem(`${row.calcType}-result`, JSON.stringify(row.results));
    
    scheduleStore.lastCalcMode = row.calcType;
    if (row.calcType === 'lessee') scheduleStore.lesseeData = row.results;
    if (row.calcType === 'lessor') scheduleStore.lessorData = row.results;
    if (row.calcType === 'saleandleaseback') scheduleStore.slbData = row.results;
    scheduleStore.globalEntityName = row.entityName || "Company Limited";
    
    if (action === 'excel') {
      sessionStorage.setItem('auto-download-excel', 'true');
      setActiveTab(row.calcType);
    } else if (action === 'disclosures') {
      sessionStorage.setItem('auto-print-disclosures', 'true');
      setActiveTab('disclosures');
    } else if (action === 'recalculate') {
      setActiveTab(row.calcType);
    }
  };

  return (
    <div className="bg-white dark:bg-[#1A1A1B] p-6 rounded-lg shadow-sm border border-slate-200 dark:border-[#343536]">
      <h3 className="text-lg font-bold text-[#0B2545] dark:text-[#D7DADC] mb-4">Calculation History</h3>
      {loading ? (
        <p className="text-slate-500">Loading history...</p>
      ) : data.length === 0 ? (
        <p className="text-slate-500">No calculations saved yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-[#272729] text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-[#424445]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entity Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Currency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#343536]">
              {data.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-[#272729] group relative cursor-pointer" onClick={() => setExpandedRowId(expandedRowId === row.id ? null : row.id)}>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {new Date(row.createdAt).toLocaleString()}
                    {expandedRowId === row.id && (
                      <div className="absolute left-4 top-12 mt-2 w-64 bg-white dark:bg-[#272729] border border-slate-200 dark:border-[#343536] rounded-lg shadow-xl z-50 overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <div className="px-4 py-2 bg-slate-50 dark:bg-[#1A1A1B] border-b border-slate-100 dark:border-[#343536] text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Calculation Details
                        </div>
                        <div className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 border-b border-slate-100 dark:border-[#343536] max-h-32 overflow-y-auto space-y-1">
                           {Object.entries(row.inputs || {}).map(([k, v]) => {
                             if (k === 'currency') return null; // skip currency as it's a column
                             if (typeof v === 'number' || typeof v === 'string') {
                               return <div key={k} className="flex justify-between gap-4"><span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span> <span className="font-medium text-slate-800 dark:text-slate-200 text-right truncate">{String(v)}</span></div>;
                             }
                             return null;
                           })}
                        </div>
                        <div className="px-4 py-2 bg-slate-50 dark:bg-[#1A1A1B] border-b border-slate-100 dark:border-[#343536] text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Actions
                        </div>
                        <button onClick={() => handleAction(row, 'excel')} className="px-4 py-3 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#343536] text-slate-700 dark:text-slate-300 transition-colors border-b border-slate-100 dark:border-[#343536]">
                          📊 Download Calculations
                        </button>
                        <button onClick={() => handleAction(row, 'disclosures')} className="px-4 py-3 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#343536] text-slate-700 dark:text-slate-300 transition-colors border-b border-slate-100 dark:border-[#343536]">
                          🖨️ Download Disclosures
                        </button>
                        <button onClick={() => handleAction(row, 'recalculate')} className="px-4 py-3 text-left text-sm hover:bg-slate-50 dark:hover:bg-[#343536] text-[#134074] dark:text-sky-400 font-medium transition-colors">
                          🔄 Recalculate Values
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#0B2545] dark:text-slate-200">
                    {row.entityName || "Company Limited"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 capitalize">
                    {row.calcType}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {row.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
