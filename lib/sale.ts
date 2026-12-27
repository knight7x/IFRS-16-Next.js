import type { Period, Schedule, SLBInputs } from './types';
import type { SaleWork } from './saleTypes';
import {
  amortize,
  amount,
  calendar,
  check,
  count,
  depreciate,
  periodic,
  periodsPerYear,
  pv,
  sum,
  yieldFor,
} from './schedule';
import { money } from './lesseeJournal';
import { saleJournals } from './saleJournal';

export function calculateSaleAndLeaseback(x: SLBInputs): Schedule {
  const f = periodsPerYear(x.frequency),
    n = count(x.term, f),
    p = calendar(x.transDate, n, f);
  check(
    typeof x.qualifiesAsSale === 'boolean',
    'Assess the transfer of control under IFRS 15 before choosing sale or financing.',
  );
  const sale = x.qualifiesAsSale,
    variable = !!x.expected;
  check(['arrears', 'advance'].includes(x.timing), 'Select advance or arrears.');
  check(
    !variable || (sale && x.timing === 'arrears'),
    'Enter turnover or usage payments in arrears. A different timing requires a separate valuation.',
  );
  check(!x.actual || variable, 'Enter the initial expectations for variable rent.');
  check(
    !sale || x.controlTerms !== 'repurchase',
    'A substantive seller call or forward prevents a sale. Choose financing under IFRS 16.103.',
  );
  check(
    !sale || x.controlTerms !== 'put' || x.saleNote?.trim(),
    'Document the put price, market value and economic incentive to exercise before concluding that control transfers.',
  );
  const cash = money(amount(x.salePrice, 'cash proceeds', true)),
    carrying = money(amount(x.nbv, 'asset carrying amount'));
  const fixed = (x.payments ?? Array<number>(n).fill(x.payment)).map((v) =>
    money(amount(v, 'fixed payment')),
  );
  const expected = (x.expected ?? Array<number>(n).fill(0)).map((v) =>
    money(amount(v, 'expected variable rent')),
  );
  check(fixed.length === n && expected.length === n, 'There must be one receipt or payment per period.');
  check((x.actual?.length || 0) <= n, 'Actual variable amounts exceed the number of lease periods.');
  const actual = expected.map((v, i) => money(amount(x.actual?.[i] ?? v, 'actual variable rent')));
  const w: SaleWork = {
    cash,
    carrying,
    fixed,
    variable,
    actual,
    projected: expected,
    supplied: x.actual?.length || 0,
    assetClass: x.assetClass || 'Underlying asset',
    reportDate: x.reportDate,
    reportFrom: x.reportFrom,
    scopeNote: x.saleNote,
    initial: [],
    basis: [],
    extra: 0,
    fair: 0,
    leaseCash: [],
    financeCash: [],
    original: [],
    originalAsset: [],
    buyer: sale ? (x.buyer ?? 'none') : 'lender',
    buyerJournal: [],
    loanRate: 0,
    balloon: 0,
  };
  const s: Schedule = {
    sale: w,
    title: sale ? 'Seller-lessee' : 'Failed sale · financing',
    classification: sale ? 'FAIR' : 'financing',
    commencementDate: x.transDate,
    n,
    frequency: f,
    timing: x.timing,
    currency: x.currency || 'USD',
    PV: 0,
    ROUAsset: 0,
    upfront: 0,
    rate: 0,
    liabilityRows: [],
    rouRows: [],
    journalEntries: [],
    kpis: {},
    notes: [],
    salePrice: cash,
  };
  w.basis.push(
    'IFRS 15 and IFRS 16.99 · ' +
      (sale ? 'Control passes to the buyer.' : 'The transfer does not qualify as a sale.') +
      ' ' +
      (x.saleNote ||
        'The control assessment is supplied by the preparer. Review all repurchase and return terms.'),
  );
  if (!sale) {
    w.balloon = money(amount(x.balloon ?? 0, 'final repayment'));
    w.loanRate = s.rate = yieldFor(fixed, x.timing, w.balloon, cash);
    w.basis.push(
      'Financing yield · ' +
        (100 * s.rate).toFixed(6) +
        '% per period. The final balloon is due at the end of the last period.',
    );
    w.financeCash = fixed;
    w.leaseCash = fixed.map(() => 0);
    s.financingRows = amortize(p, fixed, s.rate, x.timing, w.balloon);
    s.financialLiability = s.financingRows[0].openingBalance;
    s.upfront = s.financingRows[0].upfront;
    s.profitLoss = 0;
    s.kpis = {
      proceeds: cash,
      financialLiability: s.financialLiability,
      assetRetained: carrying,
      profitLoss: 0,
    };
    w.initial.push(
      ['Transfer proceeds', cash],
      ['Immediate repayment', -s.upfront],
      ['Opening financial liability', s.financialLiability],
      ['Asset retained', carrying],
      ['Final balloon', w.balloon],
      ['Total financing cost', sum(fixed) + w.balloon - cash],
    );
    w.basis.push(
      'IFRS 16.103 · The seller keeps the original asset. The buyer recognises a financial asset. Both schedules assume full repayment and no fees. Apply IFRS 9 impairment to the financial asset separately.',
    );
    if (x.life !== undefined) {
      check((x.residual ?? 0) <= carrying, 'Asset residual exceeds its carrying amount.');
      s.rouRows = depreciate(
        p,
        carrying,
        amount(x.residual ?? 0, 'asset residual'),
        count(x.life, f, 'Remaining asset life'),
      );
      s.notes.push(
        'The original asset continues to depreciate during the financing term. There is no disposal gain or new right-of-use asset.',
      );
    } else
      s.notes.push(
        'No disposal or new lease is recognised. Enter the remaining asset life for straight-line depreciation or continue the existing asset schedule separately.',
      );
  } else {
    s.rate = periodic((x.useImplicit ?? x.implicitRate > 0) ? x.implicitRate : x.marketIbr, f, x.rateBasis);
    measureSale(s, x, p);
    if (x.change) modify(s, x, p);
    buyerLease(s, x, p);
  }
  w.basis.push(
    'Cash settles on the due date. Interim accruals use actual calendar days within a regular period. Monetary postings round changes in carrying balances to cents.',
    'Cash is applied to accrued interest first. The cash analysis separates amounts above the scheduled payment and identifies non-cash shortfalls. Apply the relevant IAS 7 classification to interest paid.',
  );
  const books = saleJournals(s);
  s.journalEntries = books.seller;
  w.buyerJournal = books.buyer;
  return s;
}

