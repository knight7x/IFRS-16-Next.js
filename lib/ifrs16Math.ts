import type {
  LesseeInputs,
  LessorInputs,
  SLBInputs,
  Schedule,
  AmortizationRow,
  RentalRow,
  Timing,
  Frequency,
} from './types';
import {
  check,
  amount,
  periodsPerYear,
  periodic,
  count,
  calendar,
  sum,
  amortize,
  depreciate,
  ledger,
  pv,
  yieldFor,
} from './schedule';

function base(
  title: string,
  classification: Schedule['classification'],
  start: string,
  n: number,
  inputs: { currency?: string; frequency: Frequency; timing: Timing },
  rate: number,
): Schedule {
  check(['advance', 'arrears'].includes(inputs.timing), 'Choose advance or arrears.');
  return {
    title,
    classification,
    commencementDate: start,
    n,
    currency: inputs.currency || 'USD',
    frequency: periodsPerYear(inputs.frequency),
    timing: inputs.timing,
    rate,
    PV: 0,
    ROUAsset: 0,
    upfront: 0,
    liabilityRows: [],
    rouRows: [],
    journalEntries: [],
    kpis: {},
    notes: [],
  };
}

function totals(rows: AmortizationRow[]) {
  return {
    totalPayments: sum(rows.map((r) => r.upfront + r.payment + r.terminal)),
    totalInterest: sum(rows.map((r) => r.interest)),
  };
}

function rentals(start: string, f: number, timing: Timing, flows: number[], incentives: number) {
  const net = sum(flows) - incentives;
  amount(net, 'rent net of incentives');
  const periodicIncome = net / flows.length;
  const log = ledger();
  let balance = 0;
  const rows = calendar(start, flows.length, f).map((p, i): RentalRow => {
    const cash = flows[i],
      incentive = i === 0 ? incentives : 0;
    const opening = balance;
    const paymentDate = timing === 'advance' ? p.start : p.date;
    balance += periodicIncome - cash + incentive;
    return {
      ...p,
      paymentDate,
      opening,
      income: periodicIncome,
      cash,
      incentive,
      closing: Math.abs(balance) < 1e-7 ? 0 : balance,
    };
  });
  return { rows, net, periodicIncome, log };
}

function exempt(x: LesseeInputs, f: number, n: number) {
  const short = x.exemptionType === 'shortterm';
  check(['shortterm', 'lowvalue'].includes(x.exemptionType), 'Select a recognition policy.');
  check(
    !short || (n <= f && !x.purchaseOption && !x.ownershipTransfer),
    'A short-term lease must be 12 months or less and contain no purchase option.',
  );
  check(
    !x.modification &&
      !x.lesseeDismantling &&
      !x.lesseeIdc &&
      !x.grv &&
      !x.purchaseOption &&
      !x.ownershipTransfer,
    'The expense-only model supports fixed rent and incentives. Review other terms separately.',
  );
  const out = base(
    short ? 'Short-term lease' : 'Low-value asset lease',
    'exempt',
    x.commencementDate,
    n,
    x,
    0,
  );
  const { rows, net, periodicIncome, log } = rentals(
    x.commencementDate,
    f,
    x.timing,
    Array(n).fill(x.leasePayment),
    x.lesseeIncentives,
  );
  const accrual = 'Prepaid / accrued rent';
  log.post(x.commencementDate, ['Cash / bank', x.lesseeIncentives], [accrual, -x.lesseeIncentives]);
  for (const r of rows) {
    log.post(r.paymentDate, [accrual, r.cash], ['Cash / bank', -r.cash]);
    log.post(r.date, ['Rent expense', r.income], [accrual, -r.income]);
  }
  out.rentalRows = rows;
  out.kpis = { initialLiability: 0, initialROU: 0, exemptExpense: net, periodicExpense: periodicIncome };
  out.journalEntries = log.finish();
  return out;
}

