import type { saleExamples } from '../saleExamples';
import { posting, type Guide } from './definition';

type Key = keyof typeof saleExamples;
const variableTerms =
  'A building carried at 1,000,000 sells for its fair value of 1,800,000. The seller retains 25% of its use for five years at 3%. The example assumes an 85,000 fixed base plus variable rent. Year two cash is 99,321.';

export const saleGuides: Record<Key, Guide<Key>> = {
  below: {
    slug: 'sale-and-leaseback-below-market',
    title: 'Sale and leaseback below market value',
    question:
      'Why does an asset sold below fair value create prepaid rent, and how much of the gain can the seller recognise?',
    terms:
      'An asset carried at 80,000 sells for 90,000. Its fair value of 100,000 is the more readily determinable benchmark. The seller pays three year-end rents of 10,000 at 10%.',
    reference: 'IFRS 16.99–102',
    tags: 'below market terms off market fair value prepayment prepaid rent seller lessee gain',
    related: ['fair', 'above'],
    steps: (s) => [
      [
        'Prepaid rent',
        s.prepayment!,
        'Deduct the cash proceeds from fair value. The seller has effectively paid part of the rent by accepting a lower price.',
      ],
      [
        'Retained right of use',
        s.ROUAsset,
        'Add the prepayment to the present value of the three rents. Divide by 100,000 and multiply the resulting retained proportion by the old carrying amount of 80,000.',
      ],
      [
        'Gain on rights transferred',
        s.profitLoss!,
        'The total gain at fair value is 20,000. Recognise only the percentage transferred to the buyer. The prepaid rent is already reflected in the retained right.',
      ],
    ],
  },
  fair: {
    slug: 'sale-and-leaseback-at-fair-value',
    title: 'Sale and leaseback at fair value',
    question:
      'If the selling price equals fair value, why is the recorded gain smaller than the difference between proceeds and book value?',
    terms:
      'The seller receives 100,000 for an asset carried at 80,000. Fair value is 100,000. The leaseback requires three annual payments of 10,000 in arrears, discounted at 10%.',
    reference: 'IFRS 16.99–100',
    tags: 'fair value retained rights gain seller lessee buyer lessor journal entries',
    related: ['below', 'above'],
    steps: (s) => [
      [
        'Leaseback liability',
        s.PV,
        'Discount the three payments at 10%. The cash price equals fair value and the rent is on market terms.',
      ],
      [
        'Retained proportion',
        s.retainedRatio!,
        'Use the present value of rent divided by the asset fair value to estimate the share of use retained. Apply that proportion to 80,000 for the new asset.',
        'rate',
      ],
      [
        'Recognised gain',
        s.profitLoss!,
        'Apply the transferred proportion to the 20,000 excess of fair value over carrying amount. The retained right accounts for the rest.',
      ],
    ],
  },
  above: {
    slug: 'sale-and-leaseback-above-market-financing',
    title: 'Above-market sale and leaseback financing',
    question:
      'How do you separate rent and a loan when the buyer pays more than fair value and the two discount rates differ?',
    terms:
      'An asset with a carrying amount of 80,000 and fair value of 100,000 sells for 110,000. The seller pays 10,000 at each of three year-ends. The loan rate is 7% and the lease rate is 10%.',
    reference: 'IFRS 16.100–102 · IFRS 9',
    tags: 'above market sale price excess proceeds additional financing separate loan off market',
    related: ['market', 'example24'],
    highlight: 0,
    steps: (s) => [
      [
        'Additional financing',
        s.financialLiability!,
        'Separate the amount paid above the more readily determinable fair value from the sale proceeds. Treat it as borrowing.',
      ],
      [
        'Annual loan payment',
        s.sale!.financeCash[0],
        'Find the level payment that amortises 10,000 over three years at 7%. Deduct it from each contractual payment to isolate the rent.',
      ],
      [
        'Lease liability',
        s.PV,
        'Discount just the remaining rent at 10%. Use that lease component to measure the retained right and calculate the gain.',
      ],
    ],
  },
  example24: {
    slug: 'ifrs-16-example-24-building-sale-and-leaseback',
    title: 'Building sale and leaseback with a financing component',
    question:
      'How does IFRS 16 Example 24 split a building sale between a lease liability, additional financing and a gain?',
    terms:
      'A building carried at 1,000,000 sells for 2,000,000. Fair value is 1,800,000. The seller pays 120,000 at the end of each of 18 years. The implicit annual rate is 4.5%.',
    reference: 'IFRS 16.100–102 · Illustrative Example 24',
    tags: 'IE24 sale and leaseback above market proceeds annual loan building',
    related: ['above', 'fair'],
    steps: (s) => [
      [
        'PV of all payments',
        s.PV + s.financialLiability!,
        'Discount all 18 payments at 4.5%. The published example shows 1,459,200. Discounting the cash flows without intermediate rounding gives a slightly lower amount.',
      ],
      [
        'Lease component',
        s.PV,
        'Remove the 200,000 above fair value as separate financing. Divide the remaining present value by 1,800,000 to determine the share retained.',
      ],
      [
        'Gain on rights transferred',
        s.profitLoss!,
        'Multiply the 800,000 gain at fair value by the share transferred. The validation centre shows the one-unit differences from the printed example.',
      ],
    ],
  },
  expected: {
    slug: 'sale-and-leaseback-expected-variable-payments',
    title: 'Variable leaseback using expected payments',
    question:
      'How does the seller account for actual rent above the expected payment in year two of IFRS 16 Example 25?',
    terms: variableTerms,
    reference: 'IFRS 16.100(a) and 102A · Illustrative Example 25',
    tags: 'expected payments sale and leaseback variable consideration liability method 1',
    related: ['equal', 'usage'],
    focus: '2027-12-31',
    steps: (s) => [
      [
        'Initial lease liability',
        s.PV,
        'Use the assessed 25% retained right. The initial liability is 25% of fair value, while the right-of-use asset is 25% of the former carrying amount.',
      ],
      [
        'Scheduled year two rent',
        s.liabilityRows[1].payment,
        'Use the commencement estimate of 85,000 plus 13,124 in year two. The schedule reduces the liability using this amount.',
      ],
      [
        'Year two variable expense',
        posting(s, 'Variable lease expense', '2027-12-31'),
        'Subtract scheduled rent from the actual 99,321. Recognise the excess in profit or loss without recognising a further gain on retained use.',
      ],
    ],
  },
  equal: {
    slug: 'sale-and-leaseback-equal-payments',
    title: 'Variable leaseback using equal payments',
    question: 'How does a level payment schedule change the year two expense in IFRS 16 Example 25?',
    terms: variableTerms,
    reference: 'IFRS 16.100(a) and 102A · Illustrative Example 25',
    tags: 'equal amounts level fixed schedule sale and leaseback variable consideration method 2',
    related: ['expected', 'usage'],
    focus: '2027-12-31',
    steps: (s) => [
      [
        'Initial lease liability',
        s.PV,
        'Start from the same 25% assessed right as the expected payments approach. The opening gain and asset are unchanged.',
      ],
      [
        'Level annual payment',
        s.liabilityRows[1].payment,
        'Divide 450,000 by the present value factor for a five-year annuity in arrears at 3%. The result amortises the opening liability.',
      ],
      [
        'Year two variable expense',
        posting(s, 'Variable lease expense', '2027-12-31'),
        'Deduct the unrounded level payment from actual rent of 99,321. This timing difference affects expense even though the actual payment is identical under both methods.',
      ],
    ],
  },
  market: {
    slug: 'sale-and-leaseback-market-rent-benchmark',
    title: 'Market rent as the leaseback benchmark',
    question:
      'How do you measure off-market financing when market rents are easier to establish than the price of the asset?',
    terms:
      'The seller receives 108,000 for an asset carried at 80,000. Three annual rents of 10,000 are payable in arrears. Comparable market rents are 7,500 per year. Use 10% for both streams.',
    reference: 'IFRS 16.100–102',
    tags: 'off market comparison more readily determinable benchmark sale and leaseback financing',
    related: ['above', 'below'],
    highlight: 0,
    steps: (s) => [
      [
        'Financing component',
        s.sale!.extra,
        'Discount the 2,500 annual difference over three years. Market rent is the more readily determinable measure in this case.',
      ],
      [
        'Adjusted sale proceeds',
        s.sale!.fair,
        'Subtract the financing component from 108,000. Do not make an additional price-based adjustment to the same proceeds.',
      ],
      [
        'Lease liability',
        s.PV,
        'Only the three market rents of 7,500 enter the lease component. Discount these amounts at 10%.',
      ],
    ],
  },
  advance: {
    slug: 'sale-and-leaseback-quarterly-rent-in-advance',
    title: 'Quarterly leaseback payments in advance',
    question:
      'How does the first payment affect both the lease liability and extra financing in an 18-month leaseback?',
    terms:
      'Proceeds are 108,000, fair value is 100,000 and carrying amount is 80,000. Six advance payments are due, starting with 4,000, followed by two of 4,500 and three of 5,000. The effective annual rate is 10%.',
    reference: 'IFRS 16.100–102A',
    tags: 'stepped irregular quarter effective annual advance financing sale and leaseback',
    related: ['above', 'example24'],
    steps: (s) => [
      [
        'Effective quarterly rate',
        s.rate,
        'Take the fourth root of 1.10 and subtract one. The first instalment falls at commencement and is not discounted.',
        'rate',
      ],
      [
        'Lease portion paid immediately',
        s.upfront,
        'Separate 8,000 of financing from the proceeds. In this illustration each stepped payment is split proportionately between the financing and the lease.',
      ],
      [
        'Lease liability after payment',
        s.PV,
        'Deduct the first lease portion from the value of the lease payments. The first financing portion reduces the separate borrowing at the same time.',
      ],
    ],
  },
  usage: {
    slug: 'sale-and-leaseback-fully-variable-rent',
    title: 'Sale and leaseback with fully variable rent',
    question: 'Can a seller recognise a leaseback liability when all payments depend on turnover?',
    terms:
      'An asset carried at 80,000 sells for fair value of 100,000. Expected payments over three years are 12,000, 12,500 and 13,000. Use 10% to value retained use. Actual first-year rent is 11,000.',
    reference: 'IFRS 16.100(a) and 102A',
    tags: 'turnover revenue percentage sale and leaseback fully contingent variable zero fixed rent',
    related: ['expected', 'equal'],
    focus: '2026-12-31',
    highlight: 0,
    steps: (s) => [
      [
        'Opening liability',
        s.PV,
        'This illustration estimates the retained proportion using the present value of expected rent divided by fair value. The leaseback has a liability even without a fixed minimum.',
      ],
      [
        'Retained asset',
        s.ROUAsset,
        'Apply that proportion to the old carrying amount of 80,000. Limit the sale gain to rights transferred.',
      ],
      [
        'Year one expense credit',
        posting(s, 'Variable lease expense', '2026-12-31', 'credit'),
        'The scheduled payment is 12,000 and only 11,000 is paid. Credit the difference to profit or loss while keeping the liability on its expected payment schedule.',
      ],
    ],
  },
  finance: {
    slug: 'buyer-lessor-finance-leaseback',
    title: 'Buyer-lessor accounting for a finance leaseback',
    question:
      'How does the buyer measure its investment if the asset purchase qualifies as a sale and the subsequent lease is classified as finance?',
    terms:
      'The buyer pays 100,000 and expects five year-end rents of 22,500 plus a residual of 12,000. This case assumes the control transfer is supported and the leaseback transfers substantially all risks and rewards. Both assessments require evidence.',
    reference: 'IFRS 16.61–70 and 100(b) · IFRS 15',
    tags: 'buyer lessor net investment finance sale and leaseback purchase control',
    related: ['fair', 'repurchase'],
    focus: 'buyer',
    highlight: 0,
    steps: (s) => [
      [
        'Buyer net investment',
        s.sale!.buyerInvestment![0].openingBalance,
        'First record the purchase at 100,000. At lease commencement the buyer transfers the asset carrying amount into a finance lease receivable.',
      ],
      [
        'Buyer implicit rate',
        s.sale!.buyerRate!,
        'Solve for the rate that discounts all rentals and the residual to the buyer’s 100,000 investment. This rate follows the buyer’s cash flows.',
        'rate',
      ],
      [
        'First year finance income',
        s.sale!.buyerInvestment![0].interest,
        'Apply that rate to the opening investment before collecting the first rent. The remainder of the receipt recovers principal.',
      ],
    ],
  },
  noSale: {
    slug: 'failed-sale-and-leaseback-financing',
    title: 'Failed sale and leaseback with a balloon payment',
    question: 'How do the seller’s accounts change if the transfer fails the IFRS 15 sale test?',
    terms:
      'Control has not transferred. The seller receives 48,000 and pays 12,000 in arrears each year for three years, plus 20,000 at expiry. The retained asset is carried at 80,000 with eight years remaining and an 8,000 residual.',
    reference: 'IFRS 16.99 and 103 · IFRS 9',
    tags: 'failed sale financing liability loan balloon no gain asset retained',
    related: ['repurchase', 'fair'],
    highlight: 0,
    steps: (s) => [
      [
        'Financial liability',
        s.financialLiability!,
        'Record the proceeds as borrowing and keep the asset on the books. There is no disposal or new right of use.',
      ],
      [
        'Effective annual rate',
        s.rate,
        'Discount the three instalments and the additional final balloon back to 48,000 to determine the borrowing rate.',
        'rate',
      ],
      [
        'First year finance expense',
        s.financingRows![0].interest,
        'Apply the effective rate to the proceeds. The 12,000 payment covers this interest and reduces principal. Depreciation on the existing asset continues.',
      ],
    ],
  },
  repurchase: {
    slug: 'sale-and-leaseback-repurchase-option',
    title: 'Repurchase option in a sale and leaseback',
    question: 'What happens if the seller retains a substantive call option over the same asset?',
    terms:
      'A business receives 48,000 and retains a substantive right to buy the same equipment back. It pays 12,000 annually for three years plus a final 20,000. The equipment has a carrying amount of 80,000, eight years of remaining life and an 8,000 residual.',
    reference: 'IFRS 15.B64–B68 · IFRS 16.99 and 103',
    tags: 'buy back right repurchase agreement failed sale control financing IFRS 15 call option',
    related: ['noSale', 'finance'],
    focus: '2026-12-31',
    highlight: 0,
    steps: (s) => [
      [
        'Asset retained',
        s.sale!.carrying,
        'In this fact pattern the seller’s call option prevents the buyer from obtaining control. Continue carrying the existing equipment.',
      ],
      [
        'Annual depreciation',
        s.rouRows[0].depreciation,
        'Subtract the 8,000 residual and divide by the remaining useful life of eight years. The three-year financing term does not shorten that life.',
      ],
      [
        'Year one closing debt',
        s.financingRows![0].closingBalance,
        'Accrue effective interest on the 48,000 borrowing and deduct the first 12,000 instalment. There is no gain on sale.',
      ],
    ],
  },
  change: {
    slug: 'sale-and-leaseback-rent-modification',
    title: 'Renegotiating fixed leaseback rent',
    question:
      'How does a reduction in rent affect the seller’s liability when the leaseback scope remains unchanged?',
    terms:
      'The asset sells for fair value of 100,000 against a carrying amount of 80,000. After two annual rents of 10,000 in arrears at 10%, the parties agree to three remaining rents of 9,000. The revised rate is 8%.',
    reference: 'IFRS 16.45–46(b) and 102A',
    tags: 'sale and leaseback modification change consideration fixed payment discount rate',
    related: ['index', 'partial'],
    focus: 'change',
    steps: (s) => [
      [
        'Liability before change',
        s.sale!.change!.prior,
        'Start from the balance after the second payment. The original gain on the sale stays separate.',
      ],
      [
        'Revised liability',
        s.sale!.change!.beforeRent,
        'Discount the three new payments at 8% as of the agreement date. There is no additional asset or surrender of space.',
      ],
      [
        'Reduction in retained asset',
        -s.sale!.change!.adjustment,
        'Debit the liability and credit the right-of-use asset for the reduction. The change does not generate a further sale gain.',
      ],
    ],
  },
  index: {
    slug: 'sale-and-leaseback-index-reset',
    title: 'Contractual rent index reset after a leaseback',
    question: 'Does a scheduled index increase on a leaseback require a new discount rate?',
    terms:
      'A five-year leaseback follows a fair value sale of 100,000. The previous carrying amount was 80,000. The first two rents are 10,000 in arrears. A contractual index reset increases the remaining three to 10,600. The original rate is 10%.',
    reference: 'IFRS 16.42–43 and 102A',
    tags: 'sale and leaseback CPI index inflation remeasurement unchanged rate',
    related: ['change', 'expected'],
    focus: 'change',
    steps: (s) => [
      [
        'Liability before reset',
        s.sale!.change!.prior,
        'Take the seller’s liability immediately after the second scheduled payment.',
      ],
      [
        'Indexed liability',
        s.sale!.change!.beforeRent,
        'Discount the three increased rents at 10%. The change follows the existing index clause and does not reflect a change in floating interest rates.',
      ],
      [
        'Increase in retained asset',
        s.sale!.change!.adjustment,
        'Record the increase against the right-of-use asset when the indexed cash flows change. The original disposal gain remains unchanged.',
      ],
    ],
  },
  partial: {
    slug: 'sale-and-leaseback-partial-termination',
    title: 'Partial termination of a sale and leaseback',
    question:
      'How much gain remains after the seller gives up 40% of the retained right and pays a termination charge?',
    terms:
      'The asset sells for fair value of 100,000 against a carrying amount of 80,000. After two of five annual arrears payments of 10,000 at 10%, the seller surrenders 40% of the right. Three rents of 6,500 remain at 8%. The fee is 300.',
    reference: 'IFRS 16.45–46(a) and 102A',
    tags: 'sale and leaseback decrease scope partial surrender termination gain penalty',
    related: ['full', 'change'],
    focus: 'change',
    steps: (s) => [
      [
        'Lease liability removed',
        s.sale!.change!.removedDebt,
        'Apply 40% to the liability at the start of year three before any remeasurement.',
      ],
      [
        'Right of use removed',
        s.sale!.change!.removedAsset,
        'Remove 40% of the asset carrying amount after two years of depreciation.',
      ],
      [
        'Net termination gain',
        s.sale!.change!.gain,
        'Subtract the removed asset and the 300 charge from the liability removed. The journal separates the fee. Remeasure the continuing rights using the revised rent and rate.',
      ],
    ],
  },
  full: {
    slug: 'sale-and-leaseback-early-termination-loan',
    title: 'Ending a leaseback while the loan continues',
    question:
      'Does ending a leaseback also extinguish the borrowing created by the original above-market sale?',
    terms:
      'The seller receives 110,000 for an asset with fair value of 100,000 and carrying amount of 80,000. Five annual payments of 10,000 at 10% include financing. After year two the seller ends the entire leaseback for a fee of 500. The borrowing continues.',
    reference: 'IFRS 16.46(a) and 101–102A · IFRS 9',
    tags: 'sale and leaseback complete termination independent loan financing penalty',
    related: ['partial', 'above'],
    focus: 'change',
    highlight: 1,
    steps: (s) => [
      [
        'Lease liability removed',
        s.sale!.change!.removedDebt,
        'Remove the entire remaining lease balance. Separately identify the unamortised financing component of the original proceeds.',
      ],
      [
        'Net termination gain',
        s.sale!.change!.gain,
        'Subtract the carrying amount of the retained right and the 500 exit fee from the lease liability removed.',
      ],
      [
        'Outstanding borrowing',
        s.financingRows![1].closingBalance,
        'Keep the financial liability after the second financing instalment. Ending the right of use alone does not release the seller from the loan.',
      ],
    ],
  },
};