function measureSale(s: Schedule, x: SLBInputs, p: Period[]) {
  const w = s.sale!,
    { cash, carrying, fixed, projected, actual } = w,
    { timing, rate: r, n } = s;
  const gross = pv(
    fixed.map((v, i) => v + projected[i]),
    r,
    timing,
  );
  const market = x.marketPayments ? pv(x.marketPayments, r, timing) : x.marketPV;
  const byRent = market !== undefined;
  if (x.marketPayments) check(x.marketPayments.length === n, 'Enter market rent for each period.');
  check(!byRent || x.loanRate === undefined, 'Use one rate for the contractual and comparable market rents.');
  const difference = byRent
    ? gross - amount(market, 'market rent PV', true)
    : cash - amount(x.fairValue, 'asset fair value', true);
  const adjustment = Math.abs(difference) < 1e-8 ? 0 : difference;
  const fv = (w.fair = amount(cash - adjustment, 'adjusted asset fair value', true));
  const extra = (w.extra = Math.max(0, adjustment)),
    prepaid = (s.prepayment = Math.max(0, -adjustment));
  check(x.loanRate === undefined || extra > 0, 'A separate financing rate requires above-market proceeds.');
  const loanRate = (w.loanRate =
    x.loanRate === undefined ? r : periodic(x.loanRate, s.frequency, x.rateBasis));
  // A fixed proportion of each guaranteed instalment services the separate
  // financing. A different effective rate changes its share of each payment.
  const capacity = pv(fixed, loanRate, timing);
  check(
    extra <= capacity + 1e-7,
    'Financing exceeds the discounted fixed payments. Check proceeds, rate and guaranteed rent.',
  );
  const split = extra ? Math.min(1, extra / capacity) : 0;
  const loan = fixed.map((v) => v * split);
  const rent = fixed.map((v, i) => v - loan[i]);
  w.financeCash = loan.map(money);
  w.leaseCash = fixed.map((v, i) => money(v - w.financeCash[i] + actual[i]));
  const expected = rent.map((v, i) => v + projected[i]);
  const estimate = pv(expected, r, timing);
  let leasePV = estimate;
  if (x.retainedPercent !== undefined) {
    check(
      w.variable && x.retainedPercent > 0 && x.retainedPercent < 100,
      'Enter an independently assessed retained percentage between 0 and 100 for a variable lease.',
    );
    leasePV = (fv * x.retainedPercent) / 100 - prepaid;
    check(
      leasePV >= pv(rent, r, timing) - 1e-7,
      'The assessed retained value is below the minimum rents and prepayment.',
    );
  }
  const retained = (leasePV + prepaid) / fv;
  check(
    retained > 0 && retained < 1,
    'The retained right must be above zero and below the full asset value. Check the discount rate and transfer of control.',
  );
  const measured = expected.slice();
  if (w.variable) {
    if (x.variableMethod === 'equal') {
      const level = leasePV / pv(Array<number>(n).fill(1), r, timing);
      measured.fill(level);
      w.basis.push(
        'IFRS 16.102A · Equal scheduled payments have a present value equal to the initial liability. The difference between cash and the scheduled payment goes to profit or loss.',
      );
    } else {
      // Allow rounded illustrative estimates with an independently assessed
      // retained right. Resolve only a sub-unit rounding gap in the last flow.
      const last = leasePV === estimate ? 0 : (leasePV - estimate) * (1 + r) ** n;
      check(
        Math.abs(last) < 1 && measured[n - 1] + last >= rent[n - 1] - 1e-8,
        'Expected payments do not support the assessed retained right. Review the inputs or the equal payment policy.',
      );
      measured[n - 1] += last;
      if (Math.abs(last) > 0.00001)
        w.basis.push(
          'The final liability reduction includes a rounding adjustment of ' +
            last.toFixed(4) +
            ' to match the assessed present value.',
        );
      w.basis.push(
        'IFRS 16.102A · Liability reductions follow the commencement estimates. Actual payments above or below the scheduled reductions enter profit or loss.',
      );
    }
    if (w.supplied < n)
      s.notes.push(
        'Variable cash is entered for ' +
          w.supplied +
          ' of ' +
          n +
          ' periods. Later periods use the original forecasts. Replace estimates with actual amounts before reporting.',
      );
  }
  const right = carrying * retained,
    gain = (fv - carrying) * (1 - retained);
  s.classification = extra ? 'ABOVE' : prepaid ? 'BELOW' : 'FAIR';
  s.retainedRatio = retained;
  s.ROUAsset = right;
  s.profitLoss = gain;
  s.liabilityRows = w.original = amortize(p, measured, r, timing);
  s.rouRows = w.originalAsset = depreciate(p, right);
  s.PV = s.liabilityRows[0].openingBalance;
  s.upfront = s.liabilityRows[0].upfront;
  if (extra) s.financingRows = amortize(p, loan, loanRate, timing);
  s.financialLiability = s.financingRows?.[0].openingBalance ?? 0;
  s.kpis = { proceeds: cash, initialROU: right, initialLiability: s.PV, profitLoss: gain };
  w.initial.push(
    ['Contract price', cash],
    ['PV of total expected payments', gross],
    ...(byRent ? [['PV of market rent', market] as [string, number]] : []),
    ['Less additional financing', -extra],
    ['Plus prepaid rent', prepaid],
    ['Adjusted sale proceeds at fair value', fv],
    ['Prior asset carrying amount', carrying],
    ['Total underlying gain / (loss)', fv - carrying],
    ['PV of lease payments excluding financing', leasePV],
    ['Value of retained use including prepayment', leasePV + prepaid],
    ['Carrying amount retained as ROU asset', right],
    ['Carrying amount transferred', carrying - right],
    ['Gain / (loss) on retained rights excluded', (fv - carrying) * retained],
    ['Gain / (loss) recognised', gain],
    ['Lease advance paid', s.upfront],
    ['Lease liability after advance', s.PV],
    ['Financing paid immediately', s.financingRows?.[0].upfront ?? 0],
    ['Financial liability after advance', s.financialLiability],
  );
  s.notes.unshift(
    (retained * 100).toFixed(4) +
      '% retained · ' +
      ((1 - retained) * 100).toFixed(4) +
      '% transferred. Only the transferred rights enter the disposal result.',
  );
  if (extra)
    s.notes.push(
      'Above-market consideration is separate financing. A fixed share of each guaranteed payment services the loan.',
    );
  if (prepaid)
    s.notes.push(
      'The price shortfall is prepaid rent. It increases the retained right without creating a second cash payment.',
    );
  if (carrying > fv)
    s.notes.push(
      'Check impairment before the sale and enter the carrying amount after any required write-down.',
    );
  w.basis.push(
    'IFRS 16.100–102 · The selected benchmark is ' +
      (byRent
        ? 'the difference between discounted contract and market rentals. Asset fair value is inferred from that difference.'
        : 'the difference between cash proceeds and the fair value of the asset.'),
    'Retained share · ' +
      (100 * retained).toFixed(6) +
      '%. ' +
      (x.retainedPercent === undefined
        ? 'Measured as the PV of leaseback payments plus off-market prepaid rent divided by adjusted asset value.'
        : 'The preparer supplied the retained share.'),
    'The right of use is consumed evenly over the lease term. Assess impairment and any additional direct costs separately.',
  );
  if (extra)
    w.basis.push(
      'Financing yield per period · ' +
        (100 * loanRate).toFixed(6) +
        '%. ' +
        (100 * split).toFixed(6) +
        '% of fixed instalments is allocated to the financing.',
    );
}

