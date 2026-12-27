import type { LessorInputs, Schedule, Period } from './types';
import type { LessorWork } from './lessorTypes';
import {
  amount,
  amortize,
  calendar,
  check,
  count,
  periodic,
  periodsPerYear,
  pv,
  sum,
  yieldFor,
} from './schedule';
import { series } from './lesseeInputs';
import { money } from './lesseeJournal';
import { lessorJournal } from './lessorJournal';

const pct = (x: number) => (100 * x).toFixed(4) + '%';

function payments(x: LessorInputs, n: number, f: number) {
  if (x.useCustomSchedule)
    return series(
      x.customPayments?.replace(/(\d)\.(?=\s*(?:[,;\n]|$))/g, '$1'),
      'contractual payments',
      n,
    ).map(money);
  const step = amount(x.rentEscalation || 0, 'annual increase') / 100;
  return Array.from({ length: n }, (_, i) =>
    money(amount(x.paymentAmount * (1 + step) ** Math.floor(i / f), 'rent')),
  );
}

export function calculateLessor(x: LessorInputs): Schedule {
  const f = periodsPerYear(x.frequency),
    n = count(x.term, f),
    periods = calendar(x.commencementDate, n, f),
    op = x.classification === 'operating';
  check(op || x.classification === 'finance', 'Choose the lease classification.');
  check(['advance', 'arrears'].includes(x.timing), 'Choose the payment timing.');
  check(!x.modification, 'Re-enter the lessor change and select its accounting treatment.');
  check(
    !x.fvLand && !x.fvBuilding,
    'Allocate the contract to land and buildings first and assess each component separately.',
  );
  const event = x.revision;
  const first = event ? event.period - 1 : n;
  if (event) {
    check(
      Number.isInteger(first) && first >= 1 && first < n,
      'Select an effective period within the original lease, after commencement.',
    );
    check(
      Number.isInteger(event.count) &&
        event.count > 0 &&
        (event.kind === 'separate' ? 0 : first) + event.count <= 1200,
      'Enter a revised term in whole periods. Each schedule supports up to 1,200 periods.',
    );
    check(
      op ? event.kind === 'operating' : ['separate', 'finance', 'convert', 'residual'].includes(event.kind),
      'Review the classification of this modification.',
    );
    check(
      !x.weights,
      'Supply straight-line income for an operating modification. Reassess alternative benefit patterns separately.',
    );
    if (event.kind === 'convert')
      check(
        !Object.keys(x.credit || {}).length,
        'Review credit allowances separately before converting to an operating lease.',
      );
  }
  const original = payments(x, n, f),
    ratio = x.servicePrice
      ? amount(x.leasePrice ?? 0, 'lease price', true) /
        (x.leasePrice! + amount(x.servicePrice, 'service price', true))
      : 1;
  const rents = original.map((c) => money(c * ratio));
  // Cash is settled in cents. Assign the remainder to services to keep every invoice intact.
  const revised = event?.kind === 'operating' || event?.kind === 'finance';
  const length = revised ? first + event.count : event?.kind === 'convert' ? first : n;
  const timeline = calendar(x.commencementDate, length, f);
  const incentive = money(amount(x.leaseIncentives ?? 0, 'upfront lease incentive'));
  const costs = money(amount(op ? x.operatingIdc : x.idc, 'direct costs'));
  for (const [name, v] of [
    ['variable rent', x.variables],
    ['index differences', x.indexed],
  ] as const) {
    if (v)
      check(
        v.length === length,
        'Enter ' + length + ' amounts for ' + name + ', including zeros. Use the schedule after changes.',
      );
  }
  const w: LessorWork = {
    initial: [],
    basis: [],
    assetClass: x.assetClass || 'Underlying asset',
    risk: x.risk,
    reportDate: x.reportDate,
    reportFrom: x.reportFrom,
    credit: x.credit || {},
    assetCosts: [],
    carrying: 0,
    difference: 0,
    exposure: 0,
    terminalCash: 0,
    returned: 0,
    endAction: x.endAction || 'return',
    residual: 0,
    original: [],
    flows: timeline.map((p, i) => {
      const modified = revised && i >= first;
      const total = modified ? money(amount(event.cash, 'revised receipt')) : original[i];
      const fixed = modified ? money(total * ratio) : rents[i];
      const indexed = money(x.indexed?.[i] ?? 0);
      const variable = money(amount(x.variables?.[i] ?? 0, 'usage income'));
      check(
        Number.isFinite(indexed) && Math.abs(indexed) < 1e13 && fixed + indexed >= -1e-6,
        'The index decrease exceeds fixed rent in period ' + p.period + '.',
      );
      return {
        ...p,
        due: x.timing === 'arrears' ? p.date : p.start,
        incentive: i === 0 ? incentive : modified && i === first ? money(event.incentive) : 0,
        costs: i === 0 ? costs : modified && i === first ? money(event.costs) : 0,
        fixed,
        service: money(total - fixed),
        variable,
        indexed,
      };
    }),
  };
  const s: Schedule = {
    lessor: w,
    classification: x.classification,
    title: op ? 'Operating lessor' : x.lessorType === 'dealer' ? 'Manufacturer / dealer' : 'Finance lessor',
    commencementDate: x.commencementDate,
    n: length,
    frequency: f,
    timing: x.timing,
    currency: x.currency || 'USD',
    liabilityRows: [],
    rouRows: [],
    journalEntries: [],
    notes: [],
    rate: 0,
    upfront: 0,
    PV: 0,
    ROUAsset: 0,
    kpis: {},
  };
  w.basis.push(
    'IFRS 16.61–66 · ' +
      (op ? 'Operating lease' : 'Finance lease') +
      ' selected at inception' +
      (x.inception ? ' on ' + x.inception : '') +
      '. ' +
      (x.rationale || 'Document how risks and rewards are shared. Classification requires judgement.'),
    ...(x.indicators?.map((v) => 'Indicator considered · ' + v) ?? []),
  );
  if (x.economicLife)
    w.basis.push(
      'Term as a share of economic life · ' +
        pct(x.term / x.economicLife) +
        '. No automatic threshold applies.',
    );
  if (x.indicators?.length && op)
    s.notes.push(
      'You selected finance lease indicators. Document why the overall contract still supports operating classification.',
    );
  if (ratio < 1)
    w.basis.push(
      'IFRS 16.17 and IFRS 15 · ' +
        pct(ratio) +
        ' of each fixed invoice relates to the lease. The remainder pays for a distinct service provided evenly within that period. Incentives, variable amounts and terminal terms relate exclusively to the lease.',
    );
  if (x.variables || x.indexed)
    w.basis.push(
      'Actual usage payments and changes from the commencement index are earned and settled at each period end. The initial schedule includes rent at the commencement index.',
    );
  if (op) operating(s, x, periods, rents);
  else finance(s, x, periods, rents);
  if (event?.kind === 'convert' || event?.kind === 'separate') {
    const convert = event.kind === 'convert',
      date = periods[first].start;
    const balance = s.liabilityRows[first - 1].closingBalance;
    const more = calculateLessor({
      classification: 'finance',
      lessorType: 'financier',
      idc: 0,
      implicitRate: 0,
      fairValue: 0,
      grv: 0,
      urv: 0,
      assetCost: 0,
      dealerCost: 0,
      marketRate: 0,
      usefulLife: 0,
      residualValue: 0,
      operatingIdc: 0,
      ...event.extra,
      frequency: x.frequency,
      currency: x.currency,
      timing: x.timing,
      rateBasis: x.rateBasis,
      commencementDate: date,
      term: event.count / f,
      paymentAmount: event.cash,
      reportDate: x.reportDate,
      reportFrom: x.reportFrom,
      ...(convert ? { assetCost: balance, classification: 'operating' } : {}),
    });
    more.title = (convert ? 'Replacement · ' : 'Additional · ') + more.title;
    more.lessor!.transfer = convert;
    s.separateLeases = [more];
    w.change = {
      kind: event.kind,
      date,
      before: balance,
      after: convert ? 0 : balance,
      description: convert
        ? 'IFRS 16.80(a) · Transfer net investment to the underlying asset. The replacement operating schedule starts on this date.'
        : 'IFRS 16.79 · Additional right of use at a commensurate stand-alone price. The existing schedule continues unchanged.',
    };
  }
  if (w.change) {
    if (!op)
      s.notes.push(
        'Investment figures in the overview are measured at commencement. The schedule shows the change on its effective date.',
      );
    s.notes.push(w.change.date + ' · ' + w.change.description);
    w.basis.push(w.change.description);
  }
  w.basis.push(
    'IFRS 16.92 · ' +
      (x.risk ||
        'Add the nature of the leasing activity, retained rights, residual risk and safeguards to the entity disclosures.'),
    'Cash receipts are assumed on their due dates. Partial reporting periods use actual days within each scheduled period. Income and expense journals use changes in rounded balances.',
  );
  s.journalEntries = lessorJournal(s);
  return s;
}

