import { numeric, type Draft } from './workspace';
import { calendar, count, periodsPerYear } from './schedule';
import { assessedTerm } from './lesseeInputs';
import type { Frequency, Mode, Schedule } from './types';

export type PreviewField = { name: string; label: string };

// A guide to the main inputs. Only run() decides whether a schedule is valid.
export function previewFields(mode: Mode, d: Draft): PreviewField[] {
  const fields: PreviewField[] = [];
  const add = (name: string, label: string) => fields.push({ name, label });
  if (mode === 'saleandleaseback') {
    add('saleStatus', 'Control assessment');
    if (!d.saleStatus) return fields;
    const sale = d.saleStatus === 'sale';
    add('nbv', 'Asset carrying amount');
    add('salePrice', 'Cash proceeds');
    add('transDate', 'Transfer date');
    add('term', sale ? 'Leaseback term' : 'Financing term');
    if (d.paymentPlan === 'series')
      add('salePayments', sale ? 'Fixed payments in order' : 'Repayments in order');
    else add('payment', sale ? 'Fixed payment per period' : 'Repayment per period');
    if (sale) {
      if (d.pricingBasis !== 'rent') add('fairValue', 'Asset fair value');
      else if (d.rentInput === 'series') add('marketPayments', 'Comparable market payments');
      else add('marketPV', 'Present value of market rent');
      add(d.rateSource === 'implicit' ? 'implicitRate' : 'marketIbr', 'Annual discount rate');
    }
    return fields;
  }

  add('commencementDate', 'Commencement date');
  if (mode === 'lessee') {
    add('leaseTerm', d.termOptions === 'true' ? 'Non-cancellable term' : 'Lease term');
    if (d.paymentPlan === 'custom') add('leasePayments', 'Rent by period');
    else add('leasePayment', d.allocation === 'split' ? 'Contract payment per period' : 'Payment per period');
    if (d.paymentPlan === 'increase') add('annualStep', 'Fixed annual increase');
    if (d.exemptionType !== 'none') return fields;
    if (d.discountSource === 'solve') {
      add('underlyingFairValue', 'Fair value of underlying asset');
      add('lessorDirectCosts', 'Lessor’s qualifying direct costs');
      add('totalGuaranteed', 'Total guaranteed residual');
      add('unguaranteed', 'Unguaranteed residual');
    } else add('ibr', 'Discount rate');
  } else {
    add('term', 'Lease term');
    if (d.useCustomSchedule === 'true') add('customPayments', 'Contractual payments in order');
    else add('paymentAmount', 'Fixed receipt per period');
    if (d.classification === 'operating') {
      add('assetCost', 'Asset carrying amount');
      if (!['Land', 'Fair value'].includes(d.depreciationMethod))
        add(
          'usefulLife',
          d.depreciationMethod === 'Reducing Balance' ? 'Annual depreciation' : 'Remaining useful life',
        );
    } else if (d.lessorType === 'dealer') {
      add('dealerCost', 'Inventory carrying amount');
      add('marketRate', 'Annual market rate');
      add('fairValue', 'Asset fair value');
    } else if (d.rateMode === 'solve') add('fairValue', 'Asset fair value');
    else add('implicitRate', 'Annual implicit rate');
  }
  return fields;
}

// Name the most relevant setting when the optional fields are collapsed.
export function optionsSummary(mode: Mode, d: Draft) {
  if (mode === 'saleandleaseback') {
    if (!d.saleStatus) return 'Control & reporting';
    if (d.saleStatus === 'financing') return 'Payments & reporting';
    if (d.saleChange !== 'none') return 'Change included';
    if (d.variableSale === 'true') return 'Variable rent';
    if (d.buyerMode !== 'none') return 'Buyer included';
    if (d.pricingBasis === 'rent') return 'Market rent comparison';
    return 'Rates, pricing & reporting';
  }
  if (mode === 'lessor') {
    if (d.lessorChange !== 'none') return 'Change included';
    if (d.useCustomSchedule === 'true') return 'Stepped payments';
    if (d.classification === 'operating') return 'Costs, income & reporting';
    if (d.urv || d.grv) return 'Residual included';
    if (d.rateMode === 'solve' && d.lessorType !== 'dealer') return 'Calculated implicit rate';
    return 'Rates, residuals & reporting';
  }
  if (d.exemptionType === 'shortterm') return 'Short-term exemption';
  if (d.exemptionType === 'lowvalue') return 'Low-value exemption';
  if (d.modified === 'true') return 'Modifications included';
  if (d.paymentPlan === 'custom') return 'Custom schedule';
  if (d.paymentPlan === 'increase') return 'Fixed increases';
  if (d.extraPrepaid || d.lesseeIncentives || d.lesseeIdc || d.lesseeDismantling)
    return 'Upfront adjustments';
  if (d.allocation === 'split') return 'Split contract';
  if (d.variableOn === 'true' || d.subletOn === 'true') return 'Additional cash flows';
  if (d.grv || d.endPenalty || d.purchaseOption) return 'End payments';
  if (d.termOptions === 'true') return 'Term options';
  const source = d.discountSource === 'ibr' ? 'IBR' : 'Implicit rate';
  return source + ' · ' + (d.rateBasis === 'effective' ? 'Effective annual' : 'Nominal annual');
}

// Keep the draft untouched, including trailing zeros, incomplete edits and precision beyond cents.
export function displayAmount(raw: string) {
  const parts = /^(\d+)(\.\d*)?$/.exec(raw);
  return parts ? parts[1].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (parts[2] ?? '') : raw;
}

export function previewMetrics(schedule: Schedule) {
  const entries = Object.entries(schedule.kpis);
  if (schedule.work?.exemption) entries.push(...entries.splice(0, 2));
  return entries;
}

// Show contractual dates before every amount is available, using the same calendar and term rules as the engine.
export function previewCalendar(mode: Mode, d: Draft) {
  const start = mode === 'saleandleaseback' ? d.transDate : d.commencementDate;
  if (!start || (mode === 'saleandleaseback' && !d.saleStatus)) return [];
  try {
    const f = periodsPerYear(d.frequency as Frequency);
    const read = (key: string, required = false) => numeric(d[key], key, !required);
    const years =
      mode === 'lessee'
        ? assessedTerm(d, read, f).years
        : read('term', true) / (d.termUnit === 'months' ? 12 : d.termUnit === 'periods' ? f : 1);
    return calendar(start, count(years, f), f);
  } catch {
    return [];
  }
}