function modify(s: Schedule, x: SLBInputs, p: Period[]) {
  const c = x.change!,
    w = s.sale!,
    i = c.period - 1;
  check(
    !w.variable && w.buyer === 'none',
    'For a changed leaseback select seller only and fixed payments. Reassess variable amounts and buyer accounting separately.',
  );
  check(
    Number.isInteger(i) && i > 0 && i < s.n,
    'Choose a change at the start of period 2 through ' + s.n + '.',
  );
  const old = w.original[i].openingBalance,
    book = w.originalAsset[i].opening;
  const rate = c.rate === undefined ? s.rate : periodic(c.rate, s.frequency, x.rateBasis);
  const remaining = c.kind === 'full' ? [] : p.slice(i);
  const revised = remaining.map(() => money(amount(c.payment!, 'revised rent')));
  const beforeRent = pv(revised, rate, s.timing);
  const removedDebt = old * c.scope,
    removedAsset = book * c.scope;
  const adjustment = beforeRent - (old - removedDebt);
  const revisedBook = book - removedAsset + adjustment;
  check(
    revisedBook >= -1e-7,
    'The revised payments would reduce the retained asset below zero. Assess the change separately.',
  );
  w.change = {
    ...c,
    fee: money(c.fee),
    prior: old,
    removedDebt,
    removedAsset,
    adjustment,
    date: p[i].start,
    beforeRent,
    rate,
    gain: removedDebt - removedAsset - money(c.fee),
  };
  s.liabilityRows = w.original.slice(0, i).concat(amortize(remaining, revised, rate, s.timing));
  s.rouRows = w.originalAsset.slice(0, i).concat(depreciate(remaining, Math.max(0, revisedBook)));
  for (let j = i; j < s.n; j++) w.leaseCash[j] = revised[j - i] ?? 0;
  s.notes.push(
    (c.kind === 'full'
      ? 'Termination on ' +
        p[i].start +
        '. The last lease and asset rows show balances immediately before termination. The journal clears both balances.'
      : 'Change effective ' + p[i].start + ' before rent.') +
      ' The original disposal result is unchanged.' +
      (s.financingRows ? ' The separate loan continues on its original terms.' : ''),
  );
  if (c.kind !== 'full')
    w.basis.push(
      'Leaseback yield from ' +
        p[i].start +
        ' · ' +
        (rate * 100).toFixed(6) +
        '% per period. The new rent excludes any loan instalments.',
    );
  w.basis.push(
    'IFRS 16.39–46 and 102A · Only the surrendered share gives rise to a termination result. Remeasure the continuing lease against its right-of-use asset. An index adjustment keeps the original yield.',
  );
}