function finance(s: Schedule, x: LessorInputs, periods: Period[], rents: number[]) {
  const w = s.lessor!,
    event = x.revision,
    dealer = x.lessorType === 'dealer',
    n = periods.length;
  const { costs, incentive } = w.flows[0];
  const grv = money(amount(x.grv, 'qualifying residual guarantee')),
    urv = money(amount(x.urv, 'unguaranteed residual'));
  const exercise = money(amount(x.exercise || 0, 'purchase price', x.endAction === 'purchase')),
    penalty = money(amount(x.penalty || 0, 'penalty', x.endAction === 'penalty'));
  check(
    !(
      (x.endAction === 'purchase' || x.endAction === 'transfer') &&
      (grv || urv || penalty || x.returnedValue !== undefined)
    ),
    'Ownership passes to the lessee. Remove residual values and guarantee settlements.',
  );
  const terminal = grv + urv + exercise + penalty,
    fv = amount(x.fairValue, 'fair value', dealer || !!x.solveRate);
  const first = x.timing === 'advance' ? rents[0] : 0;
  const market = dealer ? periodic(x.marketRate, s.frequency, x.rateBasis) : 0;
  let rate = dealer
    ? market
    : x.solveRate
      ? yieldFor(rents, x.timing, terminal, fv + costs + incentive)
      : periodic(x.implicitRate, s.frequency, x.rateBasis);
  const paymentsPV = pv(rents, rate, x.timing, terminal - urv) - incentive;
  const residualPV = urv / (1 + rate) ** n;
  let fair = fv;
  if (dealer) {
    const cost = money(amount(x.dealerCost, 'inventory cost', true));
    const revenue = Math.min(fv, paymentsPV),
      cogs = cost - residualPV;
    check(
      revenue >= 0 && cogs >= 0,
      'Review the selling price, incentives, inventory cost and residual value.',
    );
    const target = revenue + residualPV + incentive;
    const capped = paymentsPV > fv + 1e-7;
    if (capped) rate = yieldFor(rents, x.timing, terminal, target);
    w.sale = { revenue, cost: cogs };
    w.carrying = cost;
    s.dealerProfit = revenue - cogs;
    w.initial.push(
      ['Asset fair value', fv],
      ['Lease payments at market rate, net of incentive', paymentsPV],
      ['Sales revenue at the lower amount', revenue],
      ['Inventory carrying amount', cost],
      ['Less PV of unguaranteed residual at market rate', -residualPV],
      ['Cost of sales', cogs],
      ['Selling profit / (loss)', revenue - cogs],
      ['Selling costs expensed', -costs],
      ['Day-one result', revenue - cogs - costs],
    );
    w.basis.push(
      'IFRS 16.71–74 · Market rate per period ' +
        pct(market) +
        '. Selling costs are expensed at commencement. The unguaranteed residual is discounted at the market rate for cost of sales.',
    );
    if (capped)
      s.notes.push(
        'Fair value limits sales revenue. The finance yield is solved on the recognised investment so the schedule clears at settlement.',
      );
  } else {
    fair = amount(paymentsPV + residualPV - costs, 'implied asset fair value');
    check(
      !fv || Math.abs(fair - fv) <= 0.010001,
      'The rate implies fair value of ' +
        fair.toFixed(2) +
        '. Check the inputs or select Calculate from fair value.',
    );
    w.carrying = x.carrying === undefined ? fair : money(amount(x.carrying, 'asset carrying amount'));
    w.difference = fair - w.carrying;
    w.initial.push(
      ['PV of lease payments net of incentive', paymentsPV],
      ['PV of unguaranteed residual', residualPV],
      ['Less eligible direct costs', -costs],
      ['Implied fair value', fair],
      ['Asset carrying amount', w.carrying],
      ['Gain / (loss) on transfer', w.difference],
    );
    w.basis.push(
      'IFRS 16.67–70 · Eligible direct costs enter the implicit rate once. ' +
        (x.carrying === undefined
          ? 'Carrying amount is assumed equal to fair value.'
          : 'Carrying amount is supplied separately from fair value.'),
    );
  }
  if (fair)
    w.basis.push(
      'PV of lease payments as a share of asset fair value · ' +
        pct(paymentsPV / fair) +
        '. Excludes the unguaranteed residual. Reassess inputs at inception if terms have changed.',
    );
  w.basis.push(
    'Periodic yield · ' +
      pct(rate) +
      '. Effective annual yield · ' +
      pct(Math.expm1(Math.log1p(rate) * s.frequency)) +
      '.',
  );
  const rows = amortize(periods, rents, rate, x.timing, terminal);
  const gross = sum(rents) + terminal - first,
    net = rows[0].openingBalance;
  amount(gross, 'gross investment');
  check(gross + first > 0, 'Enter lease receipts or a terminal value.');
  w.original = rows;
  s.liabilityRows = rows;
  s.upfront = first;
  s.PV = s.NetInvestment = net;
  s.GRV = grv;
  s.URV = urv;
  s.rate = rate;
  w.initial.push(
    ['Measurement before commencement rent', net + first],
    ['Rent received at commencement', -first],
    ['Opening net investment', net],
    ['Remaining fixed rents', sum(rents) - first],
    ['Qualifying residual guarantee', grv],
    ['Unguaranteed residual at expiry', urv],
    ['Purchase price or termination penalty', exercise + penalty],
    ['Opening gross investment', gross],
    ['Unearned finance income', gross - net],
  );
  s.kpis = {
    netInvestment: net,
    unearnedIncome: gross - net,
    grossInvestment: gross,
    ...(dealer ? { sellingProfit: s.dealerProfit! } : { residualPV: (grv + urv) / (1 + rate) ** n }),
  };
  let finalUrv = urv;
  if (event?.kind === 'finance' || event?.kind === 'residual') {
    const i = event.period - 1,
      review = event.kind === 'residual';
    if (review) {
      finalUrv = money(amount(event.revisedResidual!, 'revised unguaranteed residual'));
      check(finalUrv < urv, 'Enter a reduction of the original unguaranteed residual under IFRS 16.77.');
    }
    const future = w.flows.slice(i);
    const updated = amortize(
      future,
      future.map((r) => r.fixed),
      rate,
      x.timing,
      terminal - urv + finalUrv,
    );
    // A payment at the change date is an ordinary receipt, after remeasurement.
    const r = updated[0];
    r.openingBalance += r.upfront;
    r.payment += r.upfront;
    r.principal += r.upfront;
    r.upfront = 0;
    w.change = {
      kind: event.kind,
      date: periods[i].start,
      before: rows[i].openingBalance,
      after: r.openingBalance,
      description: review
        ? 'IFRS 16.77 · Recognise the discounted reduction now. Future finance income uses the lower investment and the original yield.'
        : 'IFRS 16.80(b) and IFRS 9.5.4.3 · The financial asset continues. Discount revised cash flows at the original effective rate and recognise the difference in profit or loss.',
    };
    s.liabilityRows = rows.slice(0, i).concat(updated);
  }
  if (event?.kind === 'convert') s.liabilityRows = rows.slice(0, event.period - 1);
  w.residual = finalUrv;
  if (event?.kind !== 'convert') {
    w.exposure = grv + finalUrv;
    w.returned =
      x.returnedValue === undefined ? w.exposure : money(amount(x.returnedValue, 'value on return'));
    w.terminalCash = exercise + penalty + Math.max(0, grv - w.returned);
    if (w.exposure || w.returned)
      w.basis.push(
        'At expiry the returned asset defaults to the final residual estimate. The guarantee pays only the shortfall below its floor. Any other settlement difference is shown separately.',
      );
  }
  for (const [k, value] of Object.entries(w.credit)) {
    const i = Number(k);
    check(
      Number.isInteger(i) && i >= 0 && i < s.n,
      'Enter loss allowances for period 0 through ' + (s.n - 1) + '. Full settlement clears the allowance.',
    );
    amount(value, 'loss allowance');
  }
  let allowance = w.credit[0] || 0;
  check(money(allowance) <= money(net), 'The initial loss allowance exceeds the net investment.');
  for (const r of s.liabilityRows) {
    allowance = r.period === s.n ? 0 : (w.credit[r.period] ?? allowance);
    check(
      money(allowance) <= money(r.closingBalance),
      'Update the loss allowance for period ' + r.period + '. It exceeds the outstanding net investment.',
    );
  }
  w.basis.push(
    Object.keys(w.credit).length
      ? 'IFRS 9 · Entered allowances are closing estimates carried forward until updated or settled. Interest assumes the asset is not credit-impaired.'
      : 'IFRS 9 · No credit loss estimate was entered. Assess expected losses separately before relying on the carrying amount.',
  );
}

