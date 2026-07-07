'use client';
import { useState, useEffect } from 'react';
import { useAuth, useClerk, SignInButton } from '@clerk/nextjs';
import { scheduleStore } from '@/lib/store';
import { formatNumber, formatDisplayDate } from '@/lib/formatters';

interface Props {
  entityName: string;
  reportingDate: string;
  setEntityName: (v: string) => void;
  setReportingDate: (v: string) => void;
}

export default function Disclosures({ entityName, reportingDate, setEntityName, setReportingDate }: Props) {
  const { isSignedIn, isLoaded } = useAuth();
  const clerk = useClerk();
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isGenerated, setIsGenerated] = useState(false);

  const addDays = (dateStr: string, days: number): string => {
      const d = new Date(dateStr + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + days);
      return d.toISOString().split('T')[0];
  };

  const generate = () => {
    if (!reportingDate) {
        setError("Please enter a Reporting Date in the top bar.");
        return;
    }
    setError(null);
    scheduleStore.globalReportingDate = reportingDate;
    
    let html = '';
    let data: any = null;
    let isLessor = false;
    
    if (scheduleStore.lastCalcMode === 'lessee' && scheduleStore.lesseeData) data = scheduleStore.lesseeData;
    else if (scheduleStore.lastCalcMode === 'saleandleaseback' && scheduleStore.slbData) data = scheduleStore.slbData;
    else if (scheduleStore.lastCalcMode === 'lessor' && scheduleStore.lessorData) {
        data = scheduleStore.lessorData;
        isLessor = true;
    }

    if (!data) {
        setError("No schedule found. Please calculate a Lessee, Lessor, or Sale & Leaseback schedule first, then return to Disclosures.");
        return;
    }

    const curr = data.currency;
    const currSym = curr.substring(0, 3);
    const repDateStr = formatDisplayDate(reportingDate);
    const repDateMinus365 = addDays(reportingDate, -365);

    if (!isLessor) {
        // LESSEE / SLB DISCLOSURES
        const isSLB = scheduleStore.lastCalcMode === 'saleandleaseback';
        const lesseeModData = data.modData || data.additionalLeaseData;
        const hasModification = (lesseeModData !== null && lesseeModData !== undefined);
        const modDate = hasModification ? new Date(lesseeModData.modDate) : null;
        const reportingDateObj = new Date(reportingDate);
        const modIsActive = hasModification && modDate! <= reportingDateObj;

        const selLiabRows = modIsActive ? (lesseeModData.postModRows || lesseeModData.postLiabilityRows || data.liabilityRows) : data.liabilityRows;
        const selRouRows = modIsActive ? (lesseeModData.postModROURows || lesseeModData.postRouRows || data.rouRows) : data.rouRows;
        const selPMT = modIsActive ? (lesseeModData.newPMT !== undefined ? lesseeModData.newPMT : data.PMT) : data.PMT;
        const selIBR = modIsActive ? (lesseeModData.newIBR !== undefined ? lesseeModData.newIBR : data.ibr) : data.ibr;
        const selTerm = modIsActive ? (lesseeModData.newTerm !== undefined ? lesseeModData.newTerm : data.term) : data.term;

        let liabAtRep = modIsActive ? (lesseeModData.NewPV !== undefined ? lesseeModData.NewPV : (lesseeModData.PV !== undefined ? lesseeModData.PV : data.PV)) : data.PV;
        let lastRow = null;
        for (let r of selLiabRows) {
            if (r.date <= reportingDate) lastRow = r;
        }
        if (lastRow) liabAtRep = lastRow.closingBalance ?? lastRow.closing;

        let currentLiab = 0;
        const repPlus365Str = addDays(reportingDate, 365);
        for (let r of selLiabRows) {
            if (r.date > reportingDate && r.date <= repPlus365Str) {
                if (data.isAdvance) {
                    currentLiab += r.payment;
                } else {
                    currentLiab += (r.payment - r.interest);
                }
            }
        }

        let initialROU = modIsActive ? (lesseeModData.adjustedROU !== undefined ? lesseeModData.adjustedROU : (lesseeModData.ROUAsset !== undefined ? lesseeModData.ROUAsset : data.ROUAsset)) : (data.rouRows.length > 0 ? data.rouRows[0].opening : data.ROUAsset);
        
        let accDep = 0;
        let accDepPrior = 0;
        let depForYear = 0;
        for (let r of selRouRows) {
            if (r.date <= reportingDate) accDep += r.depreciation;
            if (r.date <= repDateMinus365) accDepPrior += r.depreciation;
            if (r.date > repDateMinus365 && r.date <= reportingDate) depForYear += r.depreciation;
        }

        let totalInterest = 0;
        let totalCashOutflow = 0;
        let exemptExpense = 0;
        for (let r of selLiabRows) {
            if (data.isAdvance) {
                const accrualDate = new Date(r.date);
                accrualDate.setDate(accrualDate.getDate() - 1);
                const periodStart = new Date(repDateMinus365);
                const repDateObj = new Date(reportingDate);
                if (accrualDate >= periodStart && accrualDate <= repDateObj) {
                    totalInterest += (r.interest || 0);
                    exemptExpense += (r.rentExp || 0);
                }
            } else {
                if (r.date > repDateMinus365 && r.date <= reportingDate) {
                    totalInterest += (r.interest || 0);
                    exemptExpense += (r.rentExp || 0);
                }
            }
        }

        const freqMulti = data.frequency === 12 ? 12 : data.frequency === 4 ? 4 : data.frequency === 2 ? 2 : 1;
        const liabilitySchedule = selLiabRows || [];
        const year1CashOutflow = liabilitySchedule.slice(0, freqMulti).reduce((sum: number, row: any) => sum + (parseFloat(row.leasePayment) || parseFloat(row.payment) || 0), 0);
        totalCashOutflow = year1CashOutflow;

        const year1Interest = liabilitySchedule.slice(0, freqMulti).reduce((sum: number, row: any) => sum + (parseFloat(row.interestExpense || row.interest || 0)), 0);
        totalInterest = year1Interest;

        let band1 = 0, band2 = 0, band3 = 0;
        let totalUndiscounted = 0;
        let futureFinance = 0;

        if (isSLB) {
            const rouAsset = data.rouAsset !== undefined ? data.rouAsset : (data.ROUAsset !== undefined ? data.ROUAsset : 0);
            initialROU = rouAsset;

            const accumulatedDepreciation = data.accumulatedDepreciation !== undefined ? data.accumulatedDepreciation : accDep;
            accDep = accumulatedDepreciation;

            const savedSlbInputsStr = typeof window !== 'undefined' ? sessionStorage.getItem('slb-inputs') : null;
            const inputs = savedSlbInputsStr ? JSON.parse(savedSlbInputsStr) : {
                frequency: data.frequency === 12 ? 'Monthly' : data.frequency === 4 ? 'Quarterly' : data.frequency === 2 ? 'Semi-Annually' : 'Annually'
            };

            const liabilitySchedule = data.liabilityRows || [];
            const freqMulti = inputs.frequency === 'Monthly' ? 12 : inputs.frequency === 'Quarterly' ? 4 : inputs.frequency === 'Semi-Annually' ? 2 : 1;

            const year1Interest = liabilitySchedule.slice(0, freqMulti).reduce((sum: number, row: any) => sum + (row.interestExpense !== undefined ? row.interestExpense : (row.interest || 0)), 0);

            totalInterest = year1Interest;

            const year1CashOutflow = liabilitySchedule.slice(0, freqMulti).reduce((sum: number, row: any) => sum + (parseFloat(row.leasePayment) || parseFloat(row.payment) || 0), 0);
            totalCashOutflow = year1CashOutflow;

            const rawPv = data.rawPv !== undefined ? data.rawPv : (data.PV + (data.financialLiability || 0));
            liabAtRep = rawPv;

            const pmt = parseFloat(inputs.paymentAmount || inputs.payment) || 0;
            const years = parseInt(inputs.leaseTerm || inputs.term) || 0;
            const totalPeriods = years * freqMulti;

            band1 = pmt * Math.min(freqMulti, totalPeriods);
            band2 = pmt * Math.max(0, Math.min(totalPeriods - freqMulti, 4 * freqMulti));
            band3 = pmt * Math.max(0, totalPeriods - 5 * freqMulti);
            totalUndiscounted = pmt * totalPeriods;
            futureFinance = (pmt * totalPeriods) - rawPv;
        }

        let nonCurrentLiab = liabAtRep - currentLiab;
        if (nonCurrentLiab < 0) nonCurrentLiab = 0;

        let rouCarrying = initialROU - accDep;

        if (!isSLB) {
            const remainingSchedule = liabilitySchedule.slice(freqMulti);
            let b1 = 0;
            let b2 = 0;
            let b3 = 0;
            remainingSchedule.forEach((r: any, index: number) => {
                const val = parseFloat(r.leasePayment) || parseFloat(r.payment) || 0;
                if (index < freqMulti) {
                    b1 += val;
                } else if (index < 5 * freqMulti) {
                    b2 += val;
                } else {
                    b3 += val;
                }
            });
            band1 = b1;
            band2 = b2;
            band3 = b3;
            totalUndiscounted = band1 + band2 + band3;
            futureFinance = totalUndiscounted - liabAtRep;
        }

        html += `
        <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
            <div class="text-center mb-6">
                <h3 class="font-bold text-lg text-navy uppercase">${entityName}</h3>
                <p class="font-semibold text-slate-700 dark:text-slate-300">Statement of Financial Position (Extract)</p>
                <p class="text-sm text-slate-500 dark:text-slate-400">As at ${repDateStr}</p>
            </div>
            <table class="w-full text-sm font-tabular-nums">
                <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                <tbody>
                    <tr><td class="pt-4 font-semibold text-navy" colspan="2">NON-CURRENT ASSETS</td></tr>
                    <tr><td class="pl-4 py-1">Right-of-Use Asset [Note 1]</td><td></td></tr>
                    <tr><td class="pl-8 py-1 text-slate-500 dark:text-slate-400">Cost</td><td class="text-right">${formatNumber(initialROU)}</td></tr>
                    <tr><td class="pl-8 py-1 text-slate-500 dark:text-slate-400">Accumulated Depreciation</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">(${formatNumber(accDep)})</td></tr>
                    <tr><td class="pl-8 py-1 font-medium">Net Book Value</td><td class="text-right font-medium">${formatNumber(rouCarrying)}</td></tr>
                    
                    <tr><td class="pt-6 font-semibold text-navy" colspan="2">NON-CURRENT LIABILITIES</td></tr>
                    <tr><td class="pl-4 py-1">Lease Liability [Note 2]</td><td class="text-right">${formatNumber(nonCurrentLiab)}</td></tr>
                    
                    <tr><td class="pt-6 font-semibold text-navy" colspan="2">CURRENT LIABILITIES</td></tr>
                    <tr><td class="pl-4 py-1">Lease Liability [Note 2]</td><td class="text-right">${formatNumber(currentLiab)}</td></tr>
                </tbody>
            </table>
        </div>`;

        html += `
        <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
            <div class="text-center mb-6">
                <h3 class="font-bold text-lg text-navy uppercase">${entityName}</h3>
                <p class="font-semibold text-slate-700 dark:text-slate-300">Statement of Profit or Loss (Extract)</p>
                <p class="text-sm text-slate-500 dark:text-slate-400">For the year ended ${repDateStr}</p>
            </div>
            <table class="w-full text-sm font-tabular-nums">
                <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                <tbody>
                    ${data.isExempt ? `<tr><td class="pt-4 font-semibold text-navy" colspan="2">Operating Expenses (IFRS 16 Exemption):</td></tr>
                    <tr><td class="pl-4 py-1">Short-term / Low-value Lease Expense</td><td class="text-right">${formatNumber(exemptExpense)}</td></tr>` : `<tr><td class="pt-4 font-semibold text-navy" colspan="2">Finance Costs:</td></tr>
                    <tr><td class="pl-4 py-1">Interest Expense — Lease Liability</td><td class="text-right">${formatNumber(totalInterest)}</td></tr>
                    
                    <tr><td class="pt-6 font-semibold text-navy" colspan="2">Below Operating Profit:</td></tr>
                    <tr><td class="pl-4 py-1">Depreciation — Right-of-Use Asset</td><td class="text-right">${formatNumber(depForYear)}</td></tr>
                    ${isSLB ? `<tr><td class="pl-4 py-1">Gain / (Loss) on Sale and Leaseback</td><td class="text-right">${formatNumber(data.gainLossOnSale ?? data.profitLoss ?? 0)}</td></tr>` : ''}`}
                    
                    <tr><td class="pt-6 font-semibold text-navy" colspan="2">Cash Flow Note:</td></tr>
                    <tr><td class="pl-4 py-1">Total Cash Outflow for Leases</td><td class="text-right">${formatNumber(totalCashOutflow)}</td></tr>
                </tbody>
            </table>
        </div>`;

        let rouNoteHtml = '';
        if (modIsActive) {
            const originalCost = data.ROUAsset;
            const rouCarryingAtMod = lesseeModData.CarryingValue || lesseeModData.rouCarrying || originalCost;
            const accDepAtMod = originalCost - rouCarryingAtMod;
            
            let scopePct = 0;
            if (lesseeModData.scopePct !== undefined) {
                scopePct = lesseeModData.scopePct / 100;
            } else if (lesseeModData.scope !== undefined) {
                scopePct = lesseeModData.scope;
            }
            
            const grossCostReduction = originalCost * scopePct;
            const accDepReduction = accDepAtMod * scopePct;
            const step2Adj = lesseeModData.step2Adjustment || lesseeModData.RemeasurementAdj || 0;
            
            let newGrossCost = originalCost - grossCostReduction + step2Adj;
            let closingAccDep = accDepAtMod - accDepReduction + depForYear;
            
            if (Math.abs(newGrossCost - closingAccDep - rouCarrying) > 0.001) {
                newGrossCost = rouCarrying + closingAccDep;
            }
            
            rouNoteHtml = `
        <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
            <h3 class="font-bold text-md text-navy mb-4 border-b pb-2">Note 1 — Right-of-Use Asset</h3>
            <table class="w-full text-sm font-tabular-nums">
                <thead><tr><th class="text-left pb-2"></th><th class="text-right pb-2 w-32">${currSym}</th></tr></thead>
                <tbody>
                    <tr><td class="font-semibold text-navy pt-2" colspan="2">COST</td></tr>
                    <tr><td class="pl-4 py-1">Balance at beginning of year</td><td class="text-right">${formatNumber(originalCost)}</td></tr>
                    <tr><td class="pl-4 py-1">Scope reduction (Step 1)</td><td class="text-right">(${formatNumber(grossCostReduction)})</td></tr>
                    <tr><td class="pl-4 py-1">Remeasurement (Step 2)</td><td class="text-right">${formatNumber(step2Adj)}</td></tr>
                    <tr><td class="pl-4 py-1 font-medium border-t border-slate-200 dark:border-[#343536]">Balance at end of year</td><td class="text-right font-medium border-t border-slate-200 dark:border-[#343536]">${formatNumber(newGrossCost)}</td></tr>
                    
                    <tr><td class="font-semibold text-navy pt-6" colspan="2">ACCUMULATED DEPRECIATION</td></tr>
                    <tr><td class="pl-4 py-1">Balance at beginning of year</td><td class="text-right">${formatNumber(accDepAtMod)}</td></tr>
                    <tr><td class="pl-4 py-1">Scope reduction (Step 1)</td><td class="text-right">(${formatNumber(accDepReduction)})</td></tr>
                    <tr><td class="pl-4 py-1">Charge for the year</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">${formatNumber(depForYear)}</td></tr>
                    <tr><td class="pl-4 py-1 font-medium">Balance at end of year</td><td class="text-right font-medium">${formatNumber(closingAccDep)}</td></tr>
                    
                    <tr><td class="font-semibold text-navy pt-6" colspan="2">NET BOOK VALUE</td></tr>
                    <tr><td class="pl-4 py-1 font-medium">As at ${repDateStr}</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(rouCarrying)}</td></tr>
                    <tr><td class="pl-4 py-1 text-slate-500 dark:text-slate-400">As at ${formatDisplayDate(repDateMinus365)}</td><td class="text-right text-slate-500 dark:text-slate-400">${formatNumber(rouCarrying + depForYear)}</td></tr>
                </tbody>
            </table>
        </div>`;
        } else {
            let openingBalanceCost = initialROU;
            let additionsCost = 0.00;
            let openingAccDep = accDep - depForYear;
            let priorYearComparativeNBV = rouCarrying + depForYear;

            const commencementDate = new Date(data.commencementDate);
            const startOfReportingPeriod = new Date(repDateMinus365);

            if (commencementDate >= startOfReportingPeriod) {
                openingBalanceCost = 0.00;
                additionsCost = initialROU;
                openingAccDep = 0.00;
                priorYearComparativeNBV = 0.00;
            }

            rouNoteHtml = `
        <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
            <h3 class="font-bold text-md text-navy mb-4 border-b pb-2">Note 1 — Right-of-Use Asset</h3>
            <table class="w-full text-sm font-tabular-nums">
                <thead><tr><th class="text-left pb-2"></th><th class="text-right pb-2 w-32">${currSym}</th></tr></thead>
                <tbody>
                    <tr><td class="font-semibold text-navy pt-2" colspan="2">COST</td></tr>
                    <tr><td class="pl-4 py-1">Opening Balance</td><td class="text-right">${formatNumber(openingBalanceCost)}</td></tr>
                    <tr><td class="pl-4 py-1">Additions</td><td class="text-right">${formatNumber(additionsCost)}</td></tr>
                    <tr><td class="pl-4 py-1 font-medium border-t border-slate-200 dark:border-[#343536]">Closing Balance</td><td class="text-right font-medium border-t border-slate-200 dark:border-[#343536]">${formatNumber(openingBalanceCost + additionsCost)}</td></tr>
                    
                    <tr><td class="font-semibold text-navy pt-6" colspan="2">ACCUMULATED DEPRECIATION</td></tr>
                    <tr><td class="pl-4 py-1">Opening Balance</td><td class="text-right">${formatNumber(openingAccDep)}</td></tr>
                    <tr><td class="pl-4 py-1">Charge for the year</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">${formatNumber(depForYear)}</td></tr>
                    <tr><td class="pl-4 py-1 font-medium">Closing Balance</td><td class="text-right font-medium">${formatNumber(openingAccDep + depForYear)}</td></tr>
                    
                    <tr><td class="font-semibold text-navy pt-6" colspan="2">NET BOOK VALUE</td></tr>
                    <tr><td class="pl-4 py-1 font-medium">As at ${repDateStr}</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(rouCarrying)}</td></tr>
                    <tr><td class="pl-4 py-1 text-slate-500 dark:text-slate-400">As at ${formatDisplayDate(repDateMinus365)}</td><td class="text-right text-slate-500 dark:text-slate-400">${formatNumber(priorYearComparativeNBV)}</td></tr>
                </tbody>
            </table>
        </div>`;
        }
        html += rouNoteHtml;

        const freqMap: Record<number, string> = {12:'monthly', 4:'quarterly', 1:'annual'};
        const freqText = freqMap[data.frequency as number] || 'periodic';
        const timingText = data.timing === 'advance' ? 'In Advance' : 'In Arrears';
        let narrativeText = '';
        if (modIsActive) {
            const modDateFormatted = formatDisplayDate(lesseeModData.modDate);
            narrativeText = `The lease was modified on ${modDateFormatted}. Post-modification terms: ${currSym} ${formatNumber(selPMT)} per period, IBR ${selIBR}%, remaining term ${selTerm} years. Payment timing: ${timingText}.`;
        } else {
            narrativeText = `The Company has entered into a lease with ${freqText} payments of ${currSym} ${formatNumber(data.PMT)} per period. Incremental Borrowing Rate: ${data.ibr}% per annum. Payment timing: ${timingText}. Lease commencement: ${formatDisplayDate(data.commencementDate)}. Lease term: ${data.term} years.`;
        }
        
        html += `
        <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
            <h3 class="font-bold text-md text-navy mb-4 border-b pb-2">Note 2 — Lease Liability</h3>
            <p class="text-sm text-slate-700 dark:text-slate-300 mb-6 leading-relaxed">
                ${narrativeText}
            </p>
            <h4 class="font-semibold text-sm text-navy mb-2">MATURITY ANALYSIS OF UNDISCOUNTED LEASE PAYMENTS</h4>
            <table class="w-full text-sm font-tabular-nums">
                <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                <tbody>
                    <tr><td class="py-1">Not later than one year</td><td class="text-right">${formatNumber(band1)}</td></tr>
                    <tr><td class="py-1">Later than 1 year, not later than 5 years</td><td class="text-right">${formatNumber(band2)}</td></tr>
                    <tr><td class="py-1">Later than five years</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">${formatNumber(band3)}</td></tr>
                    <tr><td class="py-1 font-medium">Total undiscounted lease payments</td><td class="text-right font-medium">${formatNumber(totalUndiscounted)}</td></tr>
                    <tr><td class="py-1">Less: Future finance charges</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">(${formatNumber(futureFinance)})</td></tr>
                    <tr><td class="py-1 font-medium">Present value of lease payments</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(liabAtRep)}</td></tr>
                </tbody>
            </table>
        </div>`;

    } else {
        // LESSOR DISCLOSURES
        const savedLessorInputsStr = typeof window !== 'undefined' ? sessionStorage.getItem('lessor-inputs') : null;
        const inputs = savedLessorInputsStr ? JSON.parse(savedLessorInputsStr) : { frequency: 'Annually', classification: data.classification === 'operating' ? 'operating' : 'finance', paymentAmount: '0' };
        const freqMulti = inputs.frequency === 'Monthly' ? 12 : inputs.frequency === 'Quarterly' ? 4 : inputs.frequency === 'Semi-Annually' ? 2 : 1;

        const isFinanceLease = inputs.classification === 'Finance Lease' || inputs.classification === 'finance';
        const classificationLabel = isFinanceLease ? 'FINANCE LEASE' : 'OPERATING LEASE';
        const frequencyLabel = (inputs.frequency || '').toUpperCase();

        if (data.classification === 'operating') {
            const pmt = parseFloat(inputs.paymentAmount) || 0;
            const years = parseInt(inputs.leaseTerm) || parseInt(inputs.term) || 0;
            const annualPayment = pmt * freqMulti;
            const totalUndiscounted = annualPayment * years;

            const operatingSchedule = data.lessorRows || [];
            const depreciationSchedule = data.depRows || [];

            const year1Income = operatingSchedule.slice(0, freqMulti).reduce((sum: number, row: any) => sum + (parseFloat(row.rentalIncomeRecognized || row.rentalIncome || row.income || 0)), 0);

            const year1Dep = depreciationSchedule.slice(0, freqMulti).reduce((sum: number, row: any) => sum + (parseFloat(row.depreciationExpense || row.depreciation || 0)), 0);

            let totalIncome = year1Income;
            let totalAssetDep = year1Dep;
            let totalIdcAmort = data.sociIdcAmort !== undefined ? data.sociIdcAmort : (data.idcAmortPerYear || 0);
            
            let accDep = data.accumulatedDepreciation !== undefined 
                ? data.accumulatedDepreciation 
                : (data.accumulatedDep !== undefined ? data.accumulatedDep : (data.sofpAccDep || 0));
            if (accDep === 0 && data.depRows) {
                for (let d of data.depRows) {
                    if (d.date <= reportingDate) {
                        accDep += (d.depreciation || d.assetDep || 0);
                        if (d.idcAmort) accDep += d.idcAmort;
                    }
                }
            }

            let assetCost = data.assetCost || 0;
            let capitalizedIDC = data.capitalizedIDC || 0;
            let nbv = assetCost + capitalizedIDC - accDep;

            html += `
            <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
                <h3 class="font-bold text-md text-navy mb-4 border-b pb-2">Note — Operating Lease Assets & Income</h3>
                <p class="text-sm text-slate-700 dark:text-slate-300 mb-6 leading-relaxed">
                    Lessor accounting under operating lease classification. As at ${repDateStr}.
                </p>
                <h4 class="font-semibold text-sm text-navy mb-2">MATURITY ANALYSIS OF LEASE PAYMENTS RECEIVABLE</h4>
                <table class="w-full text-sm mb-6 font-tabular-nums">
                    <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                    <tbody>
                        ${Array.from({ length: years }).map((_, index) => 
                            `<tr><td class="py-1">Year ${index + 1}</td><td class="text-right${index === years - 1 ? ' border-b border-slate-300 dark:border-[#343536]' : ''}">${formatNumber(annualPayment)}</td></tr>`
                        ).join('')}
                        <tr><td class="py-1 font-medium">Total undiscounted lease payments</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(totalUndiscounted)}</td></tr>
                    </tbody>
                </table>
            </div>
            <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
                <div class="text-center mb-6">
                    <h3 class="font-bold text-lg text-navy uppercase">${entityName}</h3>
                    <p class="font-semibold text-slate-700 dark:text-slate-300">Financial Statements Extract (${classificationLabel} - ${frequencyLabel})</p>
                </div>
                <table class="w-full text-sm font-tabular-nums">
                    <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                    <tbody>
                        <tr><td class="pt-4 font-semibold text-navy" colspan="2">Statement of Comprehensive Income:</td></tr>
                        <tr><td class="pl-4 py-1">Lease Income Recognized</td><td class="text-right">${formatNumber(totalIncome)}</td></tr>
                        <tr><td class="pl-4 py-1">Depreciation Expense</td><td class="text-right">${formatNumber(totalAssetDep)}</td></tr>
                        ${totalIdcAmort > 0 ? `<tr><td class="pl-4 py-1">IDC Amortization Expense</td><td class="text-right">${formatNumber(totalIdcAmort)}</td></tr>` : ''}
                        <tr><td class="pt-6 font-semibold text-navy" colspan="2">Statement of Financial Position:</td></tr>
                        <tr><td class="pl-4 py-1">Underlying Asset Cost</td><td class="text-right">${formatNumber(assetCost)}</td></tr>
                        <tr><td class="pl-4 py-1">Capitalized IDC</td><td class="text-right">${formatNumber(capitalizedIDC)}</td></tr>
                        <tr><td class="pl-4 py-1">Accumulated Depreciation<br/>and Amortization</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">(${formatNumber(accDep)})</td></tr>
                        <tr><td class="pl-4 py-1 font-medium">Net Book Value</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(nbv)}</td></tr>
                        ${data.deferredIncomeLiability > 0 ? `
                        <tr><td class="pt-6 font-semibold text-navy" colspan="2">CURRENT LIABILITIES</td></tr>
                        <tr><td class="pl-4 py-1 font-medium">Deferred Lease Income</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(data.deferredIncomeLiability)}</td></tr>
                        ` : ''}
                    </tbody>
                </table>
            </div>`;
        } else {
            let nilAtReportingDate = data.NetInvestment;
            let lastRow = null;
            let upcomingRow = null;
            for (let r of data.lessorRows) {
                if (r.date <= reportingDate) lastRow = r;
                if (r.date > reportingDate && !upcomingRow) upcomingRow = r;
            }
            
            if (data.isAdvance && upcomingRow && addDays(reportingDate, 1) === upcomingRow.date) {
                nilAtReportingDate = (upcomingRow.openingBalance ?? upcomingRow.opening) + (upcomingRow.interest ?? 0);
            } else if (lastRow) {
                nilAtReportingDate = lastRow.closingBalance ?? lastRow.closing;
            }

            const remainingRows = data.lessorRows.filter((r: any) => r.date > reportingDate);
            const remainingTerm = remainingRows.length > 0 ? (remainingRows.length / (data.frequency as number)) : 0;

            const annualPayment = (parseFloat(inputs.paymentAmount) || 0) * freqMulti;

            let y1=0, y2=0, y3=0, y4=0, y5=0, y6=0;
            remainingRows.forEach((r: any, index: number) => {
                const yearIndex = Math.floor(index / freqMulti);
                if (yearIndex === 0) y1 += r.payment;
                else if (yearIndex === 1) y2 += r.payment;
                else if (yearIndex === 2) y3 += r.payment;
                else if (yearIndex === 3) y4 += r.payment;
                else if (yearIndex === 4) y5 += r.payment;
                else y6 += r.payment;
            });

            let totalPaymentsReceivable = y1+y2+y3+y4+y5+y6; 
            // Wait, we need totalPaymentsReceivable WITHOUT URV for the display, butGIL includes URV.
            // Let's adjust to match the step 4 strictly.
            let totalPaymentsReceivableOnly = 0;
            for (let r of remainingRows) totalPaymentsReceivableOnly += r.payment;

            let gil = totalPaymentsReceivableOnly + data.URV;
            let ufi = gil - nilAtReportingDate;

            let totalInterest = 0;
            for (let r of data.lessorRows) {
                if (data.isAdvance) {
                    const accrualDate = new Date(r.date);
                    accrualDate.setDate(accrualDate.getDate() - 1);
                    const periodStart = new Date(repDateMinus365);
                    const repDateObj = new Date(reportingDate);
                    if (accrualDate >= periodStart && accrualDate <= repDateObj) {
                        totalInterest += r.interest;
                    }
                } else {
                    if (r.date > repDateMinus365 && r.date <= reportingDate) {
                        totalInterest += r.interest;
                    }
                }
            }

            const freqMap: Record<number, string> = {12:'monthly', 4:'quarterly', 1:'annual'};
            const freqText = freqMap[data.frequency as number] || 'periodic';

            const maturityBands = [
                { label: 'Year 1', amount: y1 },
                { label: 'Year 2', amount: y2 },
                { label: 'Year 3', amount: y3 },
                { label: 'Year 4', amount: y4 },
                { label: 'Year 5', amount: y5 },
                { label: 'More than 5 years', amount: y6 }
            ].filter(b => b.amount > 0);

            const totalMaturity = maturityBands.reduce((sum, band) => sum + band.amount, 0);

            html += `
            <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
                <h3 class="font-bold text-md text-navy mb-4 border-b pb-2">Note — Net Investment in Lease</h3>
                <p class="text-sm text-slate-700 dark:text-slate-300 mb-6 leading-relaxed">
                    Lease term ${remainingTerm} years remaining. Rental receivable ${freqText}. Implicit rate ${data.implicitRate}%.
                    As at ${repDateStr}.
                </p>
                <h4 class="font-semibold text-sm text-navy mb-2">MATURITY ANALYSIS</h4>
                <table class="w-full text-sm mb-6 font-tabular-nums">
                    <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                    <tbody>
                        ${maturityBands.map((b, i, arr) => 
                            `<tr><td class="py-1">${b.label}</td><td class="text-right${i === arr.length - 1 ? ' border-b border-slate-300 dark:border-[#343536]' : ''}">${formatNumber(b.amount)}</td></tr>`
                        ).join('')}
                        <tr><td class="py-1 font-medium pt-1">Total</td><td class="text-right font-medium pt-1">${formatNumber(totalMaturity)}</td></tr>
                    </tbody>
                </table>
                
                <h4 class="font-semibold text-sm text-navy mb-2">RECONCILIATION</h4>
                <table class="w-full text-sm font-tabular-nums">
                    <tbody>
                        <tr><td class="py-1">Total lease payments receivable</td><td class="text-right w-32">${formatNumber(totalPaymentsReceivableOnly)}</td></tr>
                        <tr><td class="py-1">Unguaranteed Residual Value</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">${formatNumber(data.URV)}</td></tr>
                        <tr><td class="py-1 font-medium">Gross Investment in Lease (GIL)</td><td class="text-right font-medium">${formatNumber(gil)}</td></tr>
                        <tr><td class="py-1">Less: Unearned Finance Income</td><td class="text-right border-b border-slate-300 dark:border-[#343536]">(${formatNumber(ufi)})</td></tr>
                        <tr><td class="py-1 font-medium">Net Investment in Lease (NIL)</td><td class="text-right font-medium border-b-4 border-double border-slate-400">${formatNumber(nilAtReportingDate)}</td></tr>
                    </tbody>
                </table>
            </div>`;

            let nextPeriodRow = null;
            for (let r of data.lessorRows) {
                if (r.date > reportingDate) {
                    nextPeriodRow = r;
                    break;
                }
            }

            let currentNIL = 0;
            if (nextPeriodRow) {
                if (data.isAdvance) {
                    currentNIL = nextPeriodRow.payment || 0;
                } else {
                    currentNIL = (nextPeriodRow.payment || 0) - (nextPeriodRow.interest || 0);
                }
            }
            let nonCurrentNIL = nilAtReportingDate - currentNIL;

            html += `
            <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
                <div class="text-center mb-6">
                    <h3 class="font-bold text-lg text-navy uppercase">${inputs.classification === 'Finance Lease' || inputs.classification === 'finance' ? 'FINANCE LEASE' : 'OPERATING LEASE'} - ${inputs.frequency.toUpperCase()}</h3>
                    <p class="font-semibold text-slate-700 dark:text-slate-300">Statement of Financial Position (Extract)</p>
                    <p class="text-sm text-slate-500 dark:text-slate-400">As at ${repDateStr}</p>
                </div>
                <table class="w-full text-sm font-tabular-nums">
                    <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                    <tbody>
                        <tr><td class="pt-4 font-semibold text-navy" colspan="2">NON-CURRENT ASSETS</td></tr>
                        <tr><td class="pl-4 py-1">Net Investment in Finance Lease</td><td class="text-right">${formatNumber(nonCurrentNIL)}</td></tr>
                        
                        <tr><td class="pt-6 font-semibold text-navy" colspan="2">CURRENT ASSETS</td></tr>
                        <tr><td class="pl-4 py-1">Net Investment in Finance Lease</td><td class="text-right">${formatNumber(currentNIL)}</td></tr>
                    </tbody>
                </table>
            </div>`;

            html += `
            <div class="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-6 shadow-sm mb-6 print-card">
                <div class="text-center mb-6">
                    <h3 class="font-bold text-lg text-navy uppercase">${inputs.classification === 'Finance Lease' || inputs.classification === 'finance' ? 'FINANCE LEASE' : 'OPERATING LEASE'} - ${inputs.frequency.toUpperCase()}</h3>
                    <p class="font-semibold text-slate-700 dark:text-slate-300">Statement of Comprehensive Income (Extract)</p>
                    <p class="text-sm text-slate-500 dark:text-slate-400">For the year ended ${repDateStr}</p>
                </div>
                <table class="w-full text-sm font-tabular-nums">
                    <thead><tr><th class="text-left pb-2 border-b"></th><th class="text-right pb-2 border-b w-32">${currSym}</th></tr></thead>
                    <tbody>
                        <tr><td class="pt-4 font-semibold text-navy" colspan="2">Finance Income:</td></tr>
                        <tr><td class="pl-4 py-1">Interest Income on Net Investment in Lease</td><td class="text-right">${formatNumber(totalInterest)}</td></tr>
                    </tbody>
                </table>
            </div>`;
        }
    }

    setHtmlContent(html);
    setIsGenerated(true);
  };

  useEffect(() => {
    if (isGenerated && sessionStorage.getItem('auto-print-disclosures') === 'true') {
      sessionStorage.removeItem('auto-print-disclosures');
      setTimeout(() => {
        window.print();
      }, 500); // Give it a bit to render fully
    }
  }, [isGenerated]);

  // Check if we need to auto-generate on load if there's an auto-print flag
  useEffect(() => {
    if (!isGenerated && sessionStorage.getItem('auto-print-disclosures') === 'true' && scheduleStore.lastCalcMode) {
      // If the auto print flag is set but it's not generated yet, try to generate it
      if (entityName && reportingDate) {
        generate();
      }
    }
  }, [isGenerated, entityName, reportingDate]);

  return (
    <div className="relative">
      {!isSignedIn && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-start pt-16 md:justify-center md:pt-0 bg-white/40 dark:bg-black/40 backdrop-blur-[2px] rounded-xl">
          <SignInButton mode="modal">
            <button className="px-6 py-3 bg-[#0B2545] text-white text-sm font-semibold rounded-lg hover:bg-[#134074] transition shadow-md flex items-center gap-2">
              🔒 Sign in to unlock disclosures
            </button>
          </SignInButton>
        </div>
      )}
      <div className={`space-y-6 ${!isSignedIn ? 'filter blur-md pointer-events-none select-none' : ''}`}>
          {!isGenerated ? (
        <div className="text-center py-16 bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] shadow-sm rounded-xl px-6 non-printable">
            <h3 className="text-lg font-bold text-[#0B2545] dark:text-[#D7DADC] mb-2">IFRS 16 Financial Statement Extracts</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">For entity: {entityName || 'Unspecified'} | Reporting Date: {reportingDate || 'Unspecified'}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">Automatically formats quantitative disclosures, ROU asset reconciliations, maturity analyses, and P&L impacts based on current active schedule.</p>
            
            {(!entityName || !reportingDate) && (
              <div className="bg-amber-50 dark:bg-[#1A1A1B] border border-amber-200 dark:border-[#343536] rounded-xl p-4 mb-6 max-w-xl mx-auto text-left">
                <p className="text-xs text-amber-700 dark:text-[#D7DADC] font-medium mb-3 uppercase tracking-wider">
                  Complete these fields to generate your disclosure document
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Entity / Organization Name
                    </label>
                    <input type="text" value={entityName} onChange={e => setEntityName(e.target.value)} placeholder="e.g. Alpha Limited" className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#134074] bg-white dark:placeholder-slate-400 dark:bg-[#272729] dark:border-[#343536] dark:text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Reporting Date
                    </label>
                    <input type="date" value={reportingDate} onChange={e => setReportingDate(e.target.value)} className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#134074] bg-white dark:placeholder-slate-400 dark:bg-[#272729] dark:border-[#343536] dark:text-white dark:[color-scheme:dark]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="max-w-xs mx-auto mb-6 text-left">
                {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
            </div>

            <button onClick={generate} className="bg-[#0B2545] text-white px-8 py-3.5 rounded-lg text-sm font-semibold hover:bg-[#134074] transition shadow-md">
                ▸ Click to Generate Statement Extracts
            </button>
        </div>
        ) : (
        <div className="space-y-6">
            <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] shadow-sm rounded-xl p-5 flex flex-col sm:flex-row justify-between items-center gap-4 non-printable">
                <div>
                    <h2 className="text-lg font-bold text-[#0B2545] dark:text-[#D7DADC]">Financial Statement Extracts</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Audit-ready disclosures prepared per IFRS 16 requirements</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => {
                        window.print();
                    }} className="px-5 py-2.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-[#343536] text-slate-700 dark:text-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-200 transition shadow-sm">🖨️ Print Workpaper</button>
                    <button onClick={() => setIsGenerated(false)} className="px-5 py-2.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-[#343536] text-slate-700 dark:text-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-200 transition shadow-sm">Recalculate</button>
                </div>
            </div>
            
            <div className="overflow-x-auto">
                <div id="printable-disclosures" dangerouslySetInnerHTML={{ __html: htmlContent }} />
            </div>
        </div>
        )}
      </div>
    </div>
  );
}
