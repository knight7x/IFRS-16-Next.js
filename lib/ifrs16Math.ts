import * as XLSX from 'xlsx';
import { scheduleStore } from './store';
import { LesseeInputs, LesseeResult, LessorInputs, LessorResult, SLBInputs, SLBResult, ModificationInputs, JournalEntry, AmortizationRow, ROURow, ModificationResult } from './types';
import { formatDisplayDate, formatNumber, formatAccounting, getCurrencySymbol } from './formatters';

// --- Date Helpers ---
function getClampedDate(baseDateStr: string, monthsToAdd: number): string {
  const parts = baseDateStr.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // 0-indexed
  const day = parseInt(parts[2], 10);

  const targetTotalMonths = year * 12 + month + monthsToAdd;
  const targetYear = Math.floor(targetTotalMonths / 12);
  const targetMonth = targetTotalMonths % 12;

  const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const targetDay = Math.min(day, daysInTargetMonth);

  const yyyy = targetYear.toString();
  const mm = (targetMonth + 1).toString().padStart(2, '0');
  const dd = targetDay.toString().padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

// --- Lessee Engine ---
export function calculateLessee(inputs: LesseeInputs): LesseeResult {
  const leaseTermYears = inputs.leaseTerm;
  const PMT = inputs.leasePayment;
  const f = inputs.frequency === 'Monthly' ? 12 : (inputs.frequency === 'Quarterly' ? 4 : 1);
  const IBR = inputs.ibr;
  const curr = inputs.currency || 'USD';
  const isAdvance = inputs.timing === 'advance';

  const grv = inputs.grv;
  const purchaseOption = inputs.purchaseOption;
  const lesseeIdc = inputs.lesseeIdc;
  const lesseeIncentives = inputs.lesseeIncentives;
  const lesseeDismantling = inputs.lesseeDismantling;
  const usefulLife = inputs.usefulLife;
  const ownershipTransfer = inputs.ownershipTransfer;

  const r = (IBR / 100) / f;
  const n = leaseTermYears * f;

  const commDateStr = inputs.commencementDate;
  const stepMonths = f === 12 ? 1 : (f === 4 ? 3 : 12);
  const isExempt = inputs.exemptionType !== 'none';

  const journalEntries: JournalEntry[] = [];
  const pushJRow = (date: string | null, account: string, debit: number | null, credit: number | null, isCredit: boolean = false) => {
    journalEntries.push({ date: date || '', account, debit, credit, isCredit });
  };
  const pushSpacerRow = () => { journalEntries.push({ date: '', account: '', debit: null, credit: null, isHeader: true, headerText: '---' }); };

  if (isExempt) {
    const totalExpense = PMT * n;
    const expensePerPeriod = totalExpense / n;
    const exemptRows: AmortizationRow[] = [];
    let cumulative = 0;
    
    for (let i = 1; i <= n; i++) {
        cumulative += expensePerPeriod;
        const jDate = getClampedDate(commDateStr, i * stepMonths);
        exemptRows.push({
            period: i,
            date: getClampedDate(commDateStr, (i - 1) * stepMonths),
            openingBalance: 0,
            interest: 0,
            payment: PMT,
            closingBalance: 0,
            // @ts-ignore
            rentExp: expensePerPeriod,
            // @ts-ignore
            cum: cumulative,
            // @ts-ignore
            journalDate: jDate
        });
    }

    exemptRows.forEach((x: any) => {
        pushJRow(x.journalDate, 'Rent Expense', x.rentExp, 0);
        pushJRow(null, 'Cash / Bank', 0, x.payment, true);
        pushSpacerRow();
    });

    return {
        commencementDate: commDateStr,
        periodDates: exemptRows.map((r: any) => r.journalDate),
        PV: 0,
        PMT: PMT,
        n: n,
        isAdvance: isAdvance,
        liabilityRows: exemptRows,
        rouRows: [],
        currency: curr,
        ibr: IBR,
        frequency: f,
        timing: inputs.timing,
        term: leaseTermYears,
        lesseeIdc: 0,
        lesseeIncentives: 0,
        lesseeDismantling: 0,
        ROUAsset: 0,
        isExempt: true,
        journalEntries,
        kpis: {
            initialLiability: totalExpense,
            initialROU: 0,
            totalPayments: totalExpense,
            totalInterest: 0,
            exemptExpense: totalExpense
        }
    };
  }

  const terminalCashFlow = grv + purchaseOption;
  const pvAnnuityFactor = (1 - Math.pow(1 + r, -n)) / r;
  let PV;
  if (isAdvance) {
      PV = (PMT * pvAnnuityFactor * (1 + r)) + (terminalCashFlow / Math.pow(1 + r, n));
  } else {
      PV = (PMT * pvAnnuityFactor) + (terminalCashFlow / Math.pow(1 + r, n));
  }

  const ROUAsset = PV + lesseeIdc - lesseeIncentives + lesseeDismantling;

  let depPeriods = n;
  if ((purchaseOption > 0 || ownershipTransfer) && usefulLife > 0) {
      depPeriods = Math.round(usefulLife * f);
  }
  const depPerPeriod = ROUAsset / depPeriods;

  const liabilityRows: AmortizationRow[] = [];
  let openingBalance = PV;
  let totalInterest = 0;

  if (isAdvance) {
      const firstPayment = PMT;
      const day1Closing = PV - firstPayment;
      liabilityRows.push({
          date: '',
          period: 1,
          openingBalance: PV,
          interest: 0,
          payment: firstPayment,
          closingBalance: day1Closing
      });
      openingBalance = day1Closing;

      for (let i = 2; i <= n; i++) {
          const interest = openingBalance * r;
          const currentPMT = PMT;
          let closing = openingBalance + interest - currentPMT;
          if (i === n && terminalCashFlow === 0) {
              closing = 0;
          }
          totalInterest += interest;

          liabilityRows.push({
              date: '',
              period: i,
              openingBalance: openingBalance,
              interest: interest,
              payment: currentPMT,
              closingBalance: closing
          });
          openingBalance = closing;
      }
  } else {
      for (let i = 1; i <= n; i++) {
          const interest = openingBalance * r;
          let currentPMT = PMT;
          if (i === n && purchaseOption > 0) {
              currentPMT = PMT + purchaseOption;
          }
          let closing = openingBalance + interest - currentPMT;
          if (i === n) {
              closing = 0.00;
          }
          totalInterest += interest;

          liabilityRows.push({
              date: '',
              period: i,
              openingBalance: openingBalance,
              interest: interest,
              payment: currentPMT,
              closingBalance: closing
          });

          openingBalance = closing;
      }
  }

  if ((purchaseOption > 0 || grv > 0) && !(!isAdvance && purchaseOption > 0)) {
      const finalPayment = terminalCashFlow;
      const finalInterest = isAdvance ? (openingBalance * r) : 0;
      const finalPrincipal = finalPayment - finalInterest;
      const finalClosing = 0;

      const lastRegJDate = getClampedDate(commDateStr, n * stepMonths);
      const periodEnd = new Date(lastRegJDate);
      periodEnd.setDate(periodEnd.getDate() - 1);
      const yyyy = periodEnd.getFullYear();
      const mm = String(periodEnd.getMonth() + 1).padStart(2, '0');
      const dd = String(periodEnd.getDate()).padStart(2, '0');
      const contractEndDate = `${yyyy}-${mm}-${dd}`;

      totalInterest += finalInterest;

      liabilityRows.push({
          date: contractEndDate,
          period: n + 1,
          openingBalance: openingBalance,
          interest: finalInterest,
          payment: finalPayment,
          principal: finalPrincipal,
          closingBalance: finalClosing,
          opening: openingBalance,
          closing: finalClosing,
          // @ts-ignore
          journalDate: contractEndDate
      });
  }

  const rouRows: ROURow[] = [];
  let openingROU = ROUAsset;

  for (let i = 1; i <= depPeriods; i++) {
      let dep, closingROU;

      if (i < depPeriods) {
          dep = depPerPeriod;
          closingROU = openingROU - dep;
      } else {
          dep = openingROU;
          closingROU = 0;
      }

      rouRows.push({
          date: '',
          period: i,
          opening: openingROU,
          depreciation: dep,
          closing: closingROU
      });

      openingROU = closingROU;
  }

  const periodDates = [];
  const maxPeriods = Math.max(n, depPeriods);
  for (let p = 0; p < maxPeriods; p++) {
      const dateStr = getClampedDate(commDateStr, p * stepMonths);
      let jDateStr = getClampedDate(commDateStr, (p + 1) * stepMonths);
      
      const periodEnd = new Date(jDateStr);
      periodEnd.setDate(periodEnd.getDate() - 1);
      const yyyy = periodEnd.getFullYear();
      const mm = String(periodEnd.getMonth() + 1).padStart(2, '0');
      const dd = String(periodEnd.getDate()).padStart(2, '0');
      jDateStr = `${yyyy}-${mm}-${dd}`;

      let rowDateStr = dateStr;
      if (!isAdvance) {
          const nextStart = new Date(commDateStr + 'T00:00:00');
          nextStart.setMonth(nextStart.getMonth() + ((p + 1) * stepMonths));
          const pEnd = new Date(nextStart);
          pEnd.setDate(pEnd.getDate() - 1);
          const pY = pEnd.getFullYear();
          const pM = String(pEnd.getMonth() + 1).padStart(2, '0');
          const pD = String(pEnd.getDate()).padStart(2, '0');
          rowDateStr = `${pY}-${pM}-${pD}`;
      }

      periodDates.push({ date: rowDateStr, journalDate: jDateStr });
      if (p < n) {
          liabilityRows[p].date = rowDateStr;
          (liabilityRows[p] as any).journalDate = jDateStr;
      }
      if (p < depPeriods) {
          rouRows[p].date = rowDateStr;
      }
  }

  let modData: ModificationResult | null = null;
  let additionalLeaseData = null;

  if (inputs.modification && inputs.modification.modDate) {
      const mod = inputs.modification;
      const modType = mod.modType;
      const modDateStr = mod.modDate;

      if (modType === 'scope_increase_separate') {
          const newPMT = mod.newPayment;
          const revTerm = mod.newTerm;
          const newIBR = mod.newIBR;
          
          const new_f = f;
          const new_r = (newIBR / 100) / new_f;
          const new_n = Math.round(revTerm * new_f);

          let NewPV;
          if (isAdvance) {
              NewPV = (newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r) * (1 + new_r);
          } else {
              NewPV = newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r;
          }

          const newROUAsset = NewPV;
          const new_depPerPeriod = newROUAsset / new_n;

          const addLiabilityRows: AmortizationRow[] = [];
          let openBal = NewPV;
          let addInterestTotal = 0;

          for (let i = 1; i <= new_n; i++) {
              let interest, principal, closing;
              if (i < new_n) {
                  if (isAdvance) {
                      interest = (openBal - newPMT) * new_r;
                  } else {
                      interest = openBal * new_r;
                  }
                  principal = newPMT - interest;
                  closing = openBal - principal;
              } else {
                  closing = 0.00;
                  if (isAdvance) {
                      interest = (openBal < newPMT) ? 0 : Math.abs(openBal - newPMT) * new_r;
                  } else {
                      interest = openBal * new_r;
                  }
                  interest = Math.round(interest * 100) / 100;
                  principal = openBal;
              }
              if (Math.abs(closing) < 0.0001) closing = 0.00;
              if (Math.abs(interest) < 0.0001) interest = 0.00;
              if (Math.abs(openBal) < 0.0001) openBal = 0.00;

              addInterestTotal += interest;
              let jDate = getClampedDate(modDateStr, i * stepMonths);
              const periodEnd = new Date(jDate);
              periodEnd.setDate(periodEnd.getDate() - 1);
              const yyyy = periodEnd.getFullYear();
              const mm = String(periodEnd.getMonth() + 1).padStart(2, '0');
              const dd = String(periodEnd.getDate()).padStart(2, '0');
              jDate = `${yyyy}-${mm}-${dd}`;

              addLiabilityRows.push({
                  period: i,
                  date: getClampedDate(modDateStr, (i - 1) * stepMonths),
                  openingBalance: openBal,
                  opening: openBal,
                  interest: interest,
                  payment: newPMT,
                  closingBalance: closing,
                  closing: closing,
                  // @ts-ignore
                  journalDate: jDate
              });
              openBal = closing;
          }

          const addRouRows: ROURow[] = [];
          let openROU = newROUAsset;

          for (let i = 1; i <= new_n; i++) {
              let dep, closingROU;
              if (i < new_n) {
                  dep = new_depPerPeriod;
                  closingROU = openROU - dep;
              } else {
                  dep = openROU;
                  closingROU = 0;
              }
              let jDate = getClampedDate(modDateStr, i * stepMonths);
              const periodEnd = new Date(jDate);
              periodEnd.setDate(periodEnd.getDate() - 1);
              const yyyy = periodEnd.getFullYear();
              const mm = String(periodEnd.getMonth() + 1).padStart(2, '0');
              const dd = String(periodEnd.getDate()).padStart(2, '0');
              jDate = `${yyyy}-${mm}-${dd}`;

              addRouRows.push({
                  period: i,
                  date: getClampedDate(modDateStr, (i - 1) * stepMonths),
                  opening: openROU,
                  depreciation: dep,
                  closing: closingROU,
                  // @ts-ignore
                  journalDate: jDate
              });
              openROU = closingROU;
          }

          additionalLeaseData = {
              modDate: modDateStr,
              PV: NewPV,
              ROUAsset: newROUAsset,
              adjustedROU: newROUAsset,
              PMT: newPMT,
              newPMT: newPMT,
              newIBR: newIBR || r * f * 100,
              newR: new_r,
              newTerm: revTerm,
              n: new_n,
              new_n: new_n,
              liabilityRows: addLiabilityRows,
              postModRows: addLiabilityRows,
              rouRows: addRouRows,
              postModROURows: addRouRows
          };
      } else {
          let lastIdx = 0;
          for (let i = 0; i < liabilityRows.length; i++) {
              const start_date = liabilityRows[i].date;
              const next_start_date = (liabilityRows[i] as any).journalDate;
              if (modDateStr >= start_date && modDateStr < next_start_date) {
                  lastIdx = i;
                  break;
              }
              if (modDateStr >= next_start_date) {
                  lastIdx = i + 1;
              }
          }
          if (lastIdx >= liabilityRows.length) lastIdx = liabilityRows.length - 1;

          const oldRow = liabilityRows[lastIdx];
          const OpeningBalance = oldRow.openingBalance!;
          const period_start_date = oldRow.date;
          const next_period_start_date = (oldRow as any).journalDate;

          const pStartDate = new Date(period_start_date + 'T00:00:00Z');
          const pNextDate  = new Date(next_period_start_date + 'T00:00:00Z');
          const mDate      = new Date(modDateStr + 'T00:00:00Z');

          const days_elapsed = Math.max(0, Math.round((mDate.getTime() - pStartDate.getTime()) / (1000 * 60 * 60 * 24)));
          const days_in_period = Math.max(1, Math.round((pNextDate.getTime() - pStartDate.getTime()) / (1000 * 60 * 60 * 24)));
          const elapsed_fraction = days_elapsed / days_in_period;

          const BalanceAtMod = OpeningBalance * Math.pow(1 + r, elapsed_fraction);

          let priorDepreciation = 0;
          let rouLastIdx = 0;
          for (let i = 0; i < rouRows.length; i++) {
              if (modDateStr >= rouRows[i].date) {
                  rouLastIdx = i;
              }
          }
          for (let i = 0; i < rouLastIdx; i++) priorDepreciation += rouRows[i].depreciation;
          
          const currentPeriodDepreciation = rouRows[rouLastIdx].depreciation;
          const depreciation_to_date = priorDepreciation + (elapsed_fraction * currentPeriodDepreciation);
          const CarryingValue = ROUAsset - depreciation_to_date;

          let NewPV = 0;
          let LiabilityAdjustment = 0;
          let AdjustedROU = 0;
          let Liab_reduction = 0;
          let ROU_reduction = 0;
          let GainLoss = 0;
          let RemeasurementAdj = 0;
          let scope = 1;
          let penalty = 0;

          let new_f = f;
          let new_r = r;
          let new_n = n - lastIdx;
          let newPMT = PMT;

          if (modType === 'reassessment_cpi') {
              newPMT = mod.newPayment;
              new_r = r; 
              new_n = n - lastIdx;
              if (isAdvance) {
                  NewPV = (newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r) * (1 + new_r);
              } else {
                  NewPV = newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r;
              }
              LiabilityAdjustment = NewPV - BalanceAtMod;
              AdjustedROU = CarryingValue + LiabilityAdjustment;
          } else if (modType === 'reassessment_floating') {
              newPMT = mod.newPayment;
              new_r = (mod.newIBR / 100) / f;
              new_n = n - lastIdx;
              if (isAdvance) {
                  NewPV = (newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r) * (1 + new_r);
              } else {
                  NewPV = newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r;
              }
              LiabilityAdjustment = NewPV - BalanceAtMod;
              AdjustedROU = CarryingValue + LiabilityAdjustment;
          } else if (modType === 'reassessment_term' || modType === 'standard' || modType === 'scope_increase_modify') {
              newPMT = mod.newPayment;
              new_r = (mod.newIBR / 100) / f;
              new_n = Math.round(mod.newTerm * f);
              if (isAdvance) {
                  NewPV = (newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r) * (1 + new_r);
              } else {
                  NewPV = newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r;
              }
              LiabilityAdjustment = NewPV - BalanceAtMod;
              AdjustedROU = CarryingValue + LiabilityAdjustment;
          } else if (modType === 'mixed_modification') {
              scope = mod.scopePct / 100;
              const remainingN = n - lastIdx;
              
              let pv_orig_reduced = 0;
              if (isAdvance) {
                  pv_orig_reduced = (1 - scope) * PMT * ((1 - Math.pow(1 + r, -remainingN)) / r) * (1 + r);
              } else {
                  pv_orig_reduced = (1 - scope) * PMT * ((1 - Math.pow(1 + r, -remainingN)) / r);
              }
              
              Liab_reduction = BalanceAtMod - pv_orig_reduced;
              ROU_reduction = CarryingValue * scope;
              GainLoss = Liab_reduction - ROU_reduction;
              
              let liab_post_step1 = pv_orig_reduced;
              let rou_post_step1 = CarryingValue - ROU_reduction;
              
              new_r = (mod.newIBR / 100) / f;
              new_n = Math.round(mod.newTerm * f);
              newPMT = mod.newPayment ? mod.newPayment : (1 - scope) * PMT;
              
              if (isAdvance) {
                  NewPV = (newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r) * (1 + new_r);
              } else {
                  NewPV = newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r;
              }
              
              RemeasurementAdj = NewPV - liab_post_step1;
              AdjustedROU = rou_post_step1 + RemeasurementAdj;
              LiabilityAdjustment = -Liab_reduction + RemeasurementAdj; 
          } else if (modType === 'termination') {
              scope = mod.scopePct / 100;
              penalty = mod.penalty || 0;
              
              Liab_reduction = BalanceAtMod * scope;
              ROU_reduction = CarryingValue * scope;
              GainLoss = Liab_reduction - ROU_reduction - penalty;

              if (scope < 1) {
                  newPMT = mod.newPayment;
                  const revTerm = mod.newTerm;
                  const newIBR = mod.newIBR;
                  
                  new_r = (newIBR / 100) / new_f;
                  new_n = Math.round(revTerm * new_f);

                  if (isAdvance) {
                      NewPV = (newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r) * (1 + new_r);
                  } else {
                      NewPV = newPMT * (1 - Math.pow(1 + new_r, -new_n)) / new_r;
                  }
                  RemeasurementAdj = NewPV - (BalanceAtMod - Liab_reduction);
                  AdjustedROU = (CarryingValue - ROU_reduction) + RemeasurementAdj;
                  LiabilityAdjustment = -Liab_reduction + RemeasurementAdj;
              } else {
                  NewPV = 0;
                  AdjustedROU = 0;
                  LiabilityAdjustment = -BalanceAtMod;
                  new_n = 0;
              }
          }

          const new_depPerPeriod = new_n > 0 ? AdjustedROU / new_n : 0;

          const postLiabilityRows: AmortizationRow[] = [];
          let openBal = NewPV;
          let postInterestTotal = 0;

          for (let i = 1; i <= new_n; i++) {
              let interest, principal, closing;
              if (i < new_n) {
                  if (isAdvance) {
                      interest = (openBal - newPMT) * new_r;
                  } else {
                      interest = openBal * new_r;
                  }
                  principal = newPMT - interest;
                  closing = openBal - principal;
              } else {
                  closing = 0.00;
                  if (isAdvance) {
                      interest = (openBal < newPMT) ? 0 : Math.abs(openBal - newPMT) * new_r;
                  } else {
                      interest = openBal * new_r;
                  }
                  interest = Math.round(interest * 100) / 100;
                  principal = openBal;
              }
              if (Math.abs(closing) < 0.0001) closing = 0.00;
              if (Math.abs(interest) < 0.0001) interest = 0.00;
              if (Math.abs(openBal) < 0.0001) openBal = 0.00;

              postInterestTotal += interest;
              const rDate = getClampedDate(modDateStr, (i - 1) * stepMonths);
              let jDate = getClampedDate(modDateStr, i * stepMonths);
              const periodEnd = new Date(jDate);
              periodEnd.setDate(periodEnd.getDate() - 1);
              const yyyy = periodEnd.getFullYear();
              const mm = String(periodEnd.getMonth() + 1).padStart(2, '0');
              const dd = String(periodEnd.getDate()).padStart(2, '0');
              jDate = `${yyyy}-${mm}-${dd}`;

              postLiabilityRows.push({
                  period: i,
                  date: rDate,
                  openingBalance: openBal,
                  opening: openBal,
                  interest: interest,
                  payment: newPMT,
                  closingBalance: closing,
                  closing: closing,
                  // @ts-ignore
                  journalDate: jDate
              });

              openBal = closing;
          }

          const postRouRows: ROURow[] = [];
          let openROU = AdjustedROU;

          for (let i = 1; i <= new_n; i++) {
              let dep, closingROU;
              if (i < new_n) {
                  dep = new_depPerPeriod;
                  closingROU = openROU - dep;
              } else {
                  dep = openROU;
                  closingROU = 0;
              }

              const rDate = getClampedDate(modDateStr, (i - 1) * stepMonths);
              let jDate = getClampedDate(modDateStr, i * stepMonths);
              const periodEnd = new Date(jDate);
              periodEnd.setDate(periodEnd.getDate() - 1);
              const yyyy = periodEnd.getFullYear();
              const mm = String(periodEnd.getMonth() + 1).padStart(2, '0');
              const dd = String(periodEnd.getDate()).padStart(2, '0');
              jDate = `${yyyy}-${mm}-${dd}`;

              postRouRows.push({
                  period: i,
                  date: rDate,
                  opening: openROU,
                  depreciation: dep,
                  closing: closingROU,
                  // @ts-ignore
                  journalDate: jDate
              });

              openROU = closingROU;
          }

          modData = {
              modType: modType,
              modDate: modDateStr,
              lastIdx: lastIdx,
              rouLastIdx: rouLastIdx,
              BalanceAtMod: BalanceAtMod,
              NewPV: NewPV,
              LiabilityAdjustment: LiabilityAdjustment,
              CarryingValue: CarryingValue,
              AdjustedROU: AdjustedROU,
              adjustedROU: AdjustedROU,
              newPMT: newPMT,
              newIBR: mod.newIBR || r * f * 100,
              newR: new_r,
              newTerm: mod.newTerm || (new_n / f),
              new_n: new_n,
              postLiabilityRows: postLiabilityRows,
              postModRows: postLiabilityRows,
              postRouRows: postRouRows,
              postModROURows: postRouRows,
              postInterestTotal: postInterestTotal,
              scope: scope,
              penalty: penalty,
              Liab_reduction: Liab_reduction,
              rouDecrease: ROU_reduction,
              ROU_reduction: ROU_reduction,
              GainLoss: GainLoss,
              RemeasurementAdj: RemeasurementAdj,
              step2Adjustment: RemeasurementAdj
          };
      }
  }

  // --- Journal Entries ---
  pushJRow(commDateStr, 'Right-of-Use (ROU) Asset', ROUAsset, null, false);
  pushJRow(null, 'Lease Liability', null, PV, true);
  
  if (lesseeIdc > 0) {
      pushJRow(commDateStr, 'Right-of-Use (ROU) Asset', lesseeIdc, null, false);
      pushJRow(null, 'Cash / Bank', null, lesseeIdc, true);
  }
  if (lesseeIncentives > 0) {
      pushJRow(commDateStr, 'Cash / Bank', lesseeIncentives, null, false);
      pushJRow(null, 'Right-of-Use (ROU) Asset', null, lesseeIncentives, true);
  }
  if (lesseeDismantling > 0) {
      pushJRow(commDateStr, 'Right-of-Use (ROU) Asset', lesseeDismantling, null, false);
      pushJRow(null, 'Provision for Dismantling', null, lesseeDismantling, true);
  }
  if (isAdvance) {
      pushJRow(commDateStr, 'Lease Liability', PMT, null, false);
      pushJRow(null, 'Cash / Bank', null, PMT, true);
  }
  pushSpacerRow();

  if (!modData) {
      for (let p = 0; p < n; p++) {
          const lRow = liabilityRows[p];
          const rRow = rouRows[p];
          const periodNum = p + 1;
          const rowDateStr = (lRow as any).journalDate;

          const periodStartDate = lRow.date;
          const periodEndDate = rowDateStr;
          const timing = isAdvance ? 'Advance' : 'Arrears';
          let paymentDate = timing === 'Advance' ? periodStartDate : periodEndDate;

          pushJRow(rowDateStr, 'Interest Expense', lRow.interest!, null, false);
          pushJRow(null, 'Lease Liability', null, lRow.interest!, true);

          if (!(isAdvance && periodNum === 1)) {
              pushJRow(paymentDate, 'Lease Liability', lRow.payment!, null, false);
              pushJRow(null, 'Cash / Bank', null, lRow.payment!, true);
          }

          if (rRow) {
              pushJRow(rowDateStr, 'Depreciation Expense', rRow.depreciation, null, false);
              pushJRow(null, 'Accumulated Depreciation — ROU Asset', null, rRow.depreciation, true);
          }

          if (p < n - 1) {
              pushSpacerRow();
          }
      }
      if ((purchaseOption > 0 || grv > 0) && !(!isAdvance && purchaseOption > 0)) {
          pushSpacerRow();
          const finalRow = liabilityRows[n];
          pushJRow(finalRow.date, 'Interest Expense', finalRow.interest!, null, false);
          pushJRow(null, 'Lease Liability', null, finalRow.interest!, true);
          pushJRow(finalRow.date, 'Lease Liability', finalRow.payment!, null, false);
          pushJRow(null, 'Cash / Bank', null, finalRow.payment!, true);
      }
      for (let p = n; p < depPeriods; p++) {
          const rRow = rouRows[p];
          pushJRow(rRow.date, 'Depreciation Expense', rRow.depreciation, null, false);
          pushJRow(null, 'Accumulated Depreciation — ROU Asset', null, rRow.depreciation, true);
          if (p < depPeriods - 1) pushSpacerRow();
      }
  } else {
      for (let p = 0; p < liabilityRows.length; p++) {
          const lRow = liabilityRows[p];
          const rRow = rouRows[p];
          if (!lRow || lRow.date >= modData.modDate) break;
          const periodNum = p + 1;
          const rowDateStr = (lRow as any).journalDate;

          const periodStartDate = lRow.date;
          const periodEndDate = rowDateStr;
          const timing = isAdvance ? 'Advance' : 'Arrears';
          let paymentDate = timing === 'Advance' ? periodStartDate : periodEndDate;

          pushJRow(rowDateStr, 'Interest Expense', lRow.interest!, null, false);
          pushJRow(null, 'Lease Liability', null, lRow.interest!, true);

          const isModReplacedPayment = modData && isAdvance && (lRow as any).journalDate >= modData.modDate;
          if (!(isAdvance && periodNum === 1) && !isModReplacedPayment) {
              pushJRow(paymentDate, 'Lease Liability', lRow.payment!, null, false);
              pushJRow(null, 'Cash / Bank', null, lRow.payment!, true);
          }

          if (rRow) {
              pushJRow(rowDateStr, 'Depreciation Expense', rRow.depreciation, null, false);
              pushJRow(null, 'Accumulated Depreciation — ROU Asset', null, rRow.depreciation, true);
          }

          pushSpacerRow();
      }

      pushJRow(null, `--- Lease Modified: ${formatDisplayDate(modData.modDate)} ---`, null, null, false);

      if (modData.modType === 'mixed_modification') {
          pushJRow(modData.modDate, 'Lease Liability', modData.Liab_reduction, null, false);
          pushJRow(null, 'Right-of-Use (ROU) Asset', null, modData.ROU_reduction, true);
          if (modData.GainLoss > 0.005) {
              pushJRow(null, 'Gain on Modification', null, modData.GainLoss, true);
          } else if (modData.GainLoss < -0.005) {
              pushJRow(null, 'Loss on Modification', Math.abs(modData.GainLoss), null, false);
          }
          pushSpacerRow();
          
          if (Math.abs(modData.RemeasurementAdj) > 0.005) {
              if (modData.RemeasurementAdj > 0) {
                  pushJRow(modData.modDate, 'Right-of-Use (ROU) Asset', modData.RemeasurementAdj, null, false);
                  pushJRow(null, 'Lease Liability', null, modData.RemeasurementAdj, true);
              } else {
                  pushJRow(modData.modDate, 'Lease Liability', Math.abs(modData.RemeasurementAdj), null, false);
                  pushJRow(null, 'Right-of-Use (ROU) Asset', null, Math.abs(modData.RemeasurementAdj), true);
              }
              pushSpacerRow();
          }
      } else if (modData.modType === 'termination') {
          pushJRow(modData.modDate, 'Lease Liability', modData.Liab_reduction, null, false);
          pushJRow(null, 'Right-of-Use (ROU) Asset', null, modData.ROU_reduction, true);
          if (modData.penalty > 0) {
              pushJRow(null, 'Cash / Bank', null, modData.penalty, true);
          }
          if (modData.GainLoss > 0.005) {
              pushJRow(null, 'Gain on Lease Termination', null, modData.GainLoss, true);
          } else if (modData.GainLoss < -0.005) {
              pushJRow(null, 'Loss on Lease Termination', Math.abs(modData.GainLoss), null, false);
          }
          
          if (modData.scope < 1 && Math.abs(modData.RemeasurementAdj) > 0.005) {
              if (modData.RemeasurementAdj > 0) {
                  pushJRow(null, 'Right-of-Use (ROU) Asset', modData.RemeasurementAdj, null, false);
                  pushJRow(null, 'Lease Liability', null, modData.RemeasurementAdj, true);
              } else {
                  pushJRow(null, 'Lease Liability', Math.abs(modData.RemeasurementAdj), null, false);
                  pushJRow(null, 'Right-of-Use (ROU) Asset', null, Math.abs(modData.RemeasurementAdj), true);
              }
          }
          pushSpacerRow();
      } else {
          const adj = modData.LiabilityAdjustment;
          if (Math.abs(adj) > 0.005) {
              if (adj > 0) {
                  pushJRow(modData.modDate, 'Right-of-Use (ROU) Asset', adj, null, false);
                  pushJRow(null, 'Lease Liability', null, adj, true);
              } else {
                  pushJRow(modData.modDate, 'Lease Liability', Math.abs(adj), null, false);
                  pushJRow(null, 'Right-of-Use (ROU) Asset', null, Math.abs(adj), true);
              }
              pushSpacerRow();
          }
      }

      for (let p = 0; p < modData.postLiabilityRows.length; p++) {
          const lRow = modData.postLiabilityRows[p];
          const rRow = modData.postRouRows[p];
          const isLastPeriod = (p === modData.postLiabilityRows.length - 1);
          const entryDateStr = (lRow as any).journalDate;

          pushJRow(entryDateStr, 'Interest Expense', lRow.interest!, null, false);
          pushJRow(null, 'Lease Liability', null, lRow.interest!, true);

          if (rRow) {
              pushJRow(entryDateStr, 'Depreciation Expense', rRow.depreciation, null, false);
              pushJRow(null, 'Accumulated Depreciation — ROU Asset', null, rRow.depreciation, true);
          }

          const periodStartDate = lRow.date;
          const periodEndDate = entryDateStr;
          const timing = isAdvance ? 'Advance' : 'Arrears';
          let paymentDate = timing === 'Advance' ? periodStartDate : periodEndDate;

          pushJRow(paymentDate, 'Lease Liability', lRow.payment!, null, false);
          pushJRow(null, 'Cash / Bank', null, lRow.payment!, true);

          if (p < modData.postLiabilityRows.length - 1) {
              pushSpacerRow();
          }
      }
  }

  // --- KPIs ---
  let totalPayKPI = (PMT * n) + terminalCashFlow;
  let totalIntKPI = totalInterest;
  if (modData) {
      let prePay = (modData.lastIdx + 1) * PMT;
      let preInt = 0;
      for (let i = 0; i <= modData.lastIdx; i++) {
          preInt += liabilityRows[i].interest!;
      }
      totalPayKPI = prePay + (modData.new_n * modData.newPMT);
      totalIntKPI = preInt + modData.postInterestTotal;
  }

  return {
    commencementDate: commDateStr,
    periodDates: periodDates,
    PV: PV,
    PMT: PMT,
    n: n,
    isAdvance: isAdvance,
    liabilityRows: liabilityRows,
    rouRows: rouRows,
    modData: modData,
    additionalLeaseData: additionalLeaseData,
    currency: curr,
    ibr: IBR,
    frequency: f,
    timing: inputs.timing,
    term: leaseTermYears,
    lesseeIdc: lesseeIdc,
    lesseeIncentives: lesseeIncentives,
    lesseeDismantling: lesseeDismantling,
    ROUAsset: ROUAsset,
    journalEntries,
    kpis: {
      initialLiability: PV,
      initialROU: ROUAsset,
      totalPayments: totalPayKPI,
      totalInterest: totalIntKPI
    }
  };
}

// --- Lessor Engine ---
export function calculateLessor(inputs: LessorInputs): LessorResult {
  const classification = inputs.classification;
  const term = inputs.term;
  const PMT = inputs.paymentAmount;
  const f = inputs.frequency === 'Monthly' ? 12 : (inputs.frequency === 'Quarterly' ? 4 : 1);
  const curr = inputs.currency || 'USD';
  const isAdvance = inputs.timing === 'advance';
  const commDateStr = inputs.commencementDate;
  const n = Math.round(term * f);
  const stepMonths = f === 12 ? 1 : (f === 4 ? 3 : 12);

  const useCustomSchedule = inputs.useCustomSchedule;
  const customPaymentsStr = inputs.customPayments;
  let customPaymentArr: number[] = [];
  if (useCustomSchedule && customPaymentsStr) {
      customPaymentArr = customPaymentsStr.split(',').map(s => parseFloat(s.trim())).filter(num => !isNaN(num));
  }

  const journalEntries: JournalEntry[] = [];
  const pushJRow = (date: string | null, account: string, debit: number | null, credit: number | null, isCredit: boolean = false) => {
    journalEntries.push({ date: date || '', account, debit, credit, isCredit });
  };
  const pushSpacerRow = () => { journalEntries.push({ date: '', account: '', debit: null, credit: null, isHeader: true, headerText: '---' }); };

  if (classification === 'operating') {
      const assetCost = inputs.assetCost;
      const usefulLife = inputs.usefulLife;
      const residualValue = inputs.residualValue;
      const idc = inputs.operatingIdc;

      let totalRentalIncome = PMT * n;
      let year1Multiplier = 1.0;
      let periodicIncome = 0;

      if (useCustomSchedule && customPaymentArr.length > 0) {
          totalRentalIncome = customPaymentArr.reduce((a, b) => a + b, 0);

          const commencementDate = new Date(inputs.commencementDate);
          const rDateVal = (inputs as any).reportingDate || scheduleStore.globalReportingDate || '2026-12-31';
          const reportingDate = new Date(rDateVal);
          
          const monthsActive = 
            (reportingDate.getFullYear() - 
             commencementDate.getFullYear()) * 12 +
            (reportingDate.getMonth() - 
             commencementDate.getMonth()) + 1;
          
          year1Multiplier = isNaN(monthsActive) ? 1.0 : Math.min(monthsActive / 12, 1);

          const netTotalIncome = totalRentalIncome - (inputs.leaseIncentives || 0);
          const leaseTerm = term || 1;
          const annualStraightLineIncome = netTotalIncome / leaseTerm;
          const year1IncomeRecognized = annualStraightLineIncome * year1Multiplier;

          periodicIncome = annualStraightLineIncome;
      } else {
          const commencementDate = commDateStr;
          const rDateVal = (inputs as any).reportingDate || scheduleStore.globalReportingDate || '2026-12-31';
          const reportingDate = new Date(rDateVal);
          const d1 = new Date(commencementDate);
          const d2 = reportingDate;
          const year1MonthsActive = Math.max(1, Math.min(12, (d2.getFullYear() - d1.getFullYear()) * 12 + d2.getMonth() - d1.getMonth() + 1));
          year1Multiplier = isNaN(year1MonthsActive) ? 1.0 : year1MonthsActive / 12;

          const totalNetIncome = totalRentalIncome - (inputs.leaseIncentives || 0);
          periodicIncome = totalNetIncome / n;
      }

      const totalNetIncome = totalRentalIncome - (inputs.leaseIncentives || 0);
      
      const isReducingBalance = inputs.depreciationMethod === 'Reducing Balance';
      const depreciableBase = assetCost + idc;
      const depRate = usefulLife;
      const salvageValue = residualValue;
      const annualDep = isReducingBalance
          ? depreciableBase * (depRate / 100)
          : (depreciableBase - salvageValue) / usefulLife;
      const year1Dep = annualDep * year1Multiplier;

      const depreciableAmount = Math.max(0, depreciableBase - salvageValue);
      const totalDeprecPeriods = isReducingBalance ? n : Math.round(usefulLife * f);
      const slDepPerPeriod = totalDeprecPeriods > 0 ? depreciableAmount / totalDeprecPeriods : 0;
      const assetDepPerYear = annualDep; // Used as fallback or for KPIs
      const idcAmortPerYear = 0; // IDC is capitalized inside depreciableBase, no separate amortization

      // DATE PARSING & MULTIPLIER FOR YEAR 1:
      const commencementDate = commDateStr;
      const reportingDate = (inputs as any).reportingDate || scheduleStore.globalReportingDate || '2026-12-31';

      const lessorRows: AmortizationRow[] = [];
      let opBal = 0;
      for (let i = 1; i <= n; i++) {
          const dateStr = isAdvance ? getClampedDate(commDateStr, (i - 1) * stepMonths) : addDays(getClampedDate(commDateStr, i * stepMonths), -1);
          const jDateStr = getClampedDate(commDateStr, i * stepMonths);
          const cashRec = (useCustomSchedule && customPaymentArr.length >= i) ? customPaymentArr[i - 1] : PMT;
          let incRec = periodicIncome;
          if (i === 1) {
              incRec = periodicIncome * year1Multiplier;
          }
          const netChange = incRec - cashRec;
          const clBal = opBal + netChange;

          lessorRows.push({
              period: i,
              date: dateStr,
              openingBalance: opBal,
              opening: opBal,
              income: incRec,
              cash: cashRec,
              netChange: netChange,
              closingBalance: clBal,
              closing: clBal,
              // @ts-ignore
              journalDate: jDateStr
          });
          opBal = clBal;
      }

      const depRows: any[] = [];
      let assetBal = depreciableBase;
      let idcBal = 0;
      const depSchedulePeriods = Math.max(n, totalDeprecPeriods);
      for (let i = 1; i <= depSchedulePeriods; i++) {
          const dateStr = isAdvance ? getClampedDate(commDateStr, (i - 1) * stepMonths) : addDays(getClampedDate(commDateStr, i * stepMonths), -1);
          
          let depCharge = 0;
          if (i <= totalDeprecPeriods) {
              if (isReducingBalance) {
                  depCharge = assetBal * (usefulLife / 100) * (1 / f);
              } else {
                  depCharge = (i === totalDeprecPeriods) ? (assetBal - residualValue) : slDepPerPeriod;
              }
              if (i === 1) {
                  depCharge = depCharge * year1Multiplier;
              }
              if (assetBal - depCharge < residualValue) {
                  depCharge = assetBal - residualValue;
              }
          }
          const clAsset = assetBal - depCharge;

          let idcCharge = 0;
          if (i <= n) {
              idcCharge = (i === n) ? idcBal : idcAmortPerYear;
          }
          const clIdc = idcBal - idcCharge;

          depRows.push({ 
              period: i, 
              date: dateStr, 
              opening: assetBal + idcBal, 
              depreciation: depCharge + idcCharge, 
              closing: clAsset + clIdc,
              assetDep: depCharge,
              idcAmort: idcCharge
          });
          assetBal = clAsset;
          idcBal = clIdc;
      }

      if (idc > 0) {
          pushJRow(commDateStr, 'Leased Asset — IDC', idc, null, false);
          pushJRow(null, 'Cash / Bank', null, idc, true);
          pushSpacerRow();
      }

      const maxPeriodsForJournals = Math.max(n, totalDeprecPeriods);
      for (let p = 0; p < maxPeriodsForJournals; p++) {
          const r = p < n ? lessorRows[p] : null;
          const dRow = p < depSchedulePeriods ? depRows[p] : null;
          const rowDateStr = r ? r.date : (dRow ? dRow.date : '');

          if (r) {
              pushJRow(rowDateStr, 'Cash / Bank', r.cash!, null, false);
              pushJRow(null, 'Rental Income (Operating Lease)', null, r.income!, true);
              if (Math.abs(r.netChange!) > 0.005) {
                  if (r.netChange! > 0) pushJRow(null, 'Accrued Rental Income', r.netChange!, null, false);
                  else pushJRow(null, 'Deferred Rental Income', null, Math.abs(r.netChange!), true);
              }
          }

          if (dRow) {
              if (dRow.assetDep > 0) {
                  pushJRow(r ? null : rowDateStr, 'Depreciation Expense', dRow.assetDep, null, false);
                  pushJRow(null, 'Accumulated Depreciation', null, dRow.assetDep, true);
              }
              if (dRow.idcAmort > 0) {
                  pushJRow(null, 'IDC Amortization Expense', dRow.idcAmort, null, false);
                  pushJRow(null, 'Leased Asset — IDC', null, dRow.idcAmort, true);
              }
          }
          
          if (r || dRow) {
              if (p < maxPeriodsForJournals - 1) pushSpacerRow();
          }
      }

      let sociLeaseIncome = 0;
      let sociAssetDep = 0;
      let sociIdcAmort = 0;
      let sofpAccDep = 0;
      let sofpNbv = 0;
      let deferredIncomeLiability = 0;
      let recognizedLeaseIncome = 0;

      const rDateStr = (inputs as any).reportingDate || scheduleStore.globalReportingDate;
      const leaseTermYears = n / f;
      
      let monthsActive = 12;
      if (rDateStr) {
          const cDate = new Date(commDateStr);
          const rDate = new Date(rDateStr);
          if (rDate >= cDate) {
              const diffDays = (rDate.getTime() - cDate.getTime()) / (1000 * 3600 * 24);
              const totalMonthsElapsed = Math.round(diffDays / 30.4167);
              monthsActive = Math.min(12, totalMonthsElapsed);
          }
      }
      const multiplier = monthsActive / 12;

      recognizedLeaseIncome = (totalNetIncome / leaseTermYears) * multiplier;
      sociLeaseIncome = recognizedLeaseIncome;

      const dynamicAssetDep = annualDep * multiplier;
      sociAssetDep = dynamicAssetDep;

      let cashReceivedThisPeriod = 0;
      if (rDateStr) {
          const rDate = new Date(rDateStr);
          for (let r of lessorRows) {
              if (new Date(r.date) <= rDate) {
                  cashReceivedThisPeriod += (r.cash || 0);
              }
          }
      } else {
          cashReceivedThisPeriod = PMT;
      }
      
      if (isAdvance) {
          const firstRow = lessorRows[0];
          if (firstRow) {
              deferredIncomeLiability = (firstRow.cash || 0) - (firstRow.income || 0);
          }
      } else {
          deferredIncomeLiability = Math.max(0, cashReceivedThisPeriod - recognizedLeaseIncome);
      }
      
      if (rDateStr) {
          const rDate = new Date(rDateStr);
          let currentPeriodAccDep = 0;
          for (let d of depRows) {
              const dDate = new Date(d.date);
              if (dDate <= rDate) {
                  currentPeriodAccDep += d.depreciation;
              }
          }
          sociIdcAmort = 0;
          sofpAccDep = currentPeriodAccDep > 0 ? currentPeriodAccDep : dynamicAssetDep;
          sofpNbv = depreciableBase - sofpAccDep;
      } else {
          sofpAccDep = 0;
          sofpNbv = assetCost + idc;
      }

      const finalAssetDep = dynamicAssetDep;

      let incomeSchedule: any[] = [];
      let assetSchedule: any[] = [];

      {
          const d1 = new Date(commencementDate);
          const d2 = new Date(reportingDate);
          const monthsActive = Math.max(1, Math.min(12, (d2.getFullYear() - d1.getFullYear()) * 12 + d2.getMonth() - d1.getMonth() + 1));
          const year1Multiplier = monthsActive / 12;

          incomeSchedule = lessorRows.map((r, i) => {
              const annualIncome = i === 0 ? periodicIncome : (r.income || 0);
              const currentIncome = i === 0 ? annualIncome * year1Multiplier : annualIncome;
              const cashReceivedInPeriod = r.cash || 0;
              return {
                  rentalIncomeRecognized: currentIncome,
                  cashReceived: cashReceivedInPeriod,
                  netChange: currentIncome - cashReceivedInPeriod,
                  closingBalance: r.closing || 0
              };
          });

          assetSchedule = depRows.map((r, i) => {
              const baseAnnualDepreciation = i === 0 ? (isReducingBalance ? depreciableBase * (usefulLife / 100) * (1 / f) : slDepPerPeriod) : (r.depreciation || r.assetDep || 0);
              const currentDep = i === 0 ? baseAnnualDepreciation * year1Multiplier : baseAnnualDepreciation;
              return {
                  depreciationCharge: currentDep,
                  closingAssetValue: r.closing ?? depreciableBase
              };
          });

          if (incomeSchedule.length > 0) {
              const cashReceivedInPeriod = incomeSchedule[0].cashReceived;
              const currentIncome = incomeSchedule[0].rentalIncomeRecognized;
              deferredIncomeLiability = Math.max(0, cashReceivedInPeriod - currentIncome);
          }
      }

      const sociAssetDepVal = assetSchedule.length > 0 ? assetSchedule[0].depreciationCharge : 0;
      const accumulatedDepVal = assetSchedule.length > 0 ? assetSchedule[0].depreciationCharge : 0;
      const sociLeaseIncomeVal = incomeSchedule.length > 0 ? incomeSchedule[0].rentalIncomeRecognized : 0;
      const nbvVal = assetSchedule.length > 0 ? assetSchedule[0].closingAssetValue : depreciableBase;

      return {
          classification: 'operating',
          commencementDate: commDateStr,
          PMT: PMT,
          n: n,
          totalRentalIncome: totalRentalIncome,
          periodicIncome: periodicIncome,
          assetCost: assetCost,
          capitalizedIDC: idc,
          assetDepPerYear: finalAssetDep,
          idcAmortPerYear: idcAmortPerYear,
          initialAssetCarrying: assetCost, // Keep initialAssetCarrying as assetCost as per user request to separate
          periodicDepreciation: finalAssetDep,
          sociLeaseIncome: sociLeaseIncomeVal,
          recognizedLeaseIncome: sociLeaseIncomeVal,
          sociAssetDep: sociAssetDepVal,
          accumulatedDep: accumulatedDepVal,
          sofpAccDep: accumulatedDepVal,
          sofpNbv: nbvVal,
          nbv: depreciableBase - year1Dep,
          sociIdcAmort,
          deferredIncomeLiability,
          lessorRows: lessorRows,
          depRows: depRows,
          currency: curr,
          isAdvance: isAdvance,
          journalEntries,
          depreciableBase: depreciableBase,
          annualDepreciation: annualDep,
          year1Depreciation: year1Dep,
          accumulatedDepreciation: year1Dep,
          kpis: {
            label1: 'Total Rental Income',
            val1: totalRentalIncome,
            label2: 'Periodic Rental Income',
            val2: periodicIncome,
            label3: 'Capitalized Asset Value',
            val3: assetCost,
            label4: 'Periodic Depreciation',
            val4: finalAssetDep
          }
      } as any;
  } else {
      const implicitRate = inputs.implicitRate;
      const fairValue = inputs.fairValue;
      const GRV = inputs.grv;
      const URV = inputs.urv;
      const lessorType = inputs.lessorType;
      const costOfAsset = inputs.dealerCost;
      const idc = inputs.idc;
      const marketRate = inputs.marketRate;

      const r = (implicitRate / 100) / f;
      const pvAnnuityFactor = (1 - Math.pow(1 + r, -n)) / r;
      let PV_payments = 0;
      if (useCustomSchedule && customPaymentArr.length > 0) {
          PV_payments = 0;
          for (let i = 1; i <= n; i++) {
              const pmtVal = customPaymentArr[i-1] || 0;
              const discountPeriods = isAdvance ? i - 1 : i;
              PV_payments += pmtVal / Math.pow(1 + r, discountPeriods);
          }
          PV_payments += GRV * Math.pow(1 + r, -n);
      } else {
          if (isAdvance) {
              PV_payments = PMT * pvAnnuityFactor * (1 + r) + GRV * Math.pow(1 + r, -n);
          } else {
              PV_payments = PMT * pvAnnuityFactor + GRV * Math.pow(1 + r, -n);
          }
      }

      const PV_urv = URV * Math.pow(1 + r, -n);
      const NetInvestment = PV_payments + PV_urv;
      
      let totalPMT = 0;
      if (useCustomSchedule && customPaymentArr.length > 0) {
          totalPMT = customPaymentArr.reduce((a,b) => a+b, 0);
      } else {
          totalPMT = PMT * n;
      }
      const GrossInvestment = totalPMT + GRV + URV;
      const UnearnedFinanceIncome = GrossInvestment - NetInvestment;

      const fvLand = inputs.fvLand;
      const fvBuilding = inputs.fvBuilding;
      let landSplit = null;
      if (fvLand > 0 && fvBuilding > 0) {
          const totalFv = fvLand + fvBuilding;
          const landProp = fvLand / totalFv;
          const bldgProp = fvBuilding / totalFv;
          landSplit = {
              landProp: landProp,
              bldgProp: bldgProp,
              landNetInv: NetInvestment * landProp,
              bldgNetInv: NetInvestment * bldgProp,
              landPmt: PMT * landProp,
              bldgPmt: PMT * bldgProp
          };
      }

      let Revenue = 0;
      let CostOfSales = 0;
      let SellingProfit = 0;

      if (lessorType === 'dealer') {
          let r_mkt = r;
          if (marketRate && !isNaN(marketRate) && marketRate > 0) {
              r_mkt = (marketRate / 100) / f;
          }
          const mktAnnuityFactor = (1 - Math.pow(1 + r_mkt, -n)) / r_mkt;
          let PV_pmts_mkt = 0;
          if (useCustomSchedule && customPaymentArr.length > 0) {
              for (let i = 1; i <= n; i++) {
                  const pmtVal = customPaymentArr[i-1] || 0;
                  const discountPeriods = isAdvance ? i - 1 : i;
                  PV_pmts_mkt += pmtVal / Math.pow(1 + r_mkt, discountPeriods);
              }
              PV_pmts_mkt += GRV * Math.pow(1 + r_mkt, -n);
          } else {
              PV_pmts_mkt = isAdvance ? (PMT * mktAnnuityFactor * (1 + r_mkt) + GRV * Math.pow(1 + r_mkt, -n)) : (PMT * mktAnnuityFactor + GRV * Math.pow(1 + r_mkt, -n));
          }
          Revenue = Math.min(fairValue, PV_pmts_mkt);
          const PV_urv_mkt = URV * Math.pow(1 + r_mkt, -n);
          CostOfSales = costOfAsset - PV_urv_mkt;
          SellingProfit = Revenue - CostOfSales;
      }

      const lessorRows: AmortizationRow[] = [];
      let opening = NetInvestment;
      const totalResidual = GRV + URV;

      for (let i = 1; i <= n; i++) {
          const currentPmt = (useCustomSchedule && customPaymentArr.length >= i) ? customPaymentArr[i-1] : PMT;
          let interest, principal, closing;
          if (i < n) {
              interest = (isAdvance && i === 1) ? 0 : opening * r;
              principal = (isAdvance && i === 1) ? currentPmt : (currentPmt - interest);
              closing = opening - principal;
          } else {
              interest = (isAdvance && i === 1) ? 0 : opening * r;
              closing = totalResidual;
              principal = opening + interest - totalResidual;
          }

          const dateStr = isAdvance ? getClampedDate(commDateStr, (i - 1) * stepMonths) : addDays(getClampedDate(commDateStr, i * stepMonths), -1);
          const jDateStr = getClampedDate(commDateStr, i * stepMonths);

          lessorRows.push({
              period: i,
              date: dateStr,
              openingBalance: opening,
              opening: opening,
              interest: interest,
              payment: currentPmt,
              principal: principal,
              closingBalance: closing,
              closing: closing,
              // @ts-ignore
              journalDate: jDateStr
          });
          opening = closing;
      }

      if (lessorType === 'dealer') {
          pushJRow(commDateStr, 'Lease Receivable (Net Investment)', NetInvestment, null, false);
          pushJRow(" ", 'Cost of Sales', CostOfSales, null, false);
          pushJRow(null, 'Revenue', null, Revenue, true);
          pushJRow(null, 'Inventory (Asset)', null, costOfAsset, true);
          if (idc > 0) {
              pushJRow(null, 'Initial Direct Costs (Expense)', idc, null, false);
              pushJRow(null, 'Cash / Bank', null, idc, true);
          }
      } else {
          pushJRow(commDateStr, 'Lease Receivable (Net Investment)', NetInvestment, null, false);
          if (NetInvestment < fairValue) pushJRow(null, 'Loss on Lease Commencement', fairValue - NetInvestment, null, false);
          pushJRow(null, 'Asset Held for Lease (Derecognized)', null, fairValue, true);
          if (NetInvestment > fairValue) pushJRow(null, 'Gain on Lease Commencement', null, NetInvestment - fairValue, true);
          if (idc > 0) {
              pushJRow(null, 'Initial Direct Costs (Added to Net Inv)', idc, null, false);
              pushJRow(null, 'Cash / Bank', null, idc, true);
          }
      }

      if (isAdvance) {
          pushJRow(commDateStr, 'Cash / Bank', PMT, null, false);
          pushJRow(null, 'Lease Receivable', null, PMT, true);
      }
      pushSpacerRow();

      for (let p = 0; p < n; p++) {
          const row = lessorRows[p];
          const periodNum = p + 1;
          const rowDateStr = row.date;

          let accrualDateStr = rowDateStr;
          if (isAdvance && periodNum !== 1) {
              const accrualDate = new Date(row.date);
              accrualDate.setDate(
                  accrualDate.getDate() - 1
              );
              accrualDateStr = accrualDate.toISOString().split('T')[0];
          }

          if (row.interest! > 0) {
              pushJRow(accrualDateStr, 'Lease Receivable (Finance Income Accrual)', row.interest!, null, false);
              pushJRow(null, 'Finance Income', null, row.interest!, true);
          }
          if (!(isAdvance && periodNum === 1)) {
              pushJRow(rowDateStr, 'Cash / Bank', row.payment!, null, false);
              pushJRow(null, 'Lease Receivable', null, row.payment!, true);
          }
          if (p < n - 1) pushSpacerRow();
      }

      if (totalResidual > 0) {
          pushSpacerRow();
          const finalRowDate = lessorRows[n - 1].date;
          pushJRow(finalRowDate, 'Property, Plant & Equipment (Asset Returned)', totalResidual, null, false);
          pushJRow(null, 'Lease Receivable', null, totalResidual, true);
      }

      let lessorModData = null;
      if (inputs.modification && inputs.modification.modDate) {
          const modDateStr = inputs.modification.modDate;
          const modType = inputs.modification.modType;
          const newPmt = inputs.modification.newPayment;
          const newTerm = inputs.modification.newTerm;

          let balanceAtMod = NetInvestment;
          const modDate = new Date(modDateStr);
          for (let i = 0; i < lessorRows.length; i++) {
              const rowDate = new Date(lessorRows[i].date);
              if (rowDate <= modDate) {
                  balanceAtMod = lessorRows[i].closing!;
              } else {
                  break;
              }
          }

          const newN = Math.round(newTerm * f);
          const pvAnnuityFactorMod = (1 - Math.pow(1 + r, -newN)) / r;
          const newNetInv = newPmt * pvAnnuityFactorMod;
          const gainLoss = newNetInv - balanceAtMod;

          lessorModData = {
              modDate: modDateStr,
              modType: modType,
              newPmt: newPmt,
              newTerm: newTerm,
              balanceAtMod: balanceAtMod,
              newNetInv: newNetInv,
              gainLoss: gainLoss
          };

          pushSpacerRow();
          pushJRow(lessorModData.modDate, '=== LEASE MODIFICATION ENTRY ===', null, null, false);
          if (lessorModData.modType === 'ifrs9') {
              if (lessorModData.gainLoss > 0) {
                  pushJRow(lessorModData.modDate, 'Lease Receivable (Remeasurement)', lessorModData.gainLoss, null, false);
                  pushJRow(null, 'Gain on Lease Modification (P&L)', null, lessorModData.gainLoss, true);
              } else {
                  pushJRow(lessorModData.modDate, 'Loss on Lease Modification (P&L)', Math.abs(lessorModData.gainLoss), null, false);
                  pushJRow(null, 'Lease Receivable (Remeasurement)', null, Math.abs(lessorModData.gainLoss), true);
              }
          } else if (lessorModData.modType === 'to_operating') {
              pushJRow(lessorModData.modDate, 'Property, Plant & Equipment (Reclassified Asset)', lessorModData.balanceAtMod, null, false);
              pushJRow(null, 'Lease Receivable Derecognized', null, lessorModData.balanceAtMod, true);
          }
      }

      return {
          classification: 'finance',
          commencementDate: commDateStr,
          NetInvestment: NetInvestment,
          fairValue: fairValue,
          GRV: GRV,
          URV: URV,
          PMT: PMT,
          n: n,
          isAdvance: isAdvance,
          currency: curr,
          lessorRows: lessorRows,
          term: term,
          implicitRate: implicitRate,
          frequency: f,
          landSplit: landSplit,
          lessorModData: lessorModData,
          journalEntries,
          kpis: {
            label1: landSplit ? 'Net Investment (Land / Bldg Split)' : 'Net Investment in Lease',
            val1: landSplit ? `${formatAccounting(landSplit.landNetInv, curr)} / ${formatAccounting(landSplit.bldgNetInv, curr)}` : formatAccounting(NetInvestment, curr),
            label2: 'Unearned Finance Income',
            val2: formatAccounting(UnearnedFinanceIncome, curr),
            label3: 'Gross Investment',
            val3: formatAccounting(GrossInvestment, curr),
            label4: 'PV of Residual Value (GRV + UGRV)',
            val4: formatAccounting(PV_urv + (GRV * Math.pow(1 + r, -n)), curr)
          }
      };
  }
}

// --- Sale & Leaseback Engine ---
export function calculateSaleAndLeaseback(inputs: SLBInputs): SLBResult {
  const transDate = inputs.transDate;
  const term = inputs.term;
  const freq = inputs.frequency === 'Monthly' ? 12 : (inputs.frequency === 'Quarterly' ? 4 : 1);
  const curr = inputs.currency || 'USD';

  const implicitRate = parseFloat(inputs.implicitRate as any) || 0;
  const marketRate = parseFloat(inputs.marketIbr as any) || 0;
  const rate = (implicitRate > 0 ? (implicitRate / 100) : (marketRate / 100)) / freq;
  const effectiveRate = rate > 0 ? rate : 0.0001;

  let rawPv = 0;
  const pmt = parseFloat((inputs as any).paymentAmount) || parseFloat(inputs.payment as any) || 0;
  const periods = parseInt((inputs as any).leaseTerm) || (parseInt((inputs as any).term) * freq) || 0;
  if ((inputs.timing as string) === 'Advance' || inputs.timing === 'advance') {
      rawPv = pmt + pmt * ((1 - Math.pow(1 + effectiveRate, -(periods - 1))) / effectiveRate);
  } else {
      rawPv = pmt * ((1 - Math.pow(1 + effectiveRate, -periods)) / effectiveRate);
  }

  const salePriceVal = parseFloat(inputs.salePrice as any) || 0;
  const fairValueVal = parseFloat(inputs.fairValue as any) || 0;
  const nbvVal = parseFloat(inputs.nbv as any) || 0;

  const excessProceeds = Math.max(0, salePriceVal - fairValueVal);
  const pvRelatingToLease = Math.max(0, rawPv - excessProceeds);

  const retainedRatio = fairValueVal > 0 ? (pvRelatingToLease / fairValueVal) : 0;
  const rouAsset = nbvVal * retainedRatio;
  const totalGain = fairValueVal - nbvVal;
  const gainLossOnSale = totalGain * (1 - retainedRatio);
  let currentLiability = rawPv;

  let classification = 'FAIR';
  if (excessProceeds > 0) {
      classification = 'ABOVE';
  } else if (salePriceVal < fairValueVal) {
      classification = 'BELOW';
  }

  const profit_loss = gainLossOnSale;

  const slbLiabilityRows: AmortizationRow[] = [];
  let openingBalance = currentLiability;

  for (let i = 1; i <= periods; i++) {
      let interest, principal, closing;
      if (i < periods) {
          if ((inputs.timing as string) === 'Advance' || inputs.timing === 'advance') {
              interest = (openingBalance - pmt) * effectiveRate;
          } else {
              interest = openingBalance * effectiveRate;
          }
          principal = pmt - interest;
          closing = openingBalance - principal;
      } else {
          if ((inputs.timing as string) === 'Advance' || inputs.timing === 'advance') {
              interest = (openingBalance - pmt) * effectiveRate;
          } else {
              interest = openingBalance * effectiveRate;
          }
          closing = 0;
          principal = openingBalance;
      }
      slbLiabilityRows.push({
          period: i,
          openingBalance: openingBalance,
          opening: openingBalance,
          interest: interest,
          payment: pmt,
          closingBalance: closing,
          closing: closing,
          date: ''
      });
      openingBalance = closing;
  }

  const slbRouRows: ROURow[] = [];
  let openingROU = rouAsset;
  const depPerPeriod = rouAsset / periods;

  for (let i = 1; i <= periods; i++) {
      let dep, closingROU;
      if (i < periods) {
          dep = depPerPeriod;
          closingROU = openingROU - dep;
      } else {
          dep = openingROU;
          closingROU = 0;
      }
      slbRouRows.push({
          period: i,
          opening: openingROU,
          depreciation: dep,
          closing: closingROU,
          date: ''
      });
      openingROU = closingROU;
  }

  const stepMonths = freq === 12 ? 1 : (freq === 4 ? 3 : 12);
  const isAdvanceSLB = (inputs.timing as string) === 'Advance' || inputs.timing === 'advance';
  for (let p = 0; p < periods; p++) {
      let dateStr = getClampedDate(transDate, (isAdvanceSLB ? p : p + 1) * stepMonths);
      let jDateStr = getClampedDate(transDate, (p + 1) * stepMonths);

      if (!isAdvanceSLB) {
          const parts = dateStr.split('-');
          const rowDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
          rowDate.setDate(rowDate.getDate() - 1);
          const yyyy = rowDate.getFullYear();
          const mm = String(rowDate.getMonth() + 1).padStart(2, '0');
          const dd = String(rowDate.getDate()).padStart(2, '0');
          dateStr = `${yyyy}-${mm}-${dd}`;
          jDateStr = dateStr;
      }

      slbLiabilityRows[p].date = dateStr;
      (slbLiabilityRows[p] as any).journalDate = jDateStr;
      slbRouRows[p].date = dateStr;
  }

  const journalEntries: JournalEntry[] = [];
  const pushJRow = (date: string | null, account: string, debit: number | null, credit: number | null, isCredit: boolean = false) => {
    journalEntries.push({ date: date || '', account, debit, credit, isCredit });
  };
  const pushSpacerRow = () => { journalEntries.push({ date: '', account: '', debit: null, credit: null, isHeader: true, headerText: '---' }); };

  pushJRow(transDate, 'Cash / Bank', salePriceVal, null, false);
  pushJRow(null, 'Right-of-Use Asset', rouAsset, null, false);
  if (profit_loss < -0.005) pushJRow(null, 'Loss on Disposal (P&L)', Math.abs(profit_loss), null, false);
  
  pushJRow(null, 'Property, Plant & Equipment (Derecognized)', null, nbvVal, true);
  pushJRow(null, 'Lease Liability', null, pvRelatingToLease, true);
  if (classification === 'ABOVE' && excessProceeds > 0.005) pushJRow(null, 'Financial Liability', null, excessProceeds, true);
  if (profit_loss > 0.005) pushJRow(null, 'Profit on Disposal (P&L)', null, profit_loss, true);

  if ((inputs.timing as string) === 'Advance' || inputs.timing === 'advance') {
      pushSpacerRow();
      pushJRow(transDate, 'Lease Liability', pmt, null, false);
      pushJRow(null, 'Cash / Bank', null, pmt, true);
  }
  pushSpacerRow();

  for (let p = 0; p < periods; p++) {
      const lRow = slbLiabilityRows[p];
      const rRow = slbRouRows[p];
      const periodNum = p + 1;
      const rowDateStr = (lRow as any).journalDate;

      const periodStartDate = lRow.date;
      const periodEndDate = rowDateStr;
      const timing = ((inputs.timing as string) === 'Advance' || inputs.timing === 'advance') ? 'Advance' : 'Arrears';
      let paymentDate = timing === 'Advance' ? periodStartDate : periodEndDate;

      pushJRow(rowDateStr, 'Interest Expense', lRow.interest!, null, false);
      pushJRow(null, 'Lease Liability', null, lRow.interest!, true);

      if (!(timing === 'Advance' && periodNum === 1)) {
          pushJRow(paymentDate, 'Lease Liability', lRow.payment!, null, false);
          pushJRow(null, 'Cash / Bank', null, lRow.payment!, true);
      }

      pushJRow(rowDateStr, 'Depreciation Expense', rRow.depreciation, null, false);
      pushJRow(null, 'Accumulated Depreciation — ROU Asset', null, rRow.depreciation, true);

      if (p < periods - 1) pushSpacerRow();
  }

  return {
      commencementDate: transDate,
      liabilityRows: slbLiabilityRows,
      rouRows: slbRouRows,
      PV: pvRelatingToLease,
      ROUAsset: rouAsset,
      PMT: pmt,
      n: periods,
      isAdvance: (inputs.timing as string) === 'Advance' || inputs.timing === 'advance',
      currency: curr,
      ibr: implicitRate > 0 ? implicitRate : marketRate,
      frequency: freq,
      timing: inputs.timing,
      term: term,
      classification: classification,
      financialLiability: excessProceeds,
      profitLoss: profit_loss,
      gainLossOnSale: profit_loss,
      salePrice: salePriceVal,
      nbv: nbvVal,
      journalEntries
  };
}

export function calculateCurrentLiability(timing: string, nextPeriodPayment: number, nextPeriodInterest: number): number {
  let currentLiability = 0;
  if (timing === 'Advance') {
    currentLiability = nextPeriodPayment;
  } else {
    currentLiability = nextPeriodPayment - nextPeriodInterest;
  }
  return currentLiability;
}