function operating(s: Schedule, x: LessorInputs, periods: Period[], rents: number[]) {
  const w = s.lessor!,
    event = x.revision,
    i = event ? event.period - 1 : periods.length;
  const cost = amount(x.assetCost, 'underlying asset carrying amount', true);
  const residual = amount(x.residualValue, 'asset residual value');
  check(residual <= cost, 'Residual value cannot exceed carrying amount.');
  const fair = x.depreciationMethod === 'Fair value';
  w.fair = fair;
  if (fair) {
    check(Object.keys(x.reviews || {}).length > 0, 'Enter period-end property fair values.');
    if (x.reportDate && x.reportDate >= s.commencementDate && x.reportDate <= w.flows.at(-1)!.date) {
      const ix = w.flows.findIndex((p) => p.date === x.reportDate);
      check(
        ix >= 0 && x.reviews?.[ix + 1] !== undefined,
        'Supply an IAS 40 fair value for the reporting date at a payment period end.',
      );
    }
  }
  const land = x.depreciationMethod === 'Land',
    rb = x.depreciationMethod === 'Reducing Balance';
  const life = fair || land || rb ? Infinity : count(x.usefulLife, s.frequency, 'Remaining useful life');
  const rate = rb ? amount(x.usefulLife, 'annual depreciation percentage', true) / 100 : 0;
  check(rate <= 1, 'Annual depreciation cannot exceed 100%.');
  const charge = 1 - (1 - rate) ** (1 / s.frequency);
  const { incentive, costs } = w.flows[0];
  const net = amount(sum(rents) - incentive, 'net fixed rent');
  const weights = x.weights || rents.map(() => 1);
  check(
    weights.length === rents.length && weights.every((x) => Number.isFinite(x) && x >= 0) && sum(weights) > 0,
    'Benefit weights must cover the lease and total more than zero.',
  );
  const total = sum(weights);
  let balance = 0;
  function rental(p: Period, cash: number, inc: number, income: number, last: boolean) {
    const opening = balance;
    balance = opening + inc + income - cash;
    check(!last || Math.abs(balance) < 0.005, 'The rent accrual does not clear. Check the payment schedule.');
    if (last) balance = 0;
    return {
      ...p,
      paymentDate: x.timing === 'advance' ? p.start : p.date,
      opening,
      income,
      cash,
      incentive: inc,
      closing: balance,
    };
  }
  const original = periods.map((p, j) =>
    rental(p, rents[j], j === 0 ? incentive : 0, (net * weights[j]) / total, j === periods.length - 1),
  );
  w.originalRent = original;
  s.rentalRows = original;
  if (event) {
    const future = w.flows.slice(i),
      inc = future[0].incentive;
    balance = original[i].opening;
    const newIncome = (sum(future.map((r) => r.fixed)) - inc - balance) / future.length;
    w.change = {
      kind: 'operating',
      date: periods[i].start,
      before: balance,
      after: balance + inc,
      description:
        'IFRS 16.87 · Start a new operating lease. Carry accrued or prepaid rent and unamortised direct costs into the remaining term.',
    };
    s.rentalRows = original
      .slice(0, i)
      .concat(future.map((p, j) => rental(p, p.fixed, p.incentive, newIncome, j === future.length - 1)));
    w.initial.push(
      ['Accrued / (deferred) rent at change', original[i].opening],
      ['New rent income per period', newIncome],
    );
  }
  // Keep a parallel unimpaired carrying amount as the IAS 36 reversal ceiling.
  for (const k of Object.keys(x.reviews || {}))
    check(Number(k) > 0 && Number(k) <= s.n, 'Enter assessments at period ends from 1 through ' + s.n + '.');
  let asset = cost,
    unimpaired = cost,
    idc = 0,
    normalIdc = 0,
    left = total;
  const dep = (v: number, j: number) =>
    land || fair
      ? 0
      : Math.min(
          Math.max(0, v - residual),
          rb ? v * charge : Math.max(0, v - residual) / Math.max(1, life - j),
        );
  s.rouRows = w.flows.map((p, j) => {
    if (j === i) left = s.n - i;
    idc += p.costs;
    normalIdc += p.costs;
    const weight = j < i ? weights[j] : 1,
      share = left > 0 ? Math.min(1, weight / left) : 0;
    const opening = asset + idc;
    const depreciation = dep(asset, j),
      idcExpense = idc * share;
    left -= weight;
    asset -= depreciation;
    idc -= idcExpense;
    unimpaired -= dep(unimpaired, j);
    normalIdc *= 1 - share;
    const review = x.reviews?.[j + 1];
    let adjustment = 0;
    if (fair && review !== undefined) {
      const goal = amount(review, 'investment property fair value');
      check(goal >= idc, 'Check the property value and remaining direct costs.');
      adjustment = goal - asset - idc;
      asset = goal - idc;
    } else if (review !== undefined) {
      const ceiling = unimpaired + normalIdc,
        book = asset + idc;
      const goal = Math.min(amount(review, 'recoverable amount'), ceiling);
      adjustment = goal - book;
      if (goal === ceiling) {
        asset = unimpaired;
        idc = normalIdc;
      } else if (adjustment) {
        const fraction = adjustment > 0 ? (unimpaired - asset) / (ceiling - book) : asset / book;
        asset += adjustment * fraction;
        idc = goal - asset;
      }
    }
    w.assetCosts.push(idc);
    return {
      ...p,
      opening,
      depreciation,
      idcExpense,
      adjustment,
      assessed: review !== undefined,
      closing: asset + idc,
    };
  });
  s.assetCost = cost;
  s.capitalizedIDC = costs;
  w.carrying = cost;
  const earned = sum(s.rentalRows.map((r) => r.income));
  s.kpis = {
    netRent: earned,
    ...(x.weights || event ? { firstRental: original[0].income } : { periodicIncome: original[0].income }),
    initialCarrying: cost + costs,
    firstDepreciation: s.rouRows[0].depreciation,
  };
  w.initial.unshift(
    ['Original fixed receipts', sum(rents)],
    ['Upfront incentive', -incentive],
    ['Original net consideration', net],
    ['Underlying asset carrying amount', cost],
    ['Capitalised direct costs', costs],
    ['Opening carrying amount', cost + costs],
  );
  w.basis.push(
    'IFRS 16.81–88 · ' +
      (x.weights
        ? 'The supplied benefit pattern allocates rent and initial direct costs. Document why this pattern better represents consumption.'
        : 'Net rent and initial direct costs are spread evenly over the applicable term.') +
      ' No selling profit is recognised.',
    fair
      ? 'IAS 40 · Supply the value of the entire investment property excluding rent balances recognised separately. Value changes enter profit or loss. No depreciation is charged.'
      : land
        ? 'Indefinite-life land is not depreciated. Assess building components separately.'
        : rb
          ? 'Depreciation uses the periodic equivalent of the annual reducing balance rate and stops at residual value.'
          : 'Depreciation uses remaining useful life, independently of the lease term.',
  );
  if (!fair && Object.keys(x.reviews || {}).length)
    w.basis.push(
      'IAS 36 · Recoverable amounts apply to a single cost-model asset including remaining direct costs. Reversals require a change in estimates and are capped at the unimpaired amount.',
    );
}
