'use client';
import React, { useState, useEffect } from 'react';
import { LesseeInputs, LesseeResult } from '@/lib/types';
import { calculateLessee } from '@/lib/ifrs16Math';
import { formatAccounting, getCurrencySymbol, formatDisplayDate, CURRENCY_LIST } from '@/lib/formatters';
import AmortizationTable from './AmortizationTable';
import JournalEntries from './JournalEntries';
import KPICards from './KPICards';
import CurrencySelector from './CurrencySelector';
import { useAuth, useClerk, useUser, SignInButton } from '@clerk/nextjs';
import * as XLSX from 'xlsx';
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

export default function LesseeCalculator({ entityName, setEntityName, reportingDate, setReportingDate, currency, setCurrency, onClearAll }: Props) {
  const { isSignedIn, isLoaded } = useUser();
  const auth = useAuth();
  const clerk = useClerk();
  const [inputs, setInputs] = useState<LesseeInputs>({
    leaseTerm: 0,
    leasePayment: 0,
    frequency: 'Monthly',
    timing: 'advance',
    ibr: 0,
    commencementDate: '',
    grv: 0,
    purchaseOption: 0,
    lesseeIdc: 0,
    lesseeIncentives: 0,
    lesseeDismantling: 0,
    usefulLife: 0,
    ownershipTransfer: false,
    exemptionType: 'none',
  });

  const [result, setResult] = useState<LesseeResult | null>(null);
  const [activeTab, setActiveTab] = useState<'liability' | 'rou' | 'journal'>('liability');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [modApplied, setModApplied] = useState(false);
  
  const [modInputs, setModInputs] = useState({
    modType: 'standard',
    modDate: '',
    newPayment: 0,
    newIBR: 0,
    newTerm: 0,
    scopePct: 0,
    penalty: 0
  });

  const [displayValues, setDisplayValues] = useState<Record<string, string>>({});
  const [revisedPaymentAmount, setRevisedPaymentAmount] = useState<number | ''>('');
  const [revisedDiscountRate, setRevisedDiscountRate] = useState<number | ''>('');

  useEffect(() => {
    const savedInputs = sessionStorage.getItem('lessee-inputs');
    const savedResult = sessionStorage.getItem('lessee-result');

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
    sessionStorage.setItem('lessee-inputs', JSON.stringify(inputs));
  }, [inputs]);

  const handleNumericChange = (e: React.ChangeEvent<HTMLInputElement>, field: string, isMod: boolean = false) => {
    const val = e.target.value;
    setDisplayValues(prev => ({...prev, [field]: val}));
    const num = parseFloat(val.replace(/,/g, '')) || 0;
    if (isMod) {
        setModInputs(prev => ({...prev, [field]: num}));
    } else {
        setInputs(prev => ({...prev, [field]: num}));
    }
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
    let currentInputs: any = { ...inputs, currency, reportingDate };
    if (modApplied) {
      currentInputs.modification = modInputs;
    }
    const output = calculateLessee(currentInputs);
    
    // Save to global store for Disclosures tab
    scheduleStore.lastCalcMode = 'lessee';
    scheduleStore.lesseeData = output;
    scheduleStore.globalEntityName = entityName || 'Company Limited';
    scheduleStore.globalReportingDate = reportingDate;

    setResult(output);
    sessionStorage.setItem('lessee-result', JSON.stringify(output));
    
    // Save to db
    saveCalculation({
      entityName: entityName || 'Company Limited',
      calcType: 'lessee',
      currency,
      inputs: currentInputs,
      results: output,
    }).catch(console.error);

    setActiveTab('liability');
  };
  
  const handleApplyMod = () => {
      setModApplied(true);
      const currentInputs: any = { ...inputs, currency, reportingDate, modification: modInputs };
      const output = calculateLessee(currentInputs);
      setResult(output);
      setActiveTab('liability');
  };
  
  const handleClearMod = () => {
      setModApplied(false);
      setModInputs({
        modType: 'standard',
        modDate: '',
        newPayment: 0,
        newIBR: 0,
        newTerm: 0,
        scopePct: 0,
        penalty: 0
      });
      const output = calculateLessee({ ...inputs, currency });
      setResult(output);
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
    
    // Sheet 1: Liability Schedule
    const aoaLiab: any[][] = [["Date", "Period", "Opening Balance", "Interest Expense", "Lease Payment", "Closing Balance"]];
    result.liabilityRows.forEach(r => {
      aoaLiab.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.openingBalance ?? r.opening ?? 0), moneyCell(r.interest ?? 0), moneyCell(r.payment ?? 0), moneyCell(r.closingBalance ?? r.closing ?? 0)]);
    });
    
    if (result.modData) {
        aoaLiab.push([]);
        aoaLiab.push([`--- Lease Modified: ${formatDisplayDate(result.modData.modDate)} ---`]);
        aoaLiab.push([]);
        result.modData.postLiabilityRows.forEach(r => {
            aoaLiab.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.openingBalance ?? r.opening ?? 0), moneyCell(r.interest ?? 0), moneyCell(r.payment ?? 0), moneyCell(r.closingBalance ?? r.closing ?? 0)]);
        });
    }
    
    const wsLiability = XLSX.utils.aoa_to_sheet(aoaLiab);
    autoFitColumns(wsLiability, aoaLiab);
    XLSX.utils.book_append_sheet(wb, wsLiability, 'Liability Schedule');

    // Sheet 2: ROU Schedule
    const aoaRou: any[][] = [["Date", "Period", "Opening ROU Asset", "Depreciation", "Closing ROU Asset"]];
    result.rouRows.forEach(r => {
      aoaRou.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening ?? 0), moneyCell(r.depreciation ?? 0), moneyCell(r.closing ?? 0)]);
    });
    
    if (result.modData) {
        aoaRou.push([]);
        aoaRou.push([`--- Lease Modified: ${formatDisplayDate(result.modData.modDate)} ---`]);
        aoaRou.push([]);
        result.modData.postRouRows.forEach(r => {
            aoaRou.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening ?? 0), moneyCell(r.depreciation ?? 0), moneyCell(r.closing ?? 0)]);
        });
    }
    
    const wsROU = XLSX.utils.aoa_to_sheet(aoaRou);
    autoFitColumns(wsROU, aoaRou);
    XLSX.utils.book_append_sheet(wb, wsROU, 'ROU Schedule');

    // Sheet 3: Journal Entries
    const aoaJ: any[][] = [["Date", "Account", "Debit", "Credit"]];
    let lastDate = "";
    result.journalEntries.forEach(entry => {
        if (entry.isHeader) {
            aoaJ.push([]);
        } else {
            let displayDate = "";
            if (entry.date) {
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
    XLSX.utils.book_append_sheet(wb, wsJ, 'Journal Entries');
    
    XLSX.writeFile(wb, 'IFRS_16_Lessee_Schedule.xlsx');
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

      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>📋</span> Core Lease Terms & Timing
         </h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Lease Term (Years)</label>
              <input type="text" value={displayValues.leaseTerm ?? (inputs.leaseTerm || '')} onChange={(e) => handleNumericChange(e, 'leaseTerm')} onFocus={(e) => handleNumericFocus(e, 'leaseTerm', inputs.leaseTerm)} onBlur={(e) => handleNumericBlur(e, 'leaseTerm', inputs.leaseTerm)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Payment Amount</label>
              <input type="text" value={displayValues.leasePayment ?? (inputs.leasePayment || '')} onChange={(e) => handleNumericChange(e, 'leasePayment')} onFocus={(e) => handleNumericFocus(e, 'leasePayment', inputs.leasePayment)} onBlur={(e) => handleNumericBlur(e, 'leasePayment', inputs.leasePayment)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Frequency</label>
              <select value={inputs.frequency} onChange={(e) => setInputs(prev => ({...prev, frequency: e.target.value as any}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white">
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
            <div className="flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Discount Rate% (Implicit/IBR)</label>
              <input type="text" value={displayValues.ibr ?? (inputs.ibr || '')} onChange={(e) => handleNumericChange(e, 'ibr')} onFocus={(e) => handleNumericFocus(e, 'ibr', inputs.ibr)} onBlur={(e) => handleNumericBlur(e, 'ibr', inputs.ibr)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
            </div>
            <div className="flex flex-col justify-end gap-1 relative">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Currency</label>
              <CurrencySelector value={currency} onChange={setCurrency} />
            </div>
            <div className="flex flex-col justify-end gap-1 col-span-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Commencement Date</label>
              <input type="date" value={inputs.commencementDate} onChange={(e) => setInputs(prev => ({...prev, commencementDate: e.target.value}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-navy focus:ring-1 focus:ring-navy dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]" />
            </div>
         </div>
      </div>
      
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
        <button type="button" onClick={() => setShowAdvanced(!showAdvanced)} className="flex items-center gap-2 text-sm font-bold text-[#0B2545] dark:text-[#D7DADC] w-full text-left">
            <span>{showAdvanced ? '▾' : '▸'}</span> Advanced Day-1 Parameters
        </button>
        {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-[#343536] items-end">
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">GRV</label>
                  <input type="text" value={displayValues.grv ?? (inputs.grv || '')} onChange={(e) => handleNumericChange(e, 'grv')} onFocus={(e) => handleNumericFocus(e, 'grv', inputs.grv)} onBlur={(e) => handleNumericBlur(e, 'grv', inputs.grv)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Purchase Option</label>
                  <input type="text" value={displayValues.purchaseOption ?? (inputs.purchaseOption || '')} onChange={(e) => handleNumericChange(e, 'purchaseOption')} onFocus={(e) => handleNumericFocus(e, 'purchaseOption', inputs.purchaseOption)} onBlur={(e) => handleNumericBlur(e, 'purchaseOption', inputs.purchaseOption)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Lessee IDC</label>
                  <input type="text" value={displayValues.lesseeIdc ?? (inputs.lesseeIdc || '')} onChange={(e) => handleNumericChange(e, 'lesseeIdc')} onFocus={(e) => handleNumericFocus(e, 'lesseeIdc', inputs.lesseeIdc)} onBlur={(e) => handleNumericBlur(e, 'lesseeIdc', inputs.lesseeIdc)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Incentives</label>
                  <input type="text" value={displayValues.lesseeIncentives ?? (inputs.lesseeIncentives || '')} onChange={(e) => handleNumericChange(e, 'lesseeIncentives')} onFocus={(e) => handleNumericFocus(e, 'lesseeIncentives', inputs.lesseeIncentives)} onBlur={(e) => handleNumericBlur(e, 'lesseeIncentives', inputs.lesseeIncentives)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Dismantling (PV)</label>
                  <input type="text" value={displayValues.lesseeDismantling ?? (inputs.lesseeDismantling || '')} onChange={(e) => handleNumericChange(e, 'lesseeDismantling')} onFocus={(e) => handleNumericFocus(e, 'lesseeDismantling', inputs.lesseeDismantling)} onBlur={(e) => handleNumericBlur(e, 'lesseeDismantling', inputs.lesseeDismantling)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Useful Life</label>
                  <input type="text" value={displayValues.usefulLife ?? (inputs.usefulLife || '')} onChange={(e) => handleNumericChange(e, 'usefulLife')} onFocus={(e) => handleNumericFocus(e, 'usefulLife', inputs.usefulLife)} onBlur={(e) => handleNumericBlur(e, 'usefulLife', inputs.usefulLife)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
            </div>
        )}
      </div>
      
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm">
         <h3 className="text-base font-bold text-[#0B2545] dark:text-[#D7DADC] mb-5 border-b border-slate-100 dark:border-[#343536] pb-3 flex items-center gap-2">
            <span>🔄</span> Modifications & Reassessments
         </h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div className="col-span-1 sm:col-span-2 md:col-span-4 flex flex-col justify-end gap-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Type of Change</label>
              <select value={modInputs.modType} onChange={(e) => setModInputs(prev => ({...prev, modType: e.target.value}))} className="w-full md:w-1/2 border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white">
                <option value="standard">Standard Modification</option>
                <option value="reassessment_cpi">Reassessment — CPI / Index Change (Original IBR)</option>
                <option value="reassessment_floating">Reassessment — Floating Rate Change (Revised IBR Required)</option>
                <option value="reassessment_term">Reassessment — Term / Purchase Option (Revised IBR)</option>
                <option value="scope_increase_separate">Scope Increase — Separate Lease</option>
                <option value="scope_increase_modify">Scope Increase — Not Separate Lease</option>
                <option value="termination">Early Termination / Scope Decrease</option>
                <option value="mixed_modification">Mixed Modification — Scope Decrease + Term/Rate Change</option>
              </select>
            </div>
            
            <div className="flex flex-col justify-end gap-1 col-span-1 sm:col-span-2 md:col-span-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Mod Date</label>
              <input type="date" value={modInputs.modDate} onChange={(e) => setModInputs(prev => ({...prev, modDate: e.target.value}))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]" />
            </div>
            
            {(modInputs.modType === 'termination' || modInputs.modType === 'mixed_modification') && (
                <>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">% Decrease in Scope</label>
                  <input type="text" value={displayValues.scopePct ?? (modInputs.scopePct || '')} onChange={(e) => handleNumericChange(e, 'scopePct', true)} onFocus={(e) => handleNumericFocus(e, 'scopePct', modInputs.scopePct)} onBlur={(e) => handleNumericBlur(e, 'scopePct', modInputs.scopePct)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                {modInputs.modType === 'termination' && (
                    <div className="flex flex-col justify-end gap-1">
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Penalty Paid</label>
                      <input type="text" value={displayValues.penalty ?? (modInputs.penalty || '')} onChange={(e) => handleNumericChange(e, 'penalty', true)} onFocus={(e) => handleNumericFocus(e, 'penalty', modInputs.penalty)} onBlur={(e) => handleNumericBlur(e, 'penalty', modInputs.penalty)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                    </div>
                )}
                </>
            )}
            
            {(modInputs.modType === 'standard' || modInputs.modType === 'mixed_modification' || modInputs.modType === 'termination') && (
                <>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Revised Payment Amount</label>
                  <input type="number" placeholder="e.g., 120000" value={revisedPaymentAmount} onChange={(e) => setRevisedPaymentAmount(e.target.value === '' ? '' : Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Revised Discount Rate%</label>
                  <input type="number" placeholder="e.g., 7" value={revisedDiscountRate} onChange={(e) => setRevisedDiscountRate(e.target.value === '' ? '' : Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                </>
            )}
            
            {modInputs.modType !== 'termination' && (
                <>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">New Payment</label>
                  <input type="text" value={displayValues.newPayment ?? (modInputs.newPayment || '')} onChange={(e) => handleNumericChange(e, 'newPayment', true)} onFocus={(e) => handleNumericFocus(e, 'newPayment', modInputs.newPayment)} onBlur={(e) => handleNumericBlur(e, 'newPayment', modInputs.newPayment)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                
                {modInputs.modType !== 'reassessment_cpi' && modInputs.modType !== 'reassessment_floating' && (
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">New Term (Years)</label>
                  <input type="text" value={displayValues.newTerm ?? (modInputs.newTerm || '')} onChange={(e) => handleNumericChange(e, 'newTerm', true)} onFocus={(e) => handleNumericFocus(e, 'newTerm', modInputs.newTerm)} onBlur={(e) => handleNumericBlur(e, 'newTerm', modInputs.newTerm)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                )}
                
                {modInputs.modType !== 'reassessment_cpi' && (
                <div className="flex flex-col justify-end gap-1">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">New IBR (% p.a.)</label>
                  <input type="text" value={displayValues.newIBR ?? (modInputs.newIBR || '')} onChange={(e) => handleNumericChange(e, 'newIBR', true)} onFocus={(e) => handleNumericFocus(e, 'newIBR', modInputs.newIBR)} onBlur={(e) => handleNumericBlur(e, 'newIBR', modInputs.newIBR)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm dark:placeholder-slate-400 bg-white dark:bg-[#272729] dark:border-[#343536] dark:text-white" />
                </div>
                )}
                </>
            )}
         </div>
         <div className="mt-6 pt-5 border-t border-slate-100 dark:border-[#343536] flex items-center gap-4">
             <button onClick={handleApplyMod} className="bg-[#0B2545] text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#134074] transition">Apply Change</button>
             {modApplied && <button onClick={handleClearMod} className="bg-slate-200 text-slate-700 dark:text-slate-300 px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-300 transition">Clear Change</button>}
         </div>
      </div>
      
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-5 shadow-sm flex items-center justify-between">
         <div>
            <h4 className="font-bold text-[#0B2545] dark:text-[#D7DADC] text-sm">Execute Financial Calculation</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Generates full audit-ready amortization schedules</p>
         </div>
         <button onClick={handleCalculate} className="bg-[#0B2545] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#134074] transition shadow-md">
            Calculate Lease Liability
         </button>
      </div>

      {result && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <KPICards kpis={result.kpis} currency={currency} />
          
          <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl shadow-sm overflow-hidden mb-8">
            <nav className="flex bg-white dark:bg-[#1A1A1B] border-b border-slate-200 dark:border-[#343536] shadow-sm px-6">
              <button onClick={() => setActiveTab('liability')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'liability' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Liability Amortization Schedule</button>
              <button onClick={() => setActiveTab('rou')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'rou' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>ROU Asset Schedule</button>
              <button onClick={() => setActiveTab('journal')} className={`px-6 py-3.5 text-sm font-semibold transition ${activeTab === 'journal' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md transition-all duration-200'}`}>Journal Entries Ledger</button>
            </nav>
            
            <div className="p-6">
              {activeTab === 'liability' && (
                  <AmortizationTable 
                    rows={result.modData ? [...result.liabilityRows.filter(r => r.date < result.modData!.modDate), ...result.modData.postLiabilityRows] : result.liabilityRows} 
                    currency={currency} 
                    modDate={result.modData?.modDate}
                  />
              )}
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
                              {(result.modData ? [...result.rouRows.filter(r => r.date < result.modData!.modDate), ...result.modData.postRouRows] : result.rouRows).map((r, i) => {
                                  const isModRow = result.modData && r.date === result.modData.modDate;
                                  return (
                                      <React.Fragment key={i}>
                                          {isModRow && (
                                              <tr><td colSpan={5} className="text-center font-semibold text-[#134074] dark:text-sky-400 bg-slate-100 dark:bg-slate-700 py-3 border-y-2 border-slate-300 dark:border-[#343536]">--- Lease Modified: {formatDisplayDate(result.modData!.modDate)} ---</td></tr>
                                          )}
                                          <tr className="border-b border-slate-100 dark:border-[#343536]">
                                              <td className="px-4 py-3 text-left font-semibold">{formatDisplayDate(r.date)}</td>
                                              <td className="px-4 py-3">{r.period}</td>
                                              <td className="px-4 py-3">{formatAccounting(r.opening, currSym)}</td>
                                              <td className="px-4 py-3">{formatAccounting(r.depreciation, currSym)}</td>
                                              <td className="px-4 py-3">{formatAccounting(r.closing, currSym)}</td>
                                          </tr>
                                      </React.Fragment>
                                  );
                              })}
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
