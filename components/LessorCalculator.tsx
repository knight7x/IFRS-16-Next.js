'use client';
import { useState, useEffect } from 'react';
import { LessorInputs, LessorResult } from '@/lib/types';
import { calculateLessor } from '@/lib/ifrs16Math';
import { formatAccounting, getCurrencySymbol, formatDisplayDate, CURRENCY_LIST } from '@/lib/formatters';
import AmortizationTable from './AmortizationTable';
import JournalEntries from './JournalEntries';
import KPICards from './KPICards';
import CurrencySelector from './CurrencySelector';
import * as XLSX from 'xlsx';
import React from 'react';
import { useUser, SignInButton } from '@clerk/nextjs';

import { scheduleStore } from '@/lib/store';

interface Props {
  entityName: string;
  setEntityName: (v: string) => void;
  reportingDate: string;
  setReportingDate: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
}

export default function LessorCalculator({ entityName, setEntityName, reportingDate, setReportingDate, currency, setCurrency }: Props) {
  const { isSignedIn, isLoaded } = useUser();
  const [inputs, setInputs] = useState<LessorInputs>({
    classification: 'finance',
    lessorType: 'financier',
    term: 0,
    paymentAmount: 0,
    frequency: 'Monthly',
    timing: 'advance',
    commencementDate: '',
    implicitRate: 0,
    fairValue: 0,
    grv: 0,
    urv: 0,
    idc: 0,
    dealerCost: 0,
    marketRate: 0,
    assetCost: 0,
    usefulLife: 0,
    residualValue: 0,
    operatingIdc: 0,
    fvLand: 0,
    fvBuilding: 0
  });

  const [result, setResult] = useState<LessorResult | null>(null);
  const [activeTab, setActiveTab] = useState<'receivable' | 'depreciation' | 'journal'>('receivable');

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const handleSaveToDb = async () => {
    if (!result) return;
    const defaultName = `Lessor - ${entityName || 'Company Limited'} - ${reportingDate ? formatDisplayDate(reportingDate) : new Date().toLocaleDateString()}`;
    const name = prompt('Enter a name for this saved workpaper:', defaultName);
    if (name === null) return; // user cancelled
    const finalName = name.trim() || defaultName;

    setSaveStatus('saving');
    try {
      const res = await fetch('/api/schedules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: finalName,
          calcType: 'lessor',
          inputs: { ...inputs, entityName, reportingDate, currency },
          result,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to save to database');
      }

      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }
  };

  const [displayValues, setDisplayValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const savedInputs = sessionStorage.getItem('lessor-inputs');
    const savedResult = sessionStorage.getItem('lessor-result');

    if (savedInputs) {
      try {
        const parsed = JSON.parse(savedInputs);
        setTimeout(() => {
          setInputs(parsed);
        }, 0);
      } catch (e) {
        console.error('Failed to restore inputs', e);
      }
    }

    if (savedResult) {
      try {
        const parsed = JSON.parse(savedResult);
        setTimeout(() => {
          setResult(parsed);
        }, 0);
      } catch (e) {
        console.error('Failed to restore result', e);
      }
    }
  }, []);

  useEffect(() => {
    sessionStorage.setItem('lessor-inputs', JSON.stringify(inputs));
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

  const handleCalculate = () => {
    const output = calculateLessor({...inputs, currency});
    
    // Save to global store for Disclosures tab
    scheduleStore.lastCalcMode = 'lessor';
    scheduleStore.lessorData = output;
    scheduleStore.globalEntityName = entityName || 'Company Limited';
    scheduleStore.globalReportingDate = reportingDate;

    setResult(output);
    sessionStorage.setItem('lessor-result', JSON.stringify(output));
    setActiveTab('receivable');
  };

  const exportToExcel = () => {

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

    if (result.classification === 'operating') {
        const aoaOp: any[][] = [["Date", "Period", "Opening Balance", "Rental Income Recognized", "Cash Received", "Net Accrued / Deferred", "Closing Balance"]];
        result.lessorRows.forEach(r => {
            aoaOp.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening ?? 0), moneyCell(r.income ?? 0), moneyCell(r.cash ?? 0), moneyCell(r.netChange ?? 0), moneyCell(r.closing ?? 0)]);
        });
        const wsOp = XLSX.utils.aoa_to_sheet(aoaOp);
    autoFitColumns(wsOp, aoaOp);
    XLSX.utils.book_append_sheet(wb, wsOp, 'Operating Income Schedule');

        const aoaDep: any[][] = [["Date", "Period", "Opening Asset Value", "Depreciation Charge", "Closing Asset Value"]];
        result.depRows?.forEach(r => {
            aoaDep.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening ?? 0), moneyCell(r.depreciation ?? 0), moneyCell(r.closing ?? 0)]);
        });
        const wsDep = XLSX.utils.aoa_to_sheet(aoaDep);
    autoFitColumns(wsDep, aoaDep);
    XLSX.utils.book_append_sheet(wb, wsDep, 'Asset Depreciation');
    } else {
        const aoaFin: any[][] = [["Date", "Period", "Opening Balance", "Interest Income", "Lease Payment", "Principal Recovery", "Closing Balance"]];
        result.lessorRows.forEach(r => {
            aoaFin.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening ?? 0), moneyCell(r.interest ?? 0), moneyCell(r.payment ?? 0), moneyCell(r.principal ?? 0), moneyCell(r.closing ?? 0)]);
        });
        const wsFin = XLSX.utils.aoa_to_sheet(aoaFin);
    autoFitColumns(wsFin, aoaFin);
    XLSX.utils.book_append_sheet(wb, wsFin, 'Receivable Schedule');
    }

    const aoaJ: any[][] = [["Date", "Account", "Debit", "Credit"]];
    result.journalEntries.forEach(entry => {
        if (entry.isHeader) aoaJ.push([]);
        else aoaJ.push([textCell(entry.date ? formatDisplayDate(entry.date) : ""), textCell(entry.account), moneyCell(entry.debit ?? 0), moneyCell(entry.credit ?? 0)]);
    });
    const wsJ = XLSX.utils.aoa_to_sheet(aoaJ);
    autoFitColumns(wsJ, aoaJ);
    XLSX.utils.book_append_sheet(wb, wsJ, 'Lessor Journal Entries');
    
    XLSX.writeFile(wb, 'IFRS_16_Lessor_Schedule.xlsx');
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
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">Reporting Date</label>
          <input type="date" value={reportingDate} onChange={(e) => setReportingDate(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]" />
        </div>
      </div>

      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-4 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>🏷️</span> Lessor Classification
         </h3>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">Classification</label>
              <select value={inputs.classification} onChange={(e) => setInputs(prev => ({...prev, classification: e.target.value as any}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white">
                <option value="finance">Finance Lease</option>
                <option value="operating">Operating Lease</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">Lessor Type</label>
              <select value={inputs.lessorType} onChange={(e) => setInputs(prev => ({...prev, lessorType: e.target.value as any}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white">
                <option value="financier">Financial Institution / Bank</option>
                <option value="dealer">Manufacturer / Dealer</option>
              </select>
            </div>
         </div>
      </div>

      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>📑</span> Core Terms
         </h3>
         <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Lease Term (Years)</label>
              <input type="text" value={displayValues.term ?? (inputs.term || '')} onChange={(e) => handleNumericChange(e, 'term')} onFocus={(e) => handleNumericFocus(e, 'term', inputs.term)} onBlur={(e) => handleNumericBlur(e, 'term', inputs.term)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Payment Amount</label>
              <input type="text" value={displayValues.paymentAmount ?? (inputs.paymentAmount || '')} onChange={(e) => handleNumericChange(e, 'paymentAmount')} onFocus={(e) => handleNumericFocus(e, 'paymentAmount', inputs.paymentAmount)} onBlur={(e) => handleNumericBlur(e, 'paymentAmount', inputs.paymentAmount)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Frequency</label>
              <select value={inputs.frequency} onChange={(e) => setInputs(prev => ({...prev, frequency: e.target.value as any}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white">
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annually">Annually</option>
              </select>
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Timing</label>
              <div className="flex rounded-lg overflow-hidden border border-slate-300 dark:border-[#343536]">
                <button type="button" onClick={() => setInputs(prev => ({...prev, timing: 'advance'}))} className={`flex-1 py-2 text-sm font-medium ${inputs.timing === 'advance' ? 'bg-[#0B2545] text-white' : 'bg-white dark:bg-[#1A1A1B] text-slate-600 dark:text-slate-300'}`}>Advance</button>
                <button type="button" onClick={() => setInputs(prev => ({...prev, timing: 'arrears'}))} className={`flex-1 py-2 text-sm font-medium border-l border-slate-300 dark:border-[#343536] ${inputs.timing === 'arrears' ? 'bg-[#0B2545] text-white' : 'bg-white dark:bg-[#1A1A1B] text-slate-600 dark:text-slate-300'}`}>Arrears</button>
              </div>
            </div>
            <div className="flex flex-col justify-end gap-1 col-span-2 relative">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Currency</label>
              <CurrencySelector value={currency} onChange={setCurrency} />
            </div>
            <div className="flex flex-col justify-end gap-1 col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Commencement Date</label>
              <input type="date" value={inputs.commencementDate} onChange={(e) => setInputs(prev => ({...prev, commencementDate: e.target.value}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]" />
            </div>
         </div>
      </div>

      {inputs.classification === 'finance' && (
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>📈</span> Finance Lease Parameters
         </h3>
         <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Implicit Rate (% p.a.)</label>
              <input type="text" value={displayValues.implicitRate ?? (inputs.implicitRate || '')} onChange={(e) => handleNumericChange(e, 'implicitRate')} onFocus={(e) => handleNumericFocus(e, 'implicitRate', inputs.implicitRate)} onBlur={(e) => handleNumericBlur(e, 'implicitRate', inputs.implicitRate)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Fair Value</label>
              <input type="text" value={displayValues.fairValue ?? (inputs.fairValue || '')} onChange={(e) => handleNumericChange(e, 'fairValue')} onFocus={(e) => handleNumericFocus(e, 'fairValue', inputs.fairValue)} onBlur={(e) => handleNumericBlur(e, 'fairValue', inputs.fairValue)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">GRV</label>
              <input type="text" value={displayValues.grv ?? (inputs.grv || '')} onChange={(e) => handleNumericChange(e, 'grv')} onFocus={(e) => handleNumericFocus(e, 'grv', inputs.grv)} onBlur={(e) => handleNumericBlur(e, 'grv', inputs.grv)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">URV</label>
              <input type="text" value={displayValues.urv ?? (inputs.urv || '')} onChange={(e) => handleNumericChange(e, 'urv')} onFocus={(e) => handleNumericFocus(e, 'urv', inputs.urv)} onBlur={(e) => handleNumericBlur(e, 'urv', inputs.urv)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Initial Direct Costs</label>
              <input type="text" value={displayValues.idc ?? (inputs.idc || '')} onChange={(e) => handleNumericChange(e, 'idc')} onFocus={(e) => handleNumericFocus(e, 'idc', inputs.idc)} onBlur={(e) => handleNumericBlur(e, 'idc', inputs.idc)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
         </div>
      </div>
      )}

      {inputs.classification === 'finance' && inputs.lessorType === 'dealer' && (
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>🏭</span> Dealer Specifics
         </h3>
         <div className="grid grid-cols-2 gap-4 items-end">
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Cost of Asset</label>
              <input type="text" value={displayValues.dealerCost ?? (inputs.dealerCost || '')} onChange={(e) => handleNumericChange(e, 'dealerCost')} onFocus={(e) => handleNumericFocus(e, 'dealerCost', inputs.dealerCost)} onBlur={(e) => handleNumericBlur(e, 'dealerCost', inputs.dealerCost)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Market Interest Rate (%)</label>
              <input type="text" value={displayValues.marketRate ?? (inputs.marketRate || '')} onChange={(e) => handleNumericChange(e, 'marketRate')} onFocus={(e) => handleNumericFocus(e, 'marketRate', inputs.marketRate)} onBlur={(e) => handleNumericBlur(e, 'marketRate', inputs.marketRate)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
         </div>
      </div>
      )}

      {inputs.classification === 'operating' && (
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>📦</span> Operating Lease Parameters
         </h3>
         <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Asset Carrying Amount</label>
              <input type="text" value={displayValues.assetCost ?? (inputs.assetCost || '')} onChange={(e) => handleNumericChange(e, 'assetCost')} onFocus={(e) => handleNumericFocus(e, 'assetCost', inputs.assetCost)} onBlur={(e) => handleNumericBlur(e, 'assetCost', inputs.assetCost)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Useful Life</label>
              <input type="text" value={displayValues.usefulLife ?? (inputs.usefulLife || '')} onChange={(e) => handleNumericChange(e, 'usefulLife')} onFocus={(e) => handleNumericFocus(e, 'usefulLife', inputs.usefulLife)} onBlur={(e) => handleNumericBlur(e, 'usefulLife', inputs.usefulLife)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Residual Value</label>
              <input type="text" value={displayValues.residualValue ?? (inputs.residualValue || '')} onChange={(e) => handleNumericChange(e, 'residualValue')} onFocus={(e) => handleNumericFocus(e, 'residualValue', inputs.residualValue)} onBlur={(e) => handleNumericBlur(e, 'residualValue', inputs.residualValue)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Operating IDC</label>
              <input type="text" value={displayValues.operatingIdc ?? (inputs.operatingIdc || '')} onChange={(e) => handleNumericChange(e, 'operatingIdc')} onFocus={(e) => handleNumericFocus(e, 'operatingIdc', inputs.operatingIdc)} onBlur={(e) => handleNumericBlur(e, 'operatingIdc', inputs.operatingIdc)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
         </div>
      </div>
      )}

      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-5 shadow-sm flex items-center justify-between">
         <div>
            <h4 className="font-bold text-[#0B2545] dark:text-[#D7DADC] text-sm">Execute Financial Calculation</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Generates full audit-ready lessor schedules</p>
         </div>
         <button onClick={handleCalculate} className="bg-[#0B2545] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#134074] transition shadow-md">
            Calculate Lessor Schedule
         </button>
      </div>

      {result && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <KPICards kpis={result.kpis} currency={currency} />
          
          <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl shadow-sm overflow-hidden mb-8">
            <nav className="flex bg-white dark:bg-[#1A1A1B] border-b border-slate-200 dark:border-[#343536] shadow-sm px-6">
              <button onClick={() => setActiveTab('receivable')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'receivable' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Lease Schedule</button>
              {result.classification === 'operating' && <button onClick={() => setActiveTab('depreciation')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'depreciation' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Asset Depreciation</button>}
              <button onClick={() => setActiveTab('journal')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'journal' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Journal Entries Ledger</button>
            </nav>
            
            <div className="p-6">
              {activeTab === 'receivable' && (
                result.classification === 'operating' ? (
                  <div className="max-h-[520px] overflow-y-auto border border-slate-200 dark:border-[#343536] rounded-lg shadow-sm">
                      <table className="w-full text-sm font-tabular-nums text-right">
                          <thead className="bg-[#0B2545] text-white sticky top-0 z-10">
                              <tr>
                                  <th className="px-4 py-3 text-left">Date</th>
                                  <th className="px-4 py-3">Period</th>
                                  <th className="px-4 py-3">Opening Balance</th>
                                  <th className="px-4 py-3">Rental Income</th>
                                  <th className="px-4 py-3">Cash Received</th>
                                  <th className="px-4 py-3">Net Accrued / Deferred</th>
                                  <th className="px-4 py-3">Closing Balance</th>
                              </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-[#1A1A1B]">
                              {result.lessorRows.map((r, i) => (
                                  <tr key={i} className="border-b border-slate-100 dark:border-[#343536]">
                                      <td className="px-4 py-3 text-left font-semibold">{formatDisplayDate(r.date)}</td>
                                      <td className="px-4 py-3">{r.period}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.opening, currSym)}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.income, currSym)}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.cash, currSym)}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.netChange, currSym)}</td>
                                      <td className="px-4 py-3">{formatAccounting(r.closing, currSym)}</td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
                ) : (
                  <AmortizationTable rows={result.lessorRows} currency={currency} type="lessor" />
                )
              )}
              {activeTab === 'depreciation' && result.classification === 'operating' && result.depRows && (
                  <div className="max-h-[520px] overflow-y-auto border border-slate-200 dark:border-[#343536] rounded-lg shadow-sm">
                      <table className="w-full text-sm font-tabular-nums text-right">
                          <thead className="bg-[#0B2545] text-white sticky top-0 z-10">
                              <tr>
                                  <th className="px-4 py-3 text-left">Date</th>
                                  <th className="px-4 py-3">Period</th>
                                  <th className="px-4 py-3">Opening Asset Value</th>
                                  <th className="px-4 py-3">Depreciation Charge</th>
                                  <th className="px-4 py-3">Closing Asset Value</th>
                              </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-[#1A1A1B]">
                              {result.depRows.map((r, i) => (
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
             <div className="flex flex-wrap gap-3">
               {isLoaded && isSignedIn ? (
                 <>
                   <button onClick={handleSaveToDb} disabled={saveStatus === 'saving'} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-lg transition shadow-md">
                      {saveStatus === 'saving' ? '⏳ Saving...' : saveStatus === 'saved' ? '✅ Saved!' : saveStatus === 'error' ? '❌ Error' : '💾 Save Schedule'}
                   </button>
                   <button onClick={exportToExcel} className="bg-white dark:bg-[#1A1A1B] text-[#0B2545] dark:text-[#D7DADC] font-bold px-6 py-3 rounded-lg hover:bg-slate-50 dark:hover:bg-[#272729] transition shadow-md">
                      📥 Download Audit-Ready Excel
                   </button>
                 </>
               ) : (
                 <SignInButton mode="modal">
                   <button className="bg-white dark:bg-[#1A1A1B] text-[#0B2545] dark:text-[#D7DADC] font-bold px-6 py-3 rounded-lg hover:bg-slate-50 dark:hover:bg-[#272729] transition shadow-md flex items-center gap-2">
                     🔒 Sign in to Save / Export
                   </button>
                 </SignInButton>
               )}
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
