"use client";

import { useEffect, useState, Fragment } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { getCalculations } from "@/app/actions";
import { scheduleStore } from "@/lib/store";
import { ChevronDown } from "lucide-react";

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
    if (row.inputs && row.inputs.reportingDate) setReportingDate(row.inputs.reportingDate);
    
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

  const { isSignedIn } = useAuth();

  return (
    <div className="relative">
      {!isSignedIn && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-start pt-16 md:justify-center md:pt-0 bg-white/40 dark:bg-black/40 backdrop-blur-[2px] rounded-lg">
          <SignInButton mode="modal">
            <button className="px-6 py-3 bg-[#0B2545] text-white text-sm font-semibold rounded-lg hover:bg-[#134074] transition shadow-md flex items-center gap-2">
              🔒 Sign in to unlock history
            </button>
          </SignInButton>
        </div>
      )}
      <div className={`bg-white dark:bg-[#1A1A1B] p-6 rounded-lg shadow-sm border border-slate-200 dark:border-[#343536] ${!isSignedIn ? 'filter blur-md pointer-events-none select-none' : ''}`}>
        <div className="mb-4">
        <h3 className="text-lg font-bold text-[#0B2545] dark:text-[#D7DADC]">Calculation History</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Showing the last 10 entries</p>
      </div>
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
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#343536]">
              {data.map((row) => (
                <Fragment key={row.id}>
                  <tr className="hover:bg-slate-50 dark:hover:bg-[#272729] cursor-pointer transition-colors" onClick={() => setExpandedRowId(expandedRowId === row.id ? null : row.id)}>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {new Date(row.createdAt).toLocaleString()}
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
                    <td className="px-4 py-3 text-right">
                      <ChevronDown className={`inline-block w-4 h-4 text-slate-400 transition-transform ${expandedRowId === row.id ? 'rotate-180' : ''}`} />
                    </td>
                  </tr>
                  {expandedRowId === row.id && (
                    <tr className="bg-slate-50/50 dark:bg-[#1f1f21] border-b border-slate-200 dark:border-[#343536]">
                      <td colSpan={5} className="p-0">
                        <div className="p-6 border-t border-slate-200 dark:border-[#343536] flex flex-col gap-6">
                          <div>
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">Calculation Details</div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-3 text-sm text-slate-600 dark:text-slate-400">
                               {Object.entries(row.inputs || {}).map(([k, v]) => {
                                 if (k === 'currency') return null; // skip currency as it's a column
                                 if (typeof v === 'number' || typeof v === 'string') {
                                   return (
                                     <div key={k} className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/50 pb-1.5">
                                       <span className="capitalize text-slate-500 dark:text-slate-400">{k.replace(/([A-Z])/g, ' $1')}</span> 
                                       <span className="font-semibold text-[#0B2545] dark:text-slate-200 text-right truncate max-w-[150px]">{String(v)}</span>
                                     </div>
                                   );
                                 }
                                 return null;
                               })}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">Actions</div>
                            <div className="flex flex-wrap gap-4">
                              <button onClick={() => handleAction(row, 'recalculate')} className="flex-1 px-4 py-2 text-sm bg-[#134074] dark:bg-sky-600 text-white rounded-md hover:bg-[#0B2545] dark:hover:bg-sky-500 transition-colors shadow-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap">
                                🔄 Load Calculation
                              </button>
                              <button onClick={() => handleAction(row, 'excel')} className="flex-1 px-4 py-2 text-sm bg-white dark:bg-[#272729] border border-slate-300 dark:border-[#424445] text-slate-700 dark:text-slate-300 rounded-md hover:bg-slate-50 dark:hover:bg-[#343536] transition-colors shadow-sm flex items-center justify-center gap-2 font-medium whitespace-nowrap">
                                📊 Download Excel Schedule
                              </button>
                              <button onClick={() => handleAction(row, 'disclosures')} className="flex-1 px-4 py-2 text-sm bg-white dark:bg-[#272729] border border-slate-300 dark:border-[#424445] text-slate-700 dark:text-slate-300 rounded-md hover:bg-slate-50 dark:hover:bg-[#343536] transition-colors shadow-sm flex items-center justify-center gap-2 font-medium whitespace-nowrap">
                                🖨️ Generate Disclosures
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    </div>
  );
}
