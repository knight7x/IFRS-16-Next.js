import type { Mode, Schedule } from './types';
import { compareModification, illustrations, modifications, publishedChecks } from './publishedChecks';

// Only the reference column is transcribed. Never derive a reference from run(),
// nor substitute a rounded source balance into the calculator.
type Reading = [label: string, published: number, actual: number | undefined];
type Citation = { publisher: string; reference: string; publication: string; href?: string };
type Benchmark = Citation & {
  id: string;
  mode: Mode;
  key: string;
  title: string;
  facts: string;
  method: string;
  read: (schedule: Schedule) => Reading[];
};

const leaseback =
  'https://www.efrag.org/system/files/sites/webpublishing/Project%20Documents/2006160816445620/Published%20Amendments%20-%20Lease%20Liability%20in%20a%20Sale%20and%20Leaseback%20Amendments%20to%20IFRS%2016.pdf';

function ie(number: string, page: number, pages: string, amended = false): Citation {
  return {
    publisher: 'IFRS Foundation',
    reference: 'IFRS 16 · Example ' + number,
    publication: amended
      ? 'Lease Liability in a Sale and Leaseback, September 2022, PDF pp. ' + pages
      : 'IFRS 16 Illustrative Examples, 2023 edition, PDF ' + (pages.includes('–') ? 'pp. ' : 'p. ') + pages,
    href: (amended ? leaseback : illustrations) + '#page=' + page,
  };
}
function kpmg(number: number, page: number, pages: string): Citation {
  return {
    publisher: 'KPMG',
    reference: 'KPMG · Example ' + number,
    publication: 'Lease modifications, 2018, PDF pp. ' + pages,
    href: modifications + '#page=' + page,
  };
}
function ey(number: number, pages: string): Citation {
  return {
    publisher: 'EY',
    reference: 'EY · Illustration ' + number,
    publication: 'Applying IFRS — A closer look at IFRS 16 Leases, December 2020, ' + pages,
  };
}
function variableExpense(s: Schedule, year: number) {
  return (
    s.journalEntries.find((j) => j.date === year + '-12-31' && j.account === 'Variable lease expense')
      ?.debit ?? undefined
  );
}

const featured = publishedChecks.map(
  (item): Benchmark => ({
    ...(item.key === 'shorter' ? ie('18', 34, '32–34') : kpmg(3, 14, '14–15')),
    id: item.key === 'shorter' ? 'ie18' : 'kpmg-3',
    mode: 'lessee',
    key: item.key,
    title: item.title,
    facts: item.facts,
    method: item.method,
    read: (s) => compareModification(item, s).map((row) => [row.label, row.published, row.value]),
  }),
);

const variableFacts =
  'A building carried at 1,000,000 sells for its fair value of 1,800,000. The seller retains 25% of the use for five years at 3%. Year two cash is 99,321. The preset splits rent using an illustrative fixed base of 85,000.';