// IFRS 16.23–32. Exclude paid rent from the initial liability and include it in ROU cost.
export function calculateLessee(x: LesseeInputs): Schedule {
  const f = periodsPerYear(x.frequency);
  const n = count(x.leaseTerm, f);
  const start = x.commencementDate;
  const periods = calendar(start, n, f);
  const payment = amount(x.leasePayment, 'regular rent');
  const grv = amount(x.grv, 'expected guarantee payment');
  const option = amount(x.purchaseOption, 'purchase option price');
  check(payment + grv + option > 0, 'Enter a payment amount.');
  check(
    !(grv && (option || x.ownershipTransfer)),
    'Check the residual guarantee. Do not include a return guarantee if the asset will be purchased.',
  );
  const idc = amount(x.lesseeIdc, 'initial direct costs');
  const incentive = amount(x.lesseeIncentives, 'incentives');
  const provision = amount(x.lesseeDismantling, 'restoration costs');
  if (x.exemptionType && x.exemptionType !== 'none') return exempt(x, f, n);
  const r = periodic(x.ibr, f, x.rateBasis);
  const out = base('Lessee', 'lessee', start, n, x, r);
  const initial = amortize(periods, Array(n).fill(payment), r, x.timing, grv + option);
  const liability = initial[0].openingBalance;
  const upfront = initial[0].upfront;
  const cost = amount(liability + upfront + idc - incentive + provision, 'ROU cost after incentives');
  const owns = option > 0 || x.ownershipTransfer;
  check(
    !owns || x.usefulLife > 0,
    'Enter the asset’s useful life when ownership transfers or purchase is reasonably certain.',
  );
  const life = x.usefulLife ? count(x.usefulLife, f, 'Useful life') : n;
  const depN = owns ? life : Math.min(life, n);
  const asset = depreciate(calendar(start, depN, f), cost);
  out.PV = liability;
  out.ROUAsset = cost;
  out.upfront = upfront;
  out.incentives = incentive;
  out.liabilityRows = initial;
  out.rouRows = asset;
  const log = ledger();
  log.post(
    start,
    ['Right-of-use asset', cost],
    ['Cash / bank – incentive', incentive],
    ['Lease liability', -liability],
    ['Cash / bank – advance rent', -upfront],
    ['Cash / bank – direct costs', -idc],
    ['Restoration provision', -provision],
  );
  const mod = x.modification;
  if (mod) {
    const cut = periods.findIndex((p) => p.start === mod.modDate);
    check(
      cut > 0,
      'Choose a change date at the start of a later lease period, before the payment due that day.',
    );
    const type = mod.modType;
    check(
      [
        'standard',
        'scope_increase_separate',
        'scope_increase_modify',
        'termination',
        'mixed_modification',
        'reassessment_term',
        'reassessment_cpi',
        'reassessment_floating',
      ].includes(type),
      'Select the type of change.',
    );
    if (type === 'scope_increase_separate') {
      out.additionalLeaseData = calculateLessee({
        ...x,
        commencementDate: mod.modDate,
        leaseTerm: mod.newTerm,
        leasePayment: mod.newPayment,
        ibr: mod.newIBR,
        grv: 0,
        purchaseOption: 0,
        lesseeIdc: 0,
        lesseeDismantling: 0,
        lesseeIncentives: 0,
        ownershipTransfer: false,
        usefulLife: 0,
        modification: undefined,
      });
      out.additionalLeaseData.title = 'Additional lease';
      out.notes.push('The additional right is measured as a separate lease. Original totals are unchanged.');
    } else {
      const reduction = type === 'termination' || type === 'mixed_modification';
      const scope = reduction ? amount(mod.scopePct, 'scope decrease', true) / 100 : 0;
      check(scope <= 1, 'Scope decrease cannot exceed 100%.');
      const penalty = type === 'termination' ? amount(mod.penalty, 'penalty') : 0;
      const full = scope === 1;
      const fixedTerm = type === 'reassessment_cpi' || type === 'reassessment_floating';
      const revisedN = full ? 0 : fixedTerm ? n - cut : count(mod.newTerm, f, 'Remaining term');
      const revisedRate = full ? 0 : type === 'reassessment_cpi' ? r : periodic(mod.newIBR, f, x.rateBasis);
      const newPayment = full ? 0 : amount(mod.newPayment, 'revised payment');
      const newOption = full
        ? 0
        : type === 'reassessment_term'
          ? amount(mod.revisedOption ?? option, 'revised option price')
          : option;
      check(!(grv && newOption), 'Review the residual guarantee before changing the purchase option.');
      const remaining = calendar(start, cut + revisedN, f).slice(cut);
      const newRows = amortize(
        remaining,
        Array(revisedN).fill(newPayment),
        revisedRate,
        x.timing,
        grv + newOption,
      );
      const advance = newRows[0]?.upfront ?? 0;
      const oldLiability = initial[cut - 1].closingBalance;
      const oldROU = asset[cut - 1]?.closing ?? 0;
      const newLiability = newRows[0]?.openingBalance ?? 0;
      // IFRS 16.39–46. Derecognise the surrendered portion before remeasuring the remainder.
      const remainingLiability = oldLiability * (1 - scope);
      const remainingROU = oldROU * (1 - scope);
      const delta = newLiability + advance - remainingLiability;
      const newROU = Math.max(0, remainingROU + delta);
      const terminationGain = (oldLiability - oldROU) * scope - penalty;
      const excess = Math.max(0, -remainingROU - delta);
      const gainLoss = terminationGain + excess;
      log.post(
        mod.modDate,
        ['Lease liability', oldLiability * scope],
        ['Right-of-use asset', -oldROU * scope],
        ['Cash / bank – termination penalty', -penalty],
        ['Termination gain / loss', -terminationGain],
      );
      log.post(
        mod.modDate,
        ['Right-of-use asset', newROU - remainingROU],
        ['Lease liability', remainingLiability - newLiability],
        ['Cash / bank – advance rent', -advance],
        ['Remeasurement gain', -excess],
      );
      const revisedOwns = x.ownershipTransfer || newOption > 0;
      check(
        !revisedOwns || !revisedN || x.usefulLife > 0,
        'Enter the useful life for the revised purchase option.',
      );
      const left = x.usefulLife ? Math.max(0, life - cut) : revisedN;
      const depRemaining = full ? 0 : revisedOwns ? left : Math.min(left, revisedN);
      check(depRemaining || !newROU, 'Check the useful life. No depreciation periods remain.');
      out.liabilityRows = initial.slice(0, cut).concat(newRows);
      out.rouRows = asset
        .slice(0, cut)
        .concat(depreciate(calendar(start, cut + depRemaining, f).slice(cut), newROU));
      out.modData = {
        date: mod.modDate,
        scope,
        penalty,
        oldLiability,
        oldROU,
        newLiability,
        newROU,
        gainLoss,
        rate: revisedRate,
        originalRows: initial,
        originalROU: asset,
      };
      out.n = cut + revisedN;
    }
  }
  log.accruals(out.liabilityRows, 'Lease liability');
  log.depreciation(out.rouRows);
  out.journalEntries = log.finish();
  out.kpis = { initialLiability: liability, initialROU: cost, ...totals(out.liabilityRows) };
  return out;
}

