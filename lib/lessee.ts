import type {
  AmortizationRow,
  LesseeInputs,
  LeaseWork,
  Schedule,
  ModificationInputs,
  Period,
  ROURow,
} from './types';
import {
  amount,
  amortize,
  calendar,
  check,
  count,
  days,
  months,
  periodic,
  periodsPerYear,
  pv,
  sum,
  validDate,
  yieldFor,
} from './schedule';
import { changes, keepsRate, keepsTerm, losesSpace, typeLabel } from './lesseeInputs';
import { lesseeJournal, money } from './lesseeJournal';

function allocation(lease?: number, service?: number) {
  if (lease === undefined && service === undefined) return 1;
  check(lease !== undefined && service !== undefined, 'Enter both stand-alone prices for the allocation.');
  amount(lease, 'lease stand-alone price', true);
  amount(service, 'service stand-alone price', true);
  return lease / (lease + service);
}
function netRent(gross: number, ratio: number, credit: number) {
  const part = amount(gross, 'contract payment') * ratio;
  // Allocate any rounding on the service split to the service component.
  return (ratio === 1 ? part : money(part)) - amount(credit, 'lease incentive');
}

// IFRS 16 Appendix A. The residual in the rate equation is the lessor's
// total residual. Only the lessee's expected payment enters the liability.
function implicitRate(x: LesseeInputs, gross: number[], credits: number[], ratio: number) {
  const d = x.implicitData!;
  check(!x.combine, 'Separate the service component to solve the implicit rate, or enter a known rate.');
  check(
    !x.prepaymentDate || x.prepaymentDate === x.commencementDate,
    'Enter a known rate when a payment predates commencement.',
  );
  const residual =
    amount(d.guaranteed, 'guaranteed residual') + amount(d.unguaranteed, 'unguaranteed residual');
  check(
    !residual || !(x.purchaseOption || x.ownershipTransfer),
    'Enter zero lessor residuals when the lessee will own the asset.',
  );
  check(x.grv <= d.guaranteed, 'The expected guarantee payment cannot exceed the total guaranteed residual.');
  const target =
    amount(d.fairValue, 'fair value', true) +
    amount(d.lessorCosts, 'lessor direct costs') +
    x.lesseeIncentives -
    (x.upfrontExtra ?? 0);
  const payments = gross.map((v, i) => netRent(v, ratio, credits[i]));
  check(
    payments.every((v) => v >= 0),
    'Enter a known implicit rate for a rent stream with net receipts.',
  );
  const terminal = residual + x.purchaseOption + (x.terminalPenalty ?? 0);
  check(
    terminal > 0 || payments.slice(x.timing === 'advance' ? 1 : 0).some((v) => v > 0),
    'The implicit rate needs at least one payment after commencement.',
  );
  return yieldFor(payments, x.timing, terminal, target);
}
function stream(
  periods: Period[],
  gross: number[],
  credits: number[],
  ratio: number,
  rate: number,
  x: LesseeInputs,
  terminal: number,
) {
  check(
    periods.length === gross.length && gross.length === credits.length,
    'Match the payment list to the number of remaining periods.',
  );
  const rent = gross.map((v, i) => netRent(v, ratio, credits[i]));
  const rows = amortize(periods, rent, rate, x.timing, terminal);
  for (const [i, row] of rows.entries()) {
    check(
      row.openingBalance >= -1e-7 && row.closingBalance >= -1e-7,
      'This credit creates a net receivable. Assess the separate asset before calculating.',
    );
    row.periodicRate = rate;
    row.credit = credits[i];
    row.service = ratio === 1 ? 0 : money(gross[i] - credits[i] - rent[i]);
  }
  return rows;
}
function checkEnd(guarantee: number, option: number, penalty: number, transfer: boolean) {
  amount(guarantee, 'guarantee');
  amount(option, 'purchase price');
  amount(penalty, 'contractual termination penalty');
  check(
    !((option || transfer) && (guarantee || penalty)),
    'A purchase or transfer cannot also include a return guarantee or an exit penalty.',
  );
}
function expenseOnly(s: Schedule, x: LesseeInputs, periods: Period[], payments: number[], w: LeaseWork) {
  const short = x.exemptionType === 'shortterm';
  check(short || x.exemptionType === 'lowvalue', 'Select a recognition policy.');
  check(
    !short || (s.n <= s.frequency && !x.otherOption && !x.purchaseOption && !x.ownershipTransfer),
    'A short-term lease must be 12 months or less and contain no purchase option, even if exercise is unlikely.',
  );
  check(
    short || !w.sublet.length,
    'A head lease that is or is expected to be sublet cannot use the low-value exemption. Review the sublease separately.',
  );
  check(
    !x.modification &&
      !x.events?.length &&
      !x.lesseeDismantling &&
      !x.lesseeIdc &&
      !x.grv &&
      !x.purchaseOption &&
      !x.ownershipTransfer &&
      !x.terminalPenalty,
    'Review these additional terms before applying the exemption. Start a new calculation when a short-term lease changes.',
  );
  const total = amount(sum(payments) + w.upfrontExtra - x.lesseeIncentives, 'net lease expense');
  const charge = total / s.n;
  let accrued = -w.upfrontExtra;
  s.rentalRows = periods.map((p, i) => {
    const opening = accrued;
    const incentive = i ? 0 : x.lesseeIncentives;
    const cash = payments[i];
    accrued += charge + incentive - cash;
    return {
      ...p,
      opening,
      cash,
      incentive,
      credit: x.rentCredits?.[i] ?? 0,
      income: charge,
      paymentDate: x.timing === 'advance' ? p.start : p.date,
      closing: i === s.n - 1 ? 0 : accrued,
    };
  });
  s.classification = 'exempt';
  s.title = short ? 'Short-term lease' : 'Low-value asset lease';
  s.kpis = { initialLiability: 0, initialROU: 0, exemptExpense: total, periodicExpense: charge };
  w.exemption = short ? 'Short-term' : 'Low-value';
  w.basis.push('IFRS 16.5–8 · Straight-line expense over the assessed lease term.');
  s.notes.push(
    'No lease liability or right-of-use asset is recognised under this election. Review any subsequent change as a new assessment.',
  );
}