function buyerLease(s: Schedule, x: SLBInputs, p: Period[]) {
  const w = s.sale!;
  if (w.buyer === 'none') return;
  const prepaid = s.prepayment || 0,
    residual = money(amount(x.buyerResidual ?? 0, 'buyer residual value'));
  const rent = w.fixed.map((v, i) => v - w.financeCash[i]);
  if (w.buyer === 'operating') {
    check(residual <= w.fair, 'Buyer residual exceeds the adjusted asset value.');
    const life = count(x.buyerLife!, s.frequency, 'Buyer remaining useful life');
    w.buyerAsset = depreciate(p, w.fair, residual, life);
    let balance = -money(prepaid);
    const income = (sum(rent) + money(prepaid)) / p.length;
    w.buyerRent = p.map((v, i) => {
      const opening = balance;
      balance = i === p.length - 1 ? 0 : opening + income - rent[i];
      return {
        ...v,
        opening,
        closing: balance,
        income,
        cash: rent[i],
        paymentDate: s.timing === 'advance' ? v.start : v.date,
        incentive: 0,
      };
    });
    w.basis.push(
      'IFRS 16.100(b) · The buyer keeps the purchased asset at cost less straight-line depreciation. Fixed rental income includes any prepaid rent. Turnover rent is recognised as earned.',
    );
  } else {
    const rate = (w.buyerRate = yieldFor(rent, s.timing, residual, w.fair - money(prepaid)));
    w.buyerInvestment = amortize(p, rent, rate, s.timing, residual);
    w.basis.push(
      'Buyer finance lease · Solve the implicit rate on fixed receipts and the unguaranteed residual. The residual is settled in kind. The buyer is a financier with no additional direct costs.',
    );
    s.notes.push(
      'Confirm that control transferred despite the finance lease classification. The buyer yield is ' +
        (rate * 100).toFixed(5) +
        '% per period.',
    );
  }
  w.basis.push(
    'Buyer entries assume full collection. Assess credit losses, taxes and acquisition costs separately.',
  );
}