function lessorFlows(x: LessorInputs, n: number, f: number): number[] {
  if (x.useCustomSchedule) {
    const parts = (x.customPayments ?? '').split(/[,;\n]/).map((s) => s.trim());
    check(
      parts.length === n && parts.every((v) => /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)),
      'Enter exactly ' +
        n +
        ' payments separated by commas, without thousands separators. Use 0 for a rent-free period.',
    );
    return parts.map((v) => amount(Number(v), 'stepped payment'));
  }
  const pmt = amount(x.paymentAmount, 'periodic rent', true);
  const step = x.classification === 'operating' ? amount(x.rentEscalation ?? 0, 'annual increase') / 100 : 0;
  return Array.from({ length: n }, (_, i) => amount(pmt * (1 + step) ** Math.floor(i / f), 'escalated rent'));
}

function operating(x: LessorInputs, f: number, flows: number[]) {
  const n = flows.length;
  const start = x.commencementDate;
  const asset = amount(x.assetCost, 'asset cost', true);
  const idc = amount(x.operatingIdc, 'operating lease direct costs');
  const incentive = amount(x.leaseIncentives ?? 0, 'incentives');
  const residual = amount(x.residualValue, 'residual value');
  check(residual <= asset, 'Residual value cannot exceed the asset cost.');
  const reducing = x.depreciationMethod === 'Reducing Balance';
  const rate = reducing ? amount(x.usefulLife, 'annual depreciation percentage', true) / 100 : 0;
  check(rate <= 1, 'Annual depreciation cannot exceed 100%.');
  const life = reducing ? n : count(x.usefulLife, f, 'Useful life');
  const { rows, net, periodicIncome, log } = rentals(start, f, x.timing, flows, incentive);
  const dep = depreciate(
    calendar(start, n, f),
    asset,
    residual,
    life,
    idc,
    reducing ? 1 - (1 - rate) ** (1 / f) : undefined,
  );
  const accrual = 'Accrued / deferred rental income';
  log.post(
    start,
    ['Capitalised initial direct costs', idc],
    [accrual, incentive],
    ['Cash / bank', -idc - incentive],
  );
  for (const row of rows) {
    log.post(row.paymentDate, ['Cash / bank', row.cash], [accrual, -row.cash]);
    log.post(row.date, [accrual, row.income], ['Rental income', -row.income]);
  }
  log.depreciation(dep, true);
  const out = base('Operating lessor', 'operating', start, n, x, 0);
  out.rentalRows = rows;
  out.rouRows = dep;
  out.assetCost = asset;
  out.capitalizedIDC = idc;
  out.journalEntries = log.finish();
  out.kpis = {
    netRent: net,
    periodicIncome,
    initialCarrying: asset + idc,
    firstDepreciation: dep[0].depreciation,
  };
  return out;
}