function buildProvision(s: Schedule, x: LesseeInputs, w: LeaseWork) {
  if (x.provisionRate === undefined) {
    if (x.lesseeDismantling)
      s.notes.push(
        'Restoration is included at its present value. Enable provision tracking to calculate discount unwinding.',
      );
    return;
  }
  check(x.lesseeDismantling > 0, 'Enter the initial present value of the restoration obligation.');
  const r = periodic(x.provisionRate, s.frequency, 'effective');
  let value = x.lesseeDismantling;
  const periodCount = count(x.leaseTerm, s.frequency);
  check(
    periodCount === s.n && !w.changes.some((c) => c.scope !== 0 || c.termLost),
    'A term or scope change needs a separate restoration estimate. Disable provision tracking and review the provision under IFRIC 1.',
  );
  w.provision = s.liabilityRows.map(({ period, start, date }, i) => {
    const opening = value;
    const interest = value * r;
    value = amount(value + interest, 'restoration provision');
    const paid = i === s.n - 1 && x.settlement !== undefined;
    const settled = paid ? amount(x.settlement!, 'restoration settlement') : 0;
    return { period, start, date, opening, interest, settled, closing: paid ? 0 : value };
  });
  w.basis.push(
    'IAS 37 · Unwinding uses the separate annual effective restoration rate of ' +
      x.provisionRate +
      '%. ' +
      (x.settlement === undefined ? 'Balance remains outstanding.' : 'Full settlement at lease expiry.'),
  );
}

