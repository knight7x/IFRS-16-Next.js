'use client';
import { useState, useEffect } from 'react';
import { SLBInputs, SLBResult } from '@/lib/types';
import { calculateSaleAndLeaseback } from '@/lib/ifrs16Math';
import { formatAccounting, getCurrencySymbol, formatDisplayDate, CURRENCY_LIST } from '@/lib/formatters';
import AmortizationTable from './AmortizationTable';
import JournalEntries from './JournalEntries';
import KPICards from './KPICards';
import CurrencySelector from './CurrencySelector';
import * as XLSX from 'xlsx';
import React from 'react';
import { useAuth, useClerk, useUser, SignInButton } from '@clerk/nextjs';
import { saveCalculation } from '@/app/actions';

import { scheduleStore } from '@/lib/store';

interface Props {
  entityName: string;
  setEntityName: (v: string) => void;
  reportingDate: string;
  setReportingDate: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
  onClearAll?: () => void;
}

export default function SaleAndLeaseback({ entityName, setEntityName, reportingDate, setReportingDate, currency, setCurrency, onClearAll }: Props) {
  const { isSignedIn, isLoaded } = useUser();
  const auth = useAuth();
  const clerk = useClerk();
  const [inputs, setInputs] = useState<SLBInputs>({
    nbv: 0,
    salePrice: 0,
    fairValue: 0,
    marketIbr: 0,
    transDate: '',
    term: 0,
    payment: 0,
    frequency: 'Monthly',
    timing: 'advance',
    implicitRate: 0
  });

  const [result, setResult] = useState<SLBResult | null>(null);
  const [activeTab, setActiveTab] = useState<'liability' | 'rou' | 'journal'>('liability');

  const [displayValues, setDisplayValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const savedInputs = sessionStorage.getItem('slb-inputs');
    const savedResult = sessionStorage.getItem('slb-result');

    if (savedInputs) {
      try {
        setInputs(JSON.parse(savedInputs));
      } catch (e) {
        console.error('Failed to restore inputs', e);
      }
    }

    if (savedResult) {
      try {
        setResult(JSON.parse(savedResult));
      } catch (e) {
        console.error('Failed to restore result', e);
      }
    }
  }, []);

  useEffect(() => {
    sessionStorage.setItem('slb-inputs', JSON.stringify(inputs));
  }, [inputs]);

  const handleNumericChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const val = e.target.value;
    setDisplayValues(prev => ({...prev, [field]: val}));
    const num = parseFloat(val.replace(/,/g, '')) || 0;
    setInputs(prev => ({...prev, [field]: num}));
  };

  const handleNumericBlur = (e: React.FocusEvent<HTMLInputElement>, field: string, val: number) => {
    if (!val) return;
    setDisplayValues(prev => ({...prev, [field]: val.toLocaleString('en-US', {maximumFractionDigits: 2})}));
  };

  const handleNumericFocus = (e: React.FocusEvent<HTMLInputElement>, field: string, val: number) => {
    if (!val) return;
    setDisplayValues(prev => ({...prev, [field]: val.toString()}));
  };

  useEffect(() => {
    if (result && sessionStorage.getItem('auto-download-excel') === 'true') {
      sessionStorage.removeItem('auto-download-excel');
      exportToExcel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const handleCalculate = () => {
    const output = calculateSaleAndLeaseback({...inputs, currency});
    
    // Save to global store for Disclosures tab
    scheduleStore.lastCalcMode = 'saleandleaseback';
    scheduleStore.slbData = output;
    scheduleStore.globalEntityName = entityName || 'Company Limited';
    scheduleStore.globalReportingDate = reportingDate;

    setResult(output);
    sessionStorage.setItem('slb-result', JSON.stringify(output));
    
    saveCalculation({
      entityName: entityName || 'Company Limited',
      calcType: 'saleandleaseback',
      currency,
      inputs: { ...inputs, reportingDate },
      results: output,
    }).catch(console.error);

    setActiveTab('liability');
  };
  
  const handleClear = () => {
      setInputs({
        nbv: 0,
        salePrice: 0,
        fairValue: 0,
        marketIbr: 0,
        transDate: '',
        term: 0,
        payment: 0,
        frequency: 'Monthly',
        timing: 'advance',
        implicitRate: 0
      });
      setResult(null);
      sessionStorage.removeItem('slb-inputs');
      sessionStorage.removeItem('slb-result');
  };

  function exportToExcel() {
    if (!auth.isSignedIn) {
      clerk.openSignIn();
      return;
    }

  const moneyCell = (value: number) => ({ v: value, t: 'n', z: '#,##0.00' });
  const textCell = (value: string) => ({ v: value, t: 's' });
  const headerCell = (value: string) => ({ v: value, t: 's', s: { font: { bold: true } } });

  function autoFitColumns(ws: XLSX.WorkSheet, data: (any)[][]): void {
    const colWidths: number[] = [];
    data.forEach(row => {
      row.forEach((cell, colIdx) => {
        const cellStr = cell && cell.v != null ? String(cell.v) : String(cell);
        const len = cellStr.length;
        if (!colWidths[colIdx] || len > colWidths[colIdx]) colWidths[colIdx] = len;
      });
    });
    ws['!cols'] = colWidths.map(w => ({ wch: Math.min(Math.max(w + 3, 10), 40) }));
  }

    if (!result) return;
    let wb = XLSX.utils.book_new();

    const aoaLiab: any[][] = [["Date", "Period", "Opening Balance", "Interest Expense", "Lease Payment", "Closing Balance"]];
    result.liabilityRows.forEach(r => {
        aoaLiab.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.openingBalance ?? r.opening ?? 0), moneyCell(r.interest ?? 0), moneyCell(r.payment ?? 0), moneyCell(r.closingBalance ?? r.closing ?? 0)]);
    });
    const wsLiab = XLSX.utils.aoa_to_sheet(aoaLiab);
    autoFitColumns(wsLiab, aoaLiab);
    XLSX.utils.book_append_sheet(wb, wsLiab, 'SLB Liability');

    const aoaRou: any[][] = [["Date", "Period", "Opening ROU Asset", "Depreciation", "Closing ROU Asset"]];
    result.rouRows.forEach(r => {
        aoaRou.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening ?? 0), moneyCell(r.depreciation ?? 0), moneyCell(r.closing ?? 0)]);
    });
    const wsRou = XLSX.utils.aoa_to_sheet(aoaRou);
    autoFitColumns(wsRou, aoaRou);
    XLSX.utils.book_append_sheet(wb, wsRou, 'SLB ROU Asset');

    const aoaJ: any[][] = [["Date", "Account", "Debit", "Credit"]];
    let lastDate = "";
    result.journalEntries.forEach(entry => {
        if (entry.isHeader) {
            if (aoaJ.length > 1 && aoaJ[aoaJ.length - 1].length > 0) {
                aoaJ.push([]);
            }
        } else {
            let displayDate = "";
            if (entry.date) {
                if (aoaJ.length > 1 && aoaJ[aoaJ.length - 1].length > 0) {
                    aoaJ.push([]);
                }
                lastDate = formatDisplayDate(entry.date);
                displayDate = lastDate;
            } else if (!entry.isCredit && entry.debit !== null && entry.debit !== undefined) {
                displayDate = lastDate;
            }
            aoaJ.push([
                textCell(displayDate), 
                textCell(entry.account), 
                entry.debit !== null && entry.debit !== undefined ? moneyCell(entry.debit) : textCell(""), 
                entry.credit !== null && entry.credit !== undefined ? moneyCell(entry.credit) : textCell("")
            ]);
        }
    });
    const wsJ = XLSX.utils.aoa_to_sheet(aoaJ);
    autoFitColumns(wsJ, aoaJ);
    XLSX.utils.book_append_sheet(wb, wsJ, 'SLB Journal Entries');
    
    XLSX.writeFile(wb, 'IFRS_16_SLB_Schedule.xlsx');
  };

  const currSym = getCurrencySymbol(currency);

  return (
    <div className="space-y-6">
        <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">Entity Name</label>
              <input type="text" value={entityName} onChange={(e) => setEntityName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" placeholder="Enter entity name" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300">Reporting Date</label>
                {onClearAll && (
                  <button onClick={onClearAll} className="text-[11px] font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 flex items-center gap-1 transition-colors uppercase tracking-wider">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                    Clear All Values
                  </button>
                )}
              </div>
              <input type="date" value={reportingDate} onChange={(e) => setReportingDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]" />
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
                    <span>🏷️</span> Asset & Sale Details
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">NBV of Asset at Sale Date</label>
                        <input type="text" value={displayValues.nbv ?? (inputs.nbv || '')} onChange={(e) => handleNumericChange(e, 'nbv')} onFocus={(e) => handleNumericFocus(e, 'nbv', inputs.nbv)} onBlur={(e) => handleNumericBlur(e, 'nbv', inputs.nbv)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Sale Price / Consideration</label>
                        <input type="text" value={displayValues.salePrice ?? (inputs.salePrice || '')} onChange={(e) => handleNumericChange(e, 'salePrice')} onFocus={(e) => handleNumericFocus(e, 'salePrice', inputs.salePrice)} onBlur={(e) => handleNumericBlur(e, 'salePrice', inputs.salePrice)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Fair Value of Asset</label>
                        <input type="text" value={displayValues.fairValue ?? (inputs.fairValue || '')} onChange={(e) => handleNumericChange(e, 'fairValue')} onFocus={(e) => handleNumericFocus(e, 'fairValue', inputs.fairValue)} onBlur={(e) => handleNumericBlur(e, 'fairValue', inputs.fairValue)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Market IBR (%)</label>
                        <input type="text" value={displayValues.marketIbr ?? (inputs.marketIbr || '')} onChange={(e) => handleNumericChange(e, 'marketIbr')} onFocus={(e) => handleNumericFocus(e, 'marketIbr', inputs.marketIbr)} onBlur={(e) => handleNumericBlur(e, 'marketIbr', inputs.marketIbr)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-4">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Transaction Date</label>
                        <input type="date" value={inputs.transDate} onChange={(e) => setInputs(prev => ({...prev, transDate: e.target.value}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]" />
                    </div>
                </div>
            </div>
            
            <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
                    <span>📑</span> Leaseback Terms
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Leaseback Term (Years)</label>
                        <input type="text" value={displayValues.term ?? (inputs.term || '')} onChange={(e) => handleNumericChange(e, 'term')} onFocus={(e) => handleNumericFocus(e, 'term', inputs.term)} onBlur={(e) => handleNumericBlur(e, 'term', inputs.term)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Payment Amount</label>
                        <input type="text" value={displayValues.payment ?? (inputs.payment || '')} onChange={(e) => handleNumericChange(e, 'payment')} onFocus={(e) => handleNumericFocus(e, 'payment', inputs.payment)} onBlur={(e) => handleNumericBlur(e, 'payment', inputs.payment)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Frequency</label>
                        <select value={inputs.frequency} onChange={(e) => setInputs(prev => ({...prev, frequency: e.target.value as any}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white">
                            <option value="Monthly">Monthly</option>
                            <option value="Quarterly">Quarterly</option>
                            <option value="Annually">Annually</option>
                        </select>
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Timing</label>
                        <div className="flex rounded-lg overflow-hidden border border-slate-300 dark:border-[#343536]">
                            <button type="button" onClick={() => setInputs(prev => ({...prev, timing: 'advance'}))} className={`flex-1 py-2 text-sm font-medium ${inputs.timing === 'advance' ? 'bg-[#0B2545] text-white' : 'bg-white dark:bg-[#1A1A1B] text-slate-600 dark:text-slate-300'}`}>Advance</button>
                            <button type="button" onClick={() => setInputs(prev => ({...prev, timing: 'arrears'}))} className={`flex-1 py-2 text-sm font-medium border-l border-slate-300 dark:border-[#343536] ${inputs.timing === 'arrears' ? 'bg-[#0B2545] text-white' : 'bg-white dark:bg-[#1A1A1B] text-slate-600 dark:text-slate-300'}`}>Arrears</button>
                        </div>
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Implicit Rate in Lease (%)</label>
                        <input type="text" value={displayValues.implicitRate ?? (inputs.implicitRate || '')} onChange={(e) => handleNumericChange(e, 'implicitRate')} onFocus={(e) => handleNumericFocus(e, 'implicitRate', inputs.implicitRate)} onBlur={(e) => handleNumericBlur(e, 'implicitRate', inputs.implicitRate)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                    <div className="flex flex-col justify-end gap-1 col-span-2 relative">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Currency</label>
                        <CurrencySelector value={currency} onChange={setCurrency} />
                    </div>
                </div>
            </div>
        </div>

      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-5 shadow-sm flex items-center justify-between">
         <div>
            <h4 className="font-bold text-[#0B2545] dark:text-[#D7DADC] text-sm">Execute Sale & Leaseback Assessment</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Calculates gain/loss on disposal and rights retained</p>
         </div>
         <div className="flex gap-3">
             <button onClick={handleCalculate} className="bg-[#0B2545] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#134074] transition shadow-md">
                Calculate Sale & Leaseback
             </button>
         </div>
      </div>

      {result && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className={`p-4 rounded-md mb-6 font-semibold text-center border ${
              result.classification === 'FAIR' ? 'bg-green-50 text-green-800 border-green-200' :
              result.classification === 'ABOVE' ? 'bg-amber-50 text-amber-800 border-amber-200' :
              'bg-blue-50 text-blue-800 border-blue-200'
          }`}>
              {result.classification === 'FAIR' ? 'FAIR MARKET TERMS' :
               result.classification === 'ABOVE' ? `ABOVE MARKET TERMS — Additional financing of ${formatAccounting(result.financialLiability, currSym)} recognized as Financial Liability` :
               `BELOW MARKET TERMS — Below-market element treated as lease prepayment`}
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              {Object.entries({
                  consideration: result.salePrice,
                  rouRecognized: result.ROUAsset,
                  leaseLiability: result.PV,
                  profitLoss: result.profitLoss,
                  ...(result.classification === 'ABOVE' ? { financialLiability: result.financialLiability } : {})
              }).map(([key, val]) => (
                  <div key={key} className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] border-t-4 border-t-[#0B2545] dark:border-t-sky-400 rounded-xl p-6 shadow-sm min-w-0 overflow-hidden">
                    <div className="text-[13px] text-slate-500 dark:text-slate-400 font-semibold mb-2 uppercase tracking-wide">
                        {key === 'consideration' ? 'Consideration Received' :
                         key === 'rouRecognized' ? 'ROU Asset Recognized' :
                         key === 'leaseLiability' ? 'Lease Liability' :
                         key === 'profitLoss' ? 'Profit/(Loss) on Disposal' :
                         'Financial Liability'}
                    </div>
                    <div 
                      className="text-lg md:text-xl lg:text-2xl font-bold text-[#0B2545] dark:text-[#D7DADC] font-mono break-words whitespace-normal min-w-0"
                      style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
                    >
                        {formatAccounting(val, currSym)}
                    </div>
                  </div>
              ))}
          </div>
          
          <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl shadow-sm overflow-hidden mb-8">
            <nav className="flex bg-white dark:bg-[#1A1A1B] border-b border-slate-200 dark:border-[#343536] shadow-sm px-6">
              <button onClick={() => setActiveTab('liability')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'liability' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Post-Transaction Liability Schedule</button>
              <button onClick={() => setActiveTab('rou')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'rou' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>ROU Asset Schedule</button>
              <button onClick={() => setActiveTab('journal')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'journal' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Journal Entries</button>
            </nav>
            
            <div className="p-6">
              {activeTab === 'liability' && <AmortizationTable rows={result.liabilityRows} currency={currency} />}
              {activeTab === 'rou' && (
                  <div className="max-h-[520px] overflow-auto border border-slate-200 dark:border-[#343536] rounded-lg shadow-sm">
                      <table className="w-full text-sm font-tabular-nums text-right">
                          <thead className="bg-[#0B2545] text-white sticky top-0 z-10">
                              <tr>
                                  <th className="px-4 py-3 text-left">Date</th>
                                  <th className="px-4 py-3">Period</th>
                                  <th className="px-4 py-3">Opening ROU Asset</th>
                                  <th className="px-4 py-3">Depreciation</th>
                                  <th className="px-4 py-3">Closing ROU Asset</th>
                              </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-[#1A1A1B]">
                              {result.rouRows.map((r, i) => (
                                  <tr key={i} className="border-b border-slate-100 dark:border-[#343536]">
                                      <td className="px-4 py-3 text-left font-semibold">{formatDisplayDate(r.date)}</td>
                                      <td className="px-4 py-3">{r.period}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.opening, currSym)}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.depreciation, currSym)}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.closing, currSym)}</td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              )}
              {activeTab === 'journal' && <JournalEntries entries={result.journalEntries} currency={currency} />}
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-[#0B2545] to-[#134074] text-white rounded-xl p-6 flex items-center justify-between shadow-lg">
             <div>
                <h3 className="font-bold text-white">Export Audit Workpaper</h3>
                <p className="text-sm text-slate-200 mt-1">Download full multi-tab Excel schedule with formulas and ledgers</p>
             </div>
             {isLoaded && isSignedIn ? (
               <button onClick={exportToExcel} className="bg-white dark:bg-[#1A1A1B] text-[#0B2545] dark:text-[#D7DADC] font-bold px-6 py-3 rounded-lg hover:bg-slate-50 dark:hover:bg-[#272729] transition shadow-md">
                  📥 Download Audit-Ready Excel
               </button>
             ) : (
               <SignInButton mode="modal">
                 <button className="bg-white dark:bg-[#1A1A1B] text-[#0B2545] dark:text-[#D7DADC] font-bold px-6 py-3 rounded-lg hover:bg-slate-50 dark:hover:bg-[#272729] transition shadow-md flex items-center gap-2">
                   🔒 Sign in to Export
                 </button>
               </SignInButton>
             )}
          </div>
        </div>
      )}
    </div>
  );
}