export function calculateLessor(x: LessorInputs): Schedule {
  const f = periodsPerYear(x.frequency);
  const n = count(x.term, f);
  const start = x.commencementDate;
  const periods = calendar(start, n, f);
  const flows = lessorFlows(x, n, f);
  check(!x.modification, 'A lessor modification requires a separate IFRS 16 or IFRS 9 assessment.');
  if (x.classification === 'operating') return operating(x, f, flows);
  check(x.classification === 'finance', 'Choose a lease classification.');
  const dealer = x.lessorType === 'dealer';
  const idc = amount(x.idc, 'direct costs');
  const grv = amount(x.grv, 'guaranteed residual');
  const urv = amount(x.urv, 'unguaranteed residual');
  const terminal = grv + urv;
  const fv = amount(x.fairValue, 'fair value', dealer || !!x.solveRate);
  const log = ledger();
  const notes: string[] = [];
  let r = x.solveRate
    ? yieldFor(flows, x.timing, terminal, fv + (dealer ? 0 : idc))
    : periodic(x.implicitRate, f, x.rateBasis);
  let proceeds = pv(flows, r, x.timing, terminal);
  let profit: number | undefined;
  const account = 'Net investment in lease';
  const first = x.timing === 'advance' ? flows[0] : 0;
  if (dealer) {
    const cost = amount(x.dealerCost, 'inventory cost', true);
    const market = periodic(x.marketRate, f, x.rateBasis);
    const revenue = Math.min(fv, pv(flows, market, x.timing, grv));
    const residualPV = urv / (1 + market) ** n;
    const cogs = cost - residualPV;
    check(cogs >= 0, 'The discounted unguaranteed residual exceeds inventory cost.');
    proceeds = revenue + residualPV;
    if (Math.abs(pv(flows, market, x.timing, terminal) - proceeds) > 1e-7) {
      r = yieldFor(flows, x.timing, terminal, proceeds);
    } else r = market;
    profit = revenue - cogs;
    log.post(
      start,
      [account, proceeds - first],
      ['Cash / bank – advance rent', first],
      ['Cost of sales', cogs],
      ['Sales revenue', -revenue],
      ['Inventory', -cost],
      ['Selling costs', idc],
      ['Cash / bank – selling costs', -idc],
    );
    notes.push('Dealer sales revenue is capped at fair value. Selling costs are expensed on commencement.');
  } else {
    const implied = proceeds - idc;
    check(implied >= 0, 'Direct costs exceed the present value of the receipts.');
    if (fv && Math.abs(fv - implied) > 0.01)
      notes.push(
        'The entered fair value and rate do not reconcile. The schedule uses the rate and assumes the asset carrying amount equals the implied value of ' +
          implied.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
          '. Select “Calculate from fair value” to use the entered value instead.',
      );
    else
      notes.push(
        'The asset carrying amount is assumed to equal fair value. Direct costs are included once in the net investment.',
      );
    log.post(
      start,
      [account, proceeds - first],
      ['Cash / bank – advance rent', first],
      ['Underlying asset', -implied],
      ['Cash / bank – direct costs', -idc],
    );
  }
  const out = base(dealer ? 'Manufacturer / dealer' : 'Finance lessor', 'finance', start, n, x, r);
  const rows = amortize(periods, flows, r, x.timing, terminal);
  log.accruals(rows, account, false, true);
  const net = rows[0].openingBalance;
  const gross = sum(flows) + terminal - first;
  out.liabilityRows = rows;
  out.PV = out.NetInvestment = net;
  out.GRV = grv;
  out.URV = urv;
  out.dealerProfit = profit;
  out.upfront = first;
  out.notes = notes;
  out.journalEntries = log.finish();
  out.kpis = {
    netInvestment: net,
    unearnedIncome: gross - net,
    grossInvestment: gross,
    ...(dealer ? { sellingProfit: profit! } : { residualPV: terminal / (1 + r) ** n }),
  };
  return out;
}
// IFRS 16.99–103. Fair value is assumed to be the more readily determinable
// benchmark. For fixed payments the same rate is used for both streams.
export function calculateSaleAndLeaseback(x: SLBInputs): Schedule {
  const f = periodsPerYear(x.frequency);
  const n = count(x.term, f);
  const start = x.transDate;
  const periods = calendar(start, n, f);
  const cash = amount(x.salePrice, 'sale proceeds', true);
  const cost = amount(x.nbv, 'asset carrying amount');
  const pmt = amount(x.payment, 'leaseback payment', true);
  const flows = Array<number>(n).fill(pmt);
  const log = ledger();
  if (x.qualifiesAsSale === false) {
    const r = yieldFor(flows, x.timing, 0, cash);
    const out = base('Failed sale · financing', 'financing', start, n, x, r);
    out.financingRows = amortize(periods, flows, r, x.timing);
    out.financialLiability = out.financingRows[0].openingBalance;
    out.upfront = out.financingRows[0].upfront;
    log.post(start, ['Cash / bank', cash], ['Financial liability', -cash]);
    log.post(start, ['Financial liability', out.upfront], ['Cash / bank', -out.upfront]);
    log.accruals(out.financingRows, 'Financial liability', true);
    out.journalEntries = log.finish();
    out.kpis = {
      proceeds: cash,
      financialLiability: out.financialLiability,
      assetRetained: cost,
      profitLoss: 0,
    };
    out.notes.push(
      'The asset stays on the books. Continue its existing depreciation separately. The financing assumes fixed repayments covering all proceeds.',
    );
    return out;
  }
  const fv = amount(x.fairValue, 'fair value', true);
  const useImplicit = x.useImplicit ?? x.implicitRate > 0;
  const r = periodic(useImplicit ? x.implicitRate : x.marketIbr, f, x.rateBasis);
  const extra = Math.max(0, cash - fv);
  const prepaid = Math.max(0, fv - cash);
  const gross = pv(flows, r, x.timing);
  check(
    gross > 0 && gross >= extra,
    'Financing exceeds the discounted payments. Review the fair value, proceeds and terms.',
  );
  const retained = (gross - extra + prepaid) / fv;
  check(
    retained <= 1,
    'The retained right exceeds fair value. Review the cash flows and whether the transfer is a sale.',
  );
  const rou = cost * retained;
  const gain = (fv - cost) * (1 - retained);
  const out = base('Seller-lessee', extra ? 'ABOVE' : prepaid ? 'BELOW' : 'FAIR', start, n, x, r);
  const financing = (pmt * extra) / gross;
  out.liabilityRows = amortize(periods, Array(n).fill(pmt - financing), r, x.timing);
  if (extra) out.financingRows = amortize(periods, Array(n).fill(financing), r, x.timing);
  out.rouRows = depreciate(periods, rou);
  out.PV = out.liabilityRows[0].openingBalance;
  out.financialLiability = out.financingRows?.[0].openingBalance ?? 0;
  out.upfront = out.liabilityRows[0].upfront;
  out.prepayment = prepaid;
  out.retainedRatio = retained;
  out.profitLoss = gain;
  out.ROUAsset = rou;
  out.salePrice = cash;
  log.post(
    start,
    ['Cash / bank – sale proceeds', cash],
    ['Right-of-use asset', rou],
    ['Underlying asset', -cost],
    ['Lease liability', -out.PV],
    ['Financial liability', -out.financialLiability],
    ['Cash / bank – upfront instalment', -out.upfront - (out.financingRows?.[0].upfront ?? 0)],
    ['Disposal gain / loss', -gain],
  );
  log.accruals(out.liabilityRows, 'Lease liability');
  if (out.financingRows) log.accruals(out.financingRows, 'Financial liability', true);
  log.depreciation(out.rouRows);
  out.journalEntries = log.finish();
  out.kpis = { proceeds: cash, initialROU: rou, initialLiability: out.PV, profitLoss: gain };
  out.notes.push(
    (retained * 100).toFixed(2) +
      '% of the right of use is retained. Only the transferred portion contributes to the disposal gain or loss.',
  );
  if (extra)
    out.notes.push(
      'Above-market proceeds are split from rent as financing. Both streams use the selected discount rate.',
    );
  if (prepaid)
    out.notes.push('Below-market proceeds are treated as prepaid rent when measuring the retained right.');
  return out;
}