export function calculateLessee(x: LesseeInputs): Schedule {
  const f = periodsPerYear(x.frequency),
    start = validDate(x.commencementDate);
  let n = count(x.leaseTerm, f);
  const exempt = x.exemptionType !== 'none';
  check(x.timing === 'advance' || x.timing === 'arrears', 'Choose the timing of payments.');
  check(!x.rateBasis || ['nominal', 'effective'].includes(x.rateBasis), 'Choose the annual rate convention.');
  let rate = exempt ? 0 : periodic(x.ibr, f, x.rateBasis);
  const periods = calendar(start, n, f);
  const advance = x.timing === 'advance';
  let gross = x.rent ?? Array<number>(n).fill(amount(x.leasePayment, 'regular payment'));
  let credits = x.rentCredits ?? Array<number>(n).fill(0);
  let ratio = allocation(x.leasePrice, x.servicePrice);
  let guarantee = x.grv,
    option = x.purchaseOption,
    exit = x.terminalPenalty ?? 0;
  checkEnd(guarantee, option, exit, x.ownershipTransfer);
  const incentive = amount(x.lesseeIncentives, 'incentives received');
  const idc = amount(x.lesseeIdc, 'initial direct costs');
  const provision = amount(x.lesseeDismantling, 'restoration provision');
  const extra = amount(x.upfrontExtra ?? 0, 'additional prepaid rent');
  const prepaidDate = x.prepaymentDate ? validDate(x.prepaymentDate) : start;
  check(!extra || prepaidDate <= start, 'The prepayment date cannot be after commencement.');
  check(!x.prepaymentDate || extra > 0, 'Enter an additional prepayment or clear its payment date.');
  if (x.reportDate) {
    validDate(x.reportDate);
    check(
      x.reportDate >= start && x.reportDate <= '9994-12-31',
      'The reporting date must fall on or after commencement and allow a five-year maturity analysis.',
    );
  }
  if (x.reportFrom) {
    validDate(x.reportFrom);
    check(
      !x.reportDate || x.reportFrom <= x.reportDate,
      'Choose a reporting start on or before the reporting date.',
    );
  }
  const model = x.model || 'cost';
  check(['cost', 'revaluation', 'fair'].includes(model), 'Select an asset measurement model.');
  const w: LeaseWork = {
    initial: [],
    changes: [],
    model,
    upfrontExtra: extra,
    prepaymentDate: prepaidDate,
    assetClass: x.assetClass || 'Unspecified class',
    variables: x.variable ?? [],
    payable: !!x.variablePayable,
    sublet: x.sublet ?? [],
    services: [],
    provision: [],
    option,
    guarantee,
    penalty: exit,
    purchases: false,
    reportDate: x.reportDate,
    reportFrom: x.reportFrom,
    basis: [
      'Class · ' +
        (x.assetClass || 'Unspecified') +
        ' · ' +
        x.frequency +
        ' · ' +
        (advance ? 'Advance' : 'Arrears'),
      'Initial lease term · ' + n + ' periods, including assessed option periods.',
      ratio !== 1
        ? 'IFRS 16.13 · ' +
          (ratio * 100).toFixed(4) +
          '% of contract rent allocated to the lease. Services are consumed in their payment period.'
        : x.combine
          ? 'IFRS 16.15 · Associated services combined under the class election.'
          : 'Payments represent the lease component only.',
    ],
  };
  w.basis.push(
    'Calculations use full precision. Journal movements reconcile to balances rounded to two decimals. Part periods use actual days. A rounding entry identifies any residual cents.',
  );
  if (x.termNote) w.basis.push(x.termNote);
  if (x.testNote) w.basis.push(x.testNote);
  if (x.contractNote) w.basis.push('Contract assessment · ' + x.contractNote);
  const s: Schedule = {
    title: 'Lessee',
    classification: 'lessee',
    commencementDate: start,
    n,
    frequency: f,
    timing: x.timing,
    currency: x.currency || 'USD',
    rate,
    PV: 0,
    ROUAsset: 0,
    upfront: 0,
    liabilityRows: [],
    rouRows: [],
    journalEntries: [],
    kpis: {},
    notes: [],
    incentives: incentive,
    work: w,
  };
  const finish = () => {
    for (const [name, series] of [
      ['variable rent', w.variables],
      ['sublease income', w.sublet],
    ] as const) {
      check(
        !series.length || series.length === s.n,
        'Enter ' +
          s.n +
          ' amounts for ' +
          name +
          ' across the final term. Use 0 for periods without an amount.',
      );
      series.forEach((v) => amount(v, name));
    }
    if (w.variables.length)
      w.basis.push(
        'IFRS 16.38 · Contingent rent is expensed when triggered and ' +
          (w.payable ? 'accrued as payable.' : 'paid at period-end.'),
      );
    if (w.sublet.length)
      w.basis.push('Operating sublease income supplied separately, earned and received at period-end.');
    s.journalEntries = lesseeJournal(s);
    return s;
  };
  if (exempt) {
    check(gross.length === n && credits.length === n, 'Match the rent and credit series to the lease term.');
    const rent = gross.map((v, i) => netRent(v, ratio, credits[i]));
    w.services = gross.map((v, i) => money(v - credits[i] - rent[i]));
    expenseOnly(s, x, periods, rent, w);
    return finish();
  }
  check(
    sum(gross) + option + guarantee + exit + extra + idc + provision > 0 || w.variables.length > 0,
    'Enter a payment, an asset cost or triggered variable rent.',
  );
  let annual = x.ibr;
  if (x.implicitData) {
    s.rate = rate = implicitRate(x, gross, credits, ratio);
    annual = 100 * (x.rateBasis === 'effective' ? Math.expm1(f * Math.log1p(rate)) : rate * f);
    const d = x.implicitData;
    w.basis.push(
      'Appendix A · Underlying fair value ' +
        d.fairValue +
        ', lessor direct costs ' +
        d.lessorCosts +
        ', guaranteed residual ' +
        d.guaranteed +
        ', unguaranteed residual ' +
        d.unguaranteed +
        '. Only the expected guarantee payment enters lessee cash flows.',
    );
  }
  let rows = stream(periods, gross, credits, ratio, rate, x, guarantee + option + exit);
  const liability = (s.PV = amount(rows[0].openingBalance, 'initial liability'));
  const upfront = (s.upfront = rows[0].upfront);
  let book = (s.ROUAsset = amount(
    liability + upfront + extra + idc - incentive + provision,
    'asset cost after incentives',
  ));
  w.initial = [
    ['PV of unpaid rent', liability - (guarantee + option + exit) / (1 + rate) ** n],
    ['PV of guarantee', guarantee / (1 + rate) ** n],
    ['PV of purchase price', option / (1 + rate) ** n],
    ['PV of termination penalty', exit / (1 + rate) ** n],
    ['Initial lease liability', liability],
    ['First instalment at commencement', upfront],
    ['Other prepaid rent', extra],
    ['Initial direct costs', idc],
    ['Restoration provision', provision],
    ['Incentives received', -incentive],
    ['Initial right-of-use asset', book],
  ];
  w.basis.push(
    'IFRS 16.26 · ' +
      (x.implicitData ? 'Calculated implicit rate' : x.rateSource || 'Discount rate') +
      ' ' +
      (x.implicitData ? annual.toFixed(6) : annual) +
      '% ' +
      (x.rateBasis === 'effective' ? 'effective' : 'nominal') +
      ' per year. ' +
      (rate * 100).toFixed(6) +
      '% per period.',
    'ROU measurement · ' +
      (model === 'fair'
        ? 'IAS 40 fair value'
        : model === 'revaluation'
          ? 'IAS 16 revaluation with straight-line depreciation'
          : 'Cost less straight-line depreciation and impairment') +
      '.',
  );
  if (x.rentCredits) w.basis.push('Period incentives reduce rent on their contractual due dates.');
  let purchase = !!(option || x.ownershipTransfer);
  let life = x.usefulLife ? count(x.usefulLife, f, 'Useful life') : 0;
  check(
    !purchase || life > 0,
    'Enter the useful life of the underlying asset where purchase is reasonably certain or ownership transfers.',
  );
  let assetEnd = purchase ? life : Math.min(n, life || n);
  let residual = amount(x.remainingValue ?? 0, 'asset residual value');
  check(!residual || purchase, 'A residual value is available only for an asset you will own.');
  check(residual <= book, 'Residual value exceeds the initial asset cost.');
  let shadow = book,
    surplus = 0,
    previousDeficit = 0;
  const values = new Map<number, NonNullable<LesseeInputs['valuations']>[number]>();
  for (const v of x.valuations ?? []) {
    check(
      v.period > 0 && Number.isInteger(v.period) && !values.has(v.period),
      'Enter each valuation period once, starting with 1.',
    );
    check(!v.reversal || model === 'cost', 'Only mark reversals on cost model impairments.');
    amount(v.amount, 'asset valuation');
    values.set(v.period, v);
  }
  const events = x.events ?? (x.modification ? [x.modification] : []);
  let nextEvent = 0;
  const schedule: ROURow[] = [];
  const separate: Schedule[] = [];
  function apply(m: ModificationInputs, i: number) {
    const t = m.modType;
    check(Object.hasOwn(changes, t), 'Select the type of change.');
    check(i > 0 && i < n, 'Choose a later period start within the lease.');
    if (t === 'scope_increase_separate') {
      const available = validDate(m.availableDate || m.modDate);
      check(available >= m.modDate, 'An added right cannot start before the agreed change.');
      separate.push(
        calculateLessee({
          ...x,
          termNote: undefined,
          contractNote: undefined,
          testNote: undefined,
          events: [],
          modification: undefined,
          commencementDate: available,
          frequency: m.separateFrequency || x.frequency,
          timing: m.separateTiming || x.timing,
          leaseTerm: m.newTerm,
          leasePayment: m.newPayment,
          rent: m.rent,
          rentCredits: undefined,
          leasePrice: undefined,
          servicePrice: undefined,
          combine: false,
          ibr: m.newIBR,
          rateSource: 'New discount rate',
          implicitData: undefined,
          grv: 0,
          purchaseOption: 0,
          lesseeIdc: 0,
          lesseeDismantling: 0,
          lesseeIncentives: 0,
          ownershipTransfer: false,
          usefulLife: 0,
          terminalPenalty: 0,
          upfrontExtra: 0,
          prepaymentDate: undefined,
          remainingValue: 0,
          model: 'cost',
          valuations: undefined,
          provisionRate: undefined,
          settlement: undefined,
          variable: undefined,
          sublet: undefined,
          reportDate: x.reportDate && x.reportDate >= available ? x.reportDate : undefined,
          reportFrom: x.reportDate && x.reportDate >= available ? x.reportFrom : undefined,
        }),
      );
      separate.at(-1)!.title = 'Additional lease ' + separate.length;
      return;
    }
    const physical = losesSpace(t) ? amount(m.scopePct, 'surrender percentage') / 100 : 0;
    check(physical <= 1, 'Surrender cannot exceed 100%.');
    const full = physical === 1;
    const oldN = n - i;
    const revisedN = full ? 0 : keepsTerm(t) ? oldN : count(m.newTerm, f, 'Revised remaining term');
    check(i + revisedN <= 1200, 'The revised lease exceeds 1,200 periods.');
    const shortened = !keepsTerm(t) && t !== 'reassessment_term' && revisedN < oldN;
    check(
      t !== 'scope_increase_modify' || !shortened,
      'For a shorter term with additional space choose Scope decrease with other changes.',
    );
    check(t !== 'shorten' || shortened, 'The new contractual term must be shorter than the remaining term.');
    check(
      !losesSpace(t) || physical > 0 || shortened,
      'Enter the physical scope surrendered or shorten the term.',
    );
    const penalty = amount(m.penalty, 'termination penalty');
    const oldLiability = rows[i - 1].closingBalance;
    const oldROU = book;
    // IE 17–18. For a shorter contract remove the discounted tail of the OLD
    // cash flows. Time lost and physical rights surrendered are different.
    const retainedPeriods = shortened ? revisedN : oldN;
    const remainingRows = rows.slice(i, i + retainedPeriods);
    const retainedPV = (discount: number) =>
      pv(
        remainingRows.map((r) => r.payment + r.upfront),
        discount,
        x.timing,
        remainingRows.at(-1)?.terminal ?? 0,
      ) *
      (1 - physical);
    const retainedDebt = full ? 0 : shortened ? retainedPV(rate) : oldLiability * (1 - physical);
    const keep = ((1 - physical) * retainedPeriods) / oldN;
    const removedAsset = book * (1 - keep);
    const removedLiability = oldLiability - retainedDebt;
    const previousRate = rate;
    rate = full || keepsRate(t) ? previousRate : periodic(m.newIBR, f, x.rateBasis);
    const newOption = full ? 0 : (m.revisedOption ?? option);
    guarantee = full ? 0 : (m.revisedGuarantee ?? guarantee);
    exit = full ? 0 : (m.revisedPenalty ?? exit);
    checkEnd(guarantee, newOption, exit, x.ownershipTransfer);
    const retainOriginal = t === 'reassessment_grv' || m.indexFactor !== undefined;
    const factor = m.indexFactor ?? 1;
    check(factor > 0 && Number.isFinite(factor), 'Use positive index levels.');
    const nextGross = full
      ? []
      : retainOriginal
        ? gross.slice(i).map((v) => v * factor)
        : (m.rent ?? Array<number>(revisedN).fill(amount(m.newPayment, 'revised payment')));
    const nextCredits = retainOriginal ? credits.slice(i) : Array<number>(revisedN).fill(0);
    if (m.leasePrice !== undefined || m.servicePrice !== undefined)
      ratio = allocation(m.leasePrice, m.servicePrice);
    const newPeriods = calendar(start, i + revisedN, f).slice(i);
    const revised = stream(newPeriods, nextGross, nextCredits, ratio, rate, x, guarantee + newOption + exit);
    const newLiability = revised[0]?.openingBalance ?? 0,
      advanceDue = revised[0]?.upfront ?? 0;
    const beforeRent = newLiability + advanceDue;
    const delta = beforeRent - retainedDebt;
    // IE 18 shows the revised discount rate on the retained right before
    // the increment for new rights. Avoid splitting an adjustment through
    // a negative interim asset, or creating a gain on the intermediate step.
    const effect =
      t === 'mixed_modification' && !full && previousRate !== rate ? retainedPV(rate) - retainedDebt : 0;
    const retainedRateEffect = effect && book * keep + effect >= 0 && delta > effect ? effect : undefined;
    const excess = Math.max(0, -book * keep - delta);
    book = amount(Math.max(0, book * keep + delta), 'revised asset');
    shadow = Math.max(0, shadow * keep + delta);
    surplus *= keep;
    previousDeficit *= keep;
    const gainLoss = removedLiability - removedAsset - penalty + excess;
    w.changes.push({
      kind: typeLabel(t),
      date: m.modDate,
      scope: 1 - keep,
      penalty,
      oldLiability,
      oldROU,
      newLiability,
      newROU: book,
      gainLoss,
      rate,
      originalRows: rows,
      originalROU: [],
      beforeRent,
      advance: advanceDue,
      removedAsset,
      removedLiability,
      remeasurement: delta,
      retainedRateEffect,
      termLost: oldN - retainedPeriods,
      additionalScope: physical,
    });
    rows = rows.slice(0, i).concat(revised);
    gross = gross.slice(0, i).concat(nextGross);
    credits = credits.slice(0, i).concat(nextCredits);
    n = i + revisedN;
    option = newOption;
    purchase = !full && !!(option || x.ownershipTransfer);
    if (m.revisedLife !== undefined) life = i + count(m.revisedLife, f, 'Remaining useful life');
    check(!purchase || life > i, 'Enter the remaining useful life for a revised purchase.');
    if (!purchase) residual = 0;
    assetEnd = full ? i : purchase ? life : Math.min(n, life || n);
    check(full || assetEnd > i || book === 0, 'Review the remaining life of the asset before this change.');
  }

  // Process events before cash on their effective date. Never apply later
  // estimates to earlier depreciation or discount rates.
  for (let i = 0; i < Math.max(n, assetEnd); i++) {
    if (i < n && events[nextEvent]) {
      const m = events[nextEvent];
      const day = rows[i].start;
      check(
        m.modDate && m.modDate >= day,
        'Changes must be chronological and effective on a period start. Check change ' +
          (nextEvent + 1) +
          '.',
      );
      if (m.modDate === day) {
        apply(m, i);
        nextEvent++;
      }
    }
    if (i >= assetEnd) continue;
    const p = rows[i] ?? {
      period: i + 1,
      start: months(start, (i * 12) / f),
      date: days(months(start, ((i + 1) * 12) / f), -1),
    };
    const opening = book;
    const remaining = assetEnd - i;
    const dep = model === 'fair' ? 0 : Math.max(0, book - residual) / remaining;
    book -= dep;
    shadow -= Math.max(0, shadow - residual) / remaining;
    let adjustment = 0,
      pnl = 0,
      oci = 0;
    const v = values.get(i + 1);
    if (v) {
      if (model === 'cost') {
        check(!v.reversal || shadow > book + 1e-8, 'An impairment reversal needs a previous loss.');
        check(!v.reversal || v.amount >= book, 'A reversal requires a higher recoverable amount.');
        adjustment = v.reversal ? Math.min(shadow, v.amount) - book : Math.min(0, v.amount - book);
        pnl = adjustment;
      } else {
        adjustment = v.amount - book;
        if (model === 'fair') pnl = adjustment;
        else {
          if (adjustment > 0) {
            pnl = Math.min(previousDeficit, adjustment);
            oci = adjustment - pnl;
          } else {
            oci = -Math.min(surplus, -adjustment);
            pnl = adjustment - oci;
          }
          surplus += oci;
          previousDeficit -= pnl;
        }
      }
      book += adjustment;
      values.delete(i + 1);
    }
    check(
      i + 1 < assetEnd || purchase || book < 0.005,
      'A right that expires without ownership must have a zero closing value. Review the last valuation.',
    );
    schedule.push({
      period: i + 1,
      start: p.start,
      date: p.date,
      opening,
      depreciation: dep,
      idcExpense: 0,
      adjustment,
      assessed: !!v,
      pnl,
      oci,
      closing: book,
      postPurchase: purchase && i >= n,
    });
  }
  check(
    nextEvent === events.length,
    'Check change ' + (nextEvent + 1) + '. Use a distinct period start after commencement and before expiry.',
  );
  check(!values.size, 'A valuation falls outside the asset schedule.');
  if (purchase && residual)
    check(assetEnd >= n, 'Asset useful life must reach ownership transfer when a residual value remains.');
  if (model === 'fair') {
    check(
      (x.valuations?.length ?? 0) > 0,
      'Provide assessed fair values, including zero at expiry when the right ends.',
    );
    if (x.reportDate && x.reportDate <= schedule.at(-1)!.date) {
      check(
        schedule.some((r) => r.date === x.reportDate && r.assessed),
        'Enter the IAS 40 fair value at the reporting period end. Use a period-end reporting date or clear the date for a forecast.',
      );
    }
    s.notes.push(
      'IAS 40 fair value assumes supplied net right-of-use values adjusted for any separately recognised lease liability. Update values at each reporting date.',
    );
  }
  if (model === 'revaluation')
    s.notes.push(
      'The IAS 16 model assumes class-wide revaluation and no transfers of surplus while the asset is used. Review related tax and reserve transfers separately.',
    );
  w.purchases = purchase;
  w.guarantee = guarantee;
  w.option = option;
  w.penalty = exit;
  w.services = rows.map((r) => r.service ?? 0);
  s.liabilityRows = rows;
  s.rouRows = schedule;
  s.n = n;
  s.modData = w.changes.at(-1);
  if (separate.length) {
    s.separateLeases = separate;
    s.additionalLeaseData = separate[0];
    s.notes.push(
      'IFRS 16.44 · Additional leases are shown separately. The original contract totals exclude them.',
    );
  }
  buildProvision(s, x, w);
  s.kpis = {
    initialLiability: liability,
    initialROU: s.ROUAsset,
    totalPayments:
      sum(rows.map((r) => r.payment + r.upfront + r.terminal)) + extra + sum(w.changes.map((c) => c.penalty)),
    totalInterest: sum(rows.map((r) => r.interest)),
  };
  return finish();
}