export const benchmarks: Benchmark[] = [
  {
    ...ie('13', 25, '25–27'),
    id: 'ie13',
    mode: 'lessee',
    key: 'extension',
    title: 'Exercising a five-year extension option',
    facts:
      'Ten annual payments of 50,000 in advance at 5%. Initial direct costs are 20,000 and the incentive is 5,000. At the start of year seven, add five payments of 55,000 and use 6%.',
    method:
      'Compare both balances before paying rent. Subtracting the printed amounts gives 378,174 − 186,162 = 192,012. Using the unrounded present values gives 192,011.20.',
    read: (s) => [
      ['Initial lease liability', 355391, s.PV],
      ['Initial right-of-use asset', 420391, s.ROUAsset],
      ['Liability before extension', 186162, s.modData?.oldLiability],
      ['Remeasured liability', 378174, s.modData?.beforeRent],
      ['Increase in liability', 192012, s.modData?.remeasurement],
    ],
  },
  {
    ...ie('14A', 28, '28–29'),
    id: 'ie14a',
    mode: 'lessee',
    key: 'index',
    title: 'Rent reset using the consumer price index',
    facts:
      'The lease runs for ten years at 50,000 a year in advance. At the start of year three the index moves from 125 to 135. The rate stays at 5%.',
    method:
      'Use 54,000 for each of the eight remaining payments. Measure the liability immediately before paying the revised year three rent.',
    read: (s) => [
      ['Initial lease liability', 355391, s.PV],
      ['Liability before reset', 339319, s.modData?.oldLiability],
      ['Remeasured liability', 366464, s.modData?.beforeRent],
      ['Increase in liability', 27145, s.modData?.remeasurement],
      ['Revised advance rent', 54000, s.modData?.advance],
    ],
  },
  {
    ...ie('14B', 30, '28–30'),
    id: 'ie14b',
    mode: 'lessee',
    key: 'sales',
    title: 'Rent linked to sales',
    facts: 'Ten years of 50,000 in advance at 5%, plus 1% of sales. First-year sales are 800,000.',
    method:
      'Exclude turnover rent from the opening liability. Check the separate expense in the year one journal when sales trigger the payment.',
    read: (s) => [
      ['Initial lease liability', 355391, s.PV],
      ['Initial right-of-use asset', 405391, s.ROUAsset],
      ['Year one variable expense', 8000, variableExpense(s, 2026)],
    ],
  },
  {
    ...ie('16', 31, '30–31'),
    id: 'ie16',
    mode: 'lessee',
    key: 'longer',
    title: 'Extending a lease at the same rent',
    facts:
      'Annual arrears of 100,000 for ten years at 6%. After six years, the parties agree to four extra years and a 7% discount rate.',
    method:
      'Compare four remaining payments at the old rate with eight at the new rate. The increase adjusts the right-of-use asset.',
    read: (s) => [
      ['Liability before extension', 346511, s.modData?.oldLiability],
      ['Revised liability', 597130, s.modData?.newLiability],
      ['Increase in liability', 250619, s.modData?.remeasurement],
    ],
  },
  {
    ...ie('17', 32, '31–32'),
    id: 'ie17',
    mode: 'lessee',
    key: 'space',
    title: 'Returning half the leased space',
    facts:
      'Ten years at 50,000 in arrears and 6%. Half the space is returned after year five. The last five payments fall to 30,000 and the new rate is 5%.',
    method:
      'First remove half the liability and asset. Then compare the remaining liability with the present value of the revised rent.',
    read: (s) => [
      ['Liability removed', 105309, s.modData?.removedLiability],
      ['Asset removed', 92001, s.modData?.removedAsset],
      ['Gain on termination', 13308, s.modData?.gainLoss],
      ['Remeasurement', 24575, s.modData?.remeasurement],
      ['Revised liability', 129884, s.modData?.newLiability],
    ],
  },
  featured[0],
  {
    ...ie('19', 35, '35'),
    id: 'ie19',
    mode: 'lessee',
    key: 'discount',
    title: 'Reducing rent without changing scope',
    facts:
      'Halfway through a ten-year lease, annual arrears fall from 100,000 to 95,000. The discount rate changes from 6% to 7%.',
    method:
      'The source subtracts 389,519 from 421,236. Subtracting the two present values before rounding gives a reduction of 31,717.62. The asset falls by the same amount.',
    read: (s) => [
      ['Liability before reduction', 421236, s.modData?.oldLiability],
      ['Revised liability', 389519, s.modData?.newLiability],
      ['Reduction in liability', 31717, -(s.modData?.remeasurement ?? NaN)],
    ],
  },
  featured[1],
  {
    ...ey(18, 'pp. 92–93'),
    id: 'ey-18',
    mode: 'lessor',
    key: 'advanceFinance',
    title: 'Finance lease with advance receipts',
    facts:
      'Equipment worth 10,000 earns five annual rentals of 2,100 in advance. The unguaranteed residual value is 1,000.',
    method:
      'Solve for the implicit rate using all five receipts and the residual. The first rent reduces the amount earning interest to 7,900. The source displays the rate as 6.62%.',
    read: (s) => [
      ['Investment before first rent', 10000, s.PV + s.upfront],
      ['Year one finance income', 523, s.liabilityRows[0].interest],
      ['Year one closing investment', 8423, s.liabilityRows[0].closingBalance],
      ['Year two finance income', 419, s.liabilityRows[1].interest],
    ],
  },
  {
    ...ey(20, 'pp. 97–99'),
    id: 'ey-20',
    mode: 'lessor',
    key: 'dealerResidual',
    title: 'Dealer profit and a residual guarantee',
    facts:
      'Equipment costing 100,000 has a fair value of 111,000. Ten year-end rentals of 15,000 are followed by a residual of 50,000, including a guarantee of 30,000.',
    method:
      'The preset uses the implied rate of 10.07826092% as the market rate. EY prints 10.078%. Discount the unguaranteed 20,000 separately when calculating cost of sales.',
    read: (s) => [
      ['Opening net investment', 111000, s.PV],
      ['Sales revenue', 103344, s.lessor?.sale?.revenue],
      ['Cost of sales', 92344, s.lessor?.sale?.cost],
      ['Selling profit', 11000, s.dealerProfit],
      ['Year one finance income', 11187, s.liabilityRows[0].interest],
      ['Year one closing investment', 107187, s.liabilityRows[0].closingBalance],
    ],
  },
  {
    ...kpmg(16, 39, '39–41'),
    id: 'kpmg-16',
    mode: 'lessor',
    key: 'officeExtension',
    title: 'Operating lease extension and accrued rent',
    facts:
      'Office rent starts at 100,000 in arrears and grows 2% annually for ten years. After year five, the parties agree ten remaining rents of 110,000. The illustrative property cost and useful life do not affect rental income.',
    method:
      'KPMG carries forward 27,081 using whole-unit annual income and rents. With rents to cents and unrounded income, the accrual is about 27,082. Deduct one tenth of that balance from each of the ten remaining rents.',
    read: (s) => [
      ['Original annual income', 109497, s.rentalRows?.[0].income],
      ['Year one accrued rent', 9497, s.rentalRows?.[0].closing],
      ['Year five accrued rent', 27081, s.rentalRows?.[4].closing],
      ['Revised annual income', 107292, s.rentalRows?.[5].income],
      ['Year six accrued rent', 24373, s.rentalRows?.[5].closing],
    ],
  },
  {
    ...ie('24', 8, '8–10', true),
    id: 'ie24',
    mode: 'saleandleaseback',
    key: 'example24',
    title: 'Above-market sale with separate financing',
    facts:
      'A building carried at 1,000,000 sells for 2,000,000 against fair value of 1,800,000. The seller pays 120,000 in arrears for 18 years at 4.5%.',
    method:
      'The source shows 1,459,200 for the present value of all payments. Discounting the stated cash flows gives 1,459,199.02. Separating the extra financing leaves 1,259,199.02 for the lease. Multiply the 800,000 gain by the share of rights transferred, calculated as one minus the lease liability divided by 1,800,000.',
    read: (s) => [
      ['PV of all payments', 1459200, s.PV + (s.financialLiability ?? NaN)],
      ['Additional financing', 200000, s.financialLiability],
      ['Lease liability', 1259200, s.PV],
      ['Right-of-use asset', 699555, s.ROUAsset],
      ['Gain on rights transferred', 240355, s.profitLoss],
      ['Annual lease payment', 103553, s.liabilityRows[0].payment],
      ['Annual financing payment', 16447, s.sale?.financeCash[0]],
    ],
  },
  ...(['expected', 'equal'] as const).map((key): Benchmark => {
    const expected = key === 'expected';
    return {
      ...ie('25', expected ? 12 : 13, expected ? '11–12' : '11–13', true),
      id: 'ie25-' + key,
      mode: 'saleandleaseback',
      key,
      title: expected
        ? 'Variable leaseback with expected payments'
        : 'Variable leaseback with equal payments',
      facts: variableFacts,
      method: expected
        ? 'Deduct 95,902 from the opening liability plus 3% interest in year one. The excess of year two cash over the scheduled 98,124 is expensed in the year two journal.'
        : 'Use a level annual payment that amortises the liability over five years. Compare year two cash with that amount to calculate the expense.',
      read: (s) => [
        ['Opening lease liability', 450000, s.PV],
        ['Right-of-use asset', 250000, s.ROUAsset],
        ['Gain on rights transferred', 600000, s.profitLoss],
        ['Year one closing liability', expected ? 367598 : 365240, s.liabilityRows[0].closingBalance],
        ['Year two scheduled rent', expected ? 98124 : 98260, s.liabilityRows[1].payment],
        ['Year two interest', expected ? 11028 : 10957, s.liabilityRows[1].interest],
        ['Year two variable expense', expected ? 1197 : 1061, variableExpense(s, 2027)],
      ],
    };
  }),
];

export function compareReadings({ read, ...source }: Benchmark, schedule: Schedule) {
  const readings = read(schedule).map(([label, published, actual]) => {
    if (actual === undefined || !Number.isFinite(actual) || !Number.isSafeInteger(published)) {
      throw new Error('Missing or invalid amount for ' + source.id + ' / ' + label);
    }
    // Compare full precision with the source's whole units, independently
    // of the two decimal places that will be printed in the browser.
    return { label, published, actual, difference: Math.round(actual) - published };
  });
  return { ...source, readings, differences: readings.filter((r) => r.difference !== 0).length };
}
