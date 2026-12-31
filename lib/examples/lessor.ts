import type { lessorExamples } from '../lessorExamples';
import type { Schedule } from '../types';
import { posting, type Guide } from './definition';

type Key = keyof typeof lessorExamples;
function initial(s: Schedule, label: string) {
  const line = s.lessor!.initial.find(([name]) => name === label);
  if (!line) throw new Error('Missing lessor working for ' + label);
  return line[1];
}

export const lessorGuides: Record<Key, Guide<Key>> = {
  basic: {
    slug: 'finance-lease-net-investment',
    title: 'Net investment in a finance lease',
    question:
      'How does a lessor convert five annual receipts and an unguaranteed residual into a finance lease receivable?',
    terms:
      'Equipment is leased for five years. The lessor receives 25,000 each year in arrears and expects to recover 5,000 from the equipment at expiry. The implicit rate is 8%.',
    reference: 'IFRS 16.67–70 and 75–76',
    tags: 'lessor finance income unearned interest gross net investment amortisation',
    related: ['residual', 'advanceFinance'],
    highlight: 1,
    steps: (s) => [
      [
        'Gross investment',
        initial(s, 'Opening gross investment'),
        'Add five rents of 25,000 to the residual value. This is the undiscounted recovery.',
      ],
      [
        'Net investment',
        s.PV,
        'Discount the five rents and the residual at 8%. At commencement the lessor replaces the equipment with the receivable.',
      ],
      [
        'Unearned finance income',
        initial(s, 'Unearned finance income'),
        'Subtract the net investment from the gross amount. Allocate the difference over the term using a constant return on the remaining investment.',
      ],
    ],
  },
  residual: {
    slug: 'residual-value-guarantee-asset-return',
    title: 'Residual guarantee when the asset is returned',
    question:
      'How much does the lessor recover if a returned vehicle is worth less than the guaranteed residual?',
    terms:
      'Two annual rents of 10,000 are payable in arrears at 10%. The expected residual is 5,000. The lessee guarantees a floor of 3,000. At expiry the vehicle is worth 2,000.',
    reference: 'IFRS 16.67–70 and 75–77',
    tags: 'guaranteed and unguaranteed residual value expiry shortfall settlement loss',
    related: ['basic', 'reduction'],
    focus: '2027-12-31',
    steps: (s) => [
      [
        'Expected residual',
        s.GRV! + s.URV!,
        'The guarantee covers 3,000 and the remaining 2,000 is exposed to changes in the resale value.',
      ],
      [
        'Cash under the guarantee',
        s.GRV! - s.lessor!.returned,
        'Deduct the returned vehicle value from the guaranteed floor. The guarantee covers only this shortfall.',
      ],
      [
        'Loss at settlement',
        posting(s, 'Settlement gain / loss', '2027-12-31'),
        'Compare the residual investment with the vehicle and cash recovered. This example assumes the unexpected fall in value becomes known at settlement.',
      ],
    ],
  },
  dealer: {
    slug: 'manufacturer-dealer-lessor-selling-profit',
    title: 'Manufacturer or dealer lessor selling profit',
    question:
      'How does the fair value cap affect sales revenue, cost of sales and profit on a dealer finance lease?',
    terms:
      'A machine with a carrying amount of 75,000 has a fair value of 90,000. Five year-end rents of 25,000 are followed by an unguaranteed residual of 5,000. The market rate is 6% and selling costs are 500.',
    reference: 'IFRS 16.71–74',
    tags: 'manufacturer dealer lessor calculator gross margin sales revenue initial direct costs',
    related: ['dealerResidual', 'basic'],
    steps: (s) => [
      [
        'Sales revenue',
        s.lessor!.sale!.revenue,
        'Discount the rents at 6% and compare their present value with fair value. The lower figure here is the machine’s fair value.',
      ],
      [
        'Cost of sales',
        s.lessor!.sale!.cost,
        'Subtract the present value of the unguaranteed residual from inventory cost. The dealer keeps that residual interest.',
      ],
      [
        'Selling profit',
        s.dealerProfit!,
        'Deduct cost of sales from revenue. Expense the 500 selling costs separately at commencement. Finance income accrues over the lease.',
      ],
    ],
  },
  advance: {
    slug: 'lessor-implicit-rate-quarterly-advance',
    title: 'Quarterly receipts and the lessor’s implicit rate',
    question:
      'How do eligible direct costs, an incentive and the first advance receipt affect the lessor’s opening balance?',
    terms:
      'An asset worth 100,000 is leased for three years. The financier receives 9,500 at the start of each quarter, pays an incentive of 900 and incurs 600 of initial direct costs. The residual is 4,000.',
    reference: 'IFRS 16.67–70 and Appendix A',
    tags: 'implicit rate quarterly advance financier incentive initial direct costs',
    related: ['advanceFinance', 'purchase'],
    highlight: 0,
    steps: (s) => [
      [
        'Implicit quarterly rate',
        s.rate,
        'Solve for the rate that equates the twelve advance receipts and residual, net of the incentive, to fair value plus incremental costs.',
        'rate',
      ],
      [
        'Opening investment',
        s.PV,
        'Start from 100,000, add the direct costs and the incentive paid, then deduct the first 9,500 received.',
      ],
      [
        'First quarter income',
        s.liabilityRows[0].interest,
        'Apply the unrounded quarterly rate to the amount still outstanding after the initial receipt.',
      ],
    ],
  },
  purchase: {
    slug: 'lessor-purchase-option-incentive',
    title: 'Purchase option and lease incentive',
    question:
      'What enters the lessor’s receivable when the customer is reasonably certain to buy the equipment at expiry?',
    terms:
      'The customer pays five annual rents of 25,000 in arrears and is expected to exercise a 3,500 purchase option. The lessor pays an incentive of 2,000 on day one. The implicit rate is 8%.',
    reference: 'IFRS 16.63 and 67–70',
    tags: 'bargain purchase option exercise price finance lease incentive transfer ownership',
    related: ['residual', 'advance'],
    steps: (s) => [
      [
        'Gross remaining receipts',
        initial(s, 'Opening gross investment'),
        'Add the exercise price to the five rents. There is no additional returned asset in this scenario.',
      ],
      [
        'Implied asset value',
        s.lessor!.carrying,
        'Discount the future receipts at 8% and deduct the incentive paid at commencement. This example assumes the asset carrying amount equals its implied fair value.',
      ],
      [
        'Opening net investment',
        s.PV,
        'The incentive has already been paid. The remaining investment is the present value of the outstanding rents and exercise price.',
      ],
    ],
  },
  credit: {
    slug: 'finance-lease-expected-credit-loss',
    title: 'Expected credit loss on a lease receivable',
    question:
      'How does the lessor record a fall in the loss allowance without changing the contractual finance lease schedule?',
    terms:
      'A five-year lease pays 25,000 annually in arrears at 8% with a residual of 5,000. The assessed allowance falls from 1,250 at commencement to 950 after year one and 780 after year two.',
    reference: 'IFRS 16.77 · IFRS 9.5.5',
    tags: 'ECL impairment provision reversal expected credit losses IFRS 9',
    related: ['reduction', 'basic'],
    focus: '2027-12-31',
    steps: (s) => [
      [
        'Year one allowance',
        s.lessor!.credit[1],
        'Use the credit assessment supplied for the reporting date. The calculator does not estimate default probabilities.',
      ],
      [
        'Year two allowance',
        s.lessor!.credit[2],
        'Compare the new target allowance with the recorded balance, separately from principal collections.',
      ],
      [
        'Year two reversal',
        posting(s, 'Credit impairment expense', '2027-12-31', 'credit'),
        'Debit the allowance and credit impairment expense for the fall. The scheduled gross receivable is unchanged by this entry.',
      ],
    ],
  },
  reduction: {
    slug: 'reduction-unguaranteed-residual-value',
    title: 'Reduction in unguaranteed residual value',
    question:
      'How much does the lessor write down when the expected value of returned equipment falls during a finance lease?',
    terms:
      'Five year-end rents of 25,000 are discounted at 8%. After the second payment, the expected unguaranteed residual falls from 5,000 to 2,000. The rent stays unchanged.',
    reference: 'IFRS 16.75–77',
    tags: 'residual value estimate decline unguaranteed URV loss',
    related: ['residual', 'credit'],
    focus: 'change',
    steps: (s) => [
      [
        'Investment before review',
        s.lessor!.change!.before,
        'The remaining investment includes three rents and the original residual estimate.',
      ],
      [
        'Revised investment',
        s.lessor!.change!.after,
        'Replace the residual with 2,000 and apply the original yield to the remaining cash flows.',
      ],
      [
        'Immediate loss',
        posting(s, 'Residual estimate loss', '2028-01-01'),
        'Discount the 3,000 decline over the three remaining years. Reduce the investment now and allocate future finance income on the revised balance.',
      ],
    ],
  },
  revised: {
    slug: 'finance-lease-modification-revised-receipts',
    title: 'Revising finance lease receipts',
    question:
      'How does a lessor calculate a modification loss when the finance lease receivable stays on the books?',
    terms:
      'Two years into a five-year lease at 8%, the original annual rent of 25,000 changes to four remaining receipts of 18,000. The residual remains 5,000. Assume the change is neither a separate lease nor a derecognition event.',
    reference: 'IFRS 16.79–80(b) · IFRS 9.5.4.3',
    tags: 'modification loss revised receipts finance lessor non derecognition IFRS 9',
    related: ['replace', 'additional'],
    focus: 'change',
    steps: (s) => [
      [
        'Existing receivable',
        s.lessor!.change!.before,
        'Start with the investment after the second rent receipt. Assume the revised terms would still have produced finance lease classification at inception.',
      ],
      [
        'Revised receivable',
        s.lessor!.change!.after,
        'Discount the four new rents and the final residual at the original effective rate of 8%.',
      ],
      [
        'Modification loss',
        posting(s, 'Modification gain / loss', '2028-01-01'),
        'The revised present value is below the existing receivable. Debit the difference to profit or loss and credit the net investment.',
      ],
    ],
  },
  additional: {
    slug: 'lessor-additional-asset-separate-finance-lease',
    title: 'Adding a vehicle under a separate finance lease',
    question: 'How does a lessor recognise an extra vehicle without repricing the original finance lease?',
    terms:
      'The original five-year lease pays 25,000 annually at 8% with a 5,000 residual. At the start of year two a separate vehicle is added at its stand-alone price. It earns three year-end receipts of 18,000 with a 2,000 residual at 6%.',
    reference: 'IFRS 16.67–70 and 79',
    tags: 'increase scope separate lease new asset vehicle lessor modification',
    related: ['revised', 'replace'],
    focus: 'separate',
    highlight: 1,
    steps: (s) => [
      [
        'Original investment at change',
        s.lessor!.change!.before,
        'The extra vehicle adds a distinct right of use at a commensurate price. Leave the existing investment on its original yield.',
      ],
      [
        'New vehicle investment',
        s.separateLeases![0].PV,
        'Discount the three new rents and the vehicle residual at 6%. Recognise a second receivable when the vehicle becomes available.',
      ],
      [
        'First year income on new lease',
        s.separateLeases![0].liabilityRows[0].interest,
        'Apply the new yield only to the additional vehicle. The original lease continues to earn 8%.',
      ],
    ],
  },
  replace: {
    slug: 'finance-lease-changes-to-operating-lease',
    title: 'Finance lease changing to an operating lease',
    question:
      'What amount does the lessor bring back as an underlying asset when a finance lease is replaced?',
    terms:
      'A five-year finance lease pays 25,000 annually at 8% with a residual of 5,000. At the start of year three the revised arrangement provides two rents of 9,500. Assume the changed terms would have produced an operating lease at inception.',
    reference: 'IFRS 16.80(a) and 81–84',
    tags: 'finance to operating modification reclassification reinstatement replacement transfer',
    related: ['revised', 'review'],
    focus: 'change',
    highlight: 1,
    steps: (s) => [
      [
        'Net investment before change',
        s.lessor!.change!.before,
        'Take the receivable immediately after the second original payment. There is no additional asset or separate lease.',
      ],
      [
        'Reinstated equipment',
        s.separateLeases![0].assetCost!,
        'Transfer the carrying amount of the net investment to equipment at the effective date. Begin a new operating lease from that date.',
      ],
      [
        'Annual rental income',
        s.separateLeases![0].rentalRows![0].income,
        'Recognise the two level rents over two years. Depreciate the equipment separately using its remaining six-year life and 5,000 residual.',
      ],
    ],
  },
  stepped: {
    slug: 'operating-lease-rent-free-period',
    title: 'Rent-free year in an operating lease',
    question: 'How much income should a lessor recognise in a year when the tenant pays no rent?',
    terms:
      'An equipment lease runs for three years. Receipts are zero, 10,000 and 15,000. The lessor incurs incremental costs of 1,200. The asset provides benefits evenly over the term.',
    reference: 'IFRS 16.81–84',
    tags: 'operating lessor rent holiday straight line accrued income incentive stepped',
    related: ['weighted', 'review'],
    focus: '2026-12-31',
    highlight: 1,
    steps: (s) => [
      [
        'Fixed consideration',
        initial(s, 'Original fixed receipts'),
        'Include the rent-free year in the period over which the two later receipts are earned.',
      ],
      [
        'Annual lease income',
        s.rentalRows![0].income,
        'Divide total fixed consideration by three. With no first-year cash, the same amount builds up as accrued rental income.',
      ],
      [
        'Annual direct cost expense',
        s.rouRows[0].idcExpense,
        'Spread the 1,200 cost over the same three years as rental income. The underlying equipment is depreciated separately.',
      ],
    ],
  },
  split: {
    slug: 'operating-lease-service-component-variable-rent',
    title: 'Rent, services and variable receipts',
    question:
      'How does an equipment lessor separate an annual service charge from fixed and usage-based rent?',
    terms:
      'The annual advance payment is 10,000 for three years. Stand-alone prices are 8,000 for use of the equipment and 2,000 for services. The first year also earns 400 of variable rent.',
    reference: 'IFRS 16.17 and 81 · IFRS 15.73–90',
    tags: 'non lease component allocation service revenue variable payments separate',
    related: ['stepped', 'weighted'],
    focus: '2026-12-31',
    highlight: 0,
    steps: (s) => [
      [
        'Fixed rental income',
        s.rentalRows![0].income,
        'Allocate the payment using the relative stand-alone prices. The lease component receives 80%.',
      ],
      [
        'Service revenue',
        posting(s, 'Service revenue', '2026-12-31', 'credit'),
        'Allocate the remaining 20% to services. Here the first year of services has been provided by year-end.',
      ],
      [
        'Variable rent earned',
        posting(s, 'Usage or sales income', '2026-12-31', 'credit'),
        'Record the usage amount separately when earned. It does not change the allocation of the annual fixed payment.',
      ],
    ],
  },
  review: {
    slug: 'operating-lease-modification-incentives',
    title: 'Operating lease modification with incentives',
    question:
      'What happens to accrued rent and the original incentive when a tenant negotiates a new lease term?',
    terms:
      'An initial three-year lease has rents of zero, 10,000 and 10,000 and an incentive of 500. After year one, the parties agree four annual rents of 9,500, a new 1,000 incentive and 250 of additional direct costs.',
    reference: 'IFRS 16.81–83 and 87',
    tags: 'accrued rent replacement modification extension incentives operating',
    related: ['officeExtension', 'stepped'],
    focus: '2027-12-31',
    steps: (s) => [
      [
        'Original annual income',
        s.rentalRows![0].income,
        'Deduct the 500 incentive from 20,000 of fixed receipts and spread the balance over the original three years.',
      ],
      [
        'Accrual carried forward',
        s.lessor!.change!.before,
        'Add the cash incentive paid to income recognised during the rent-free year. Bring this accrual into the new lease calculation.',
      ],
      [
        'Revised annual income',
        s.rentalRows![1].income,
        'Deduct the opening accrual and the new incentive from 38,000 of future receipts. Spread the remainder over four years. Account for direct costs separately.',
      ],
    ],
  },
  impairment: {
    slug: 'operating-lease-asset-impairment-reversal',
    title: 'Impairment of leased equipment and reversal',
    question:
      'How does a lessor record impairment and a later recovery while continuing to earn operating rent?',
    terms:
      'Equipment costing 64,000 has an eight-year useful life and a residual of 4,000. Initial direct costs of 1,200 relate to a five-year operating lease. Recoverable amounts are 43,000 after year one and 52,000 after year three.',
    reference: 'IFRS 16.83–85 · IAS 36.59–60 and 114–117',
    tags: 'recoverable amount impairment review loss reversal depreciation lessor',
    related: ['property', 'stepped'],
    focus: '2026-12-31',
    steps: (s) => [
      [
        'Annual depreciation before review',
        s.rouRows[0].depreciation,
        'Spread the 60,000 depreciable amount over eight years. Expense one fifth of the direct costs separately.',
      ],
      [
        'Carrying amount after impairment',
        s.rouRows[0].closing,
        'Compare the combined carrying amount after those charges with the recoverable amount of 43,000.',
      ],
      [
        'Year one impairment',
        posting(s, 'Asset impairment / reversal', '2026-12-31'),
        'Write the excess down to recoverable amount. In year three, cap any reversal at the amount that would have remained without impairment.',
      ],
    ],
  },
  property: {
    slug: 'investment-property-operating-lease-fair-value',
    title: 'Investment property at fair value',
    question:
      'How does a landlord distinguish rental income from a fair value gain on an investment property?',
    terms:
      'A building carried at 500,000 earns 40,000 annually under a three-year operating lease. Initial direct costs are 1,200. The year-end valuation is 520,000 under the fair value model.',
    reference: 'IFRS 16.81–83 · IAS 40.33–35 and 50',
    tags: 'landlord IAS 40 revaluation rental gain fair value property',
    related: ['impairment', 'officeExtension'],
    focus: '2026-12-31',
    steps: (s) => [
      [
        'Rental income',
        s.rentalRows![0].income,
        'Recognise the level rent over the period of use, independently of changes in the building’s value.',
      ],
      [
        'Direct cost expense',
        s.rouRows[0].idcExpense,
        'Release one third of the initial costs. The remaining 800 is included in the carrying amount used in this example.',
      ],
      [
        'Fair value gain',
        posting(s, 'Investment property fair value gain / loss', '2026-12-31', 'credit'),
        'Compare 520,000 with the adjusted carrying amount of 500,800. The example applies the fair value model without a separate depreciation charge.',
      ],
    ],
  },
  weighted: {
    slug: 'operating-lease-uneven-benefit-pattern',
    title: 'Operating lease income with uneven benefits',
    question: 'When can a lessor recognise more rental income in year one than the amount collected?',
    terms:
      'Tooling earns 10,000 a year for three years. Evidence of expected capacity use supports a 50%, 30%, 20% pattern of benefit consumption. Initial direct costs are 1,200.',
    reference: 'IFRS 16.81–83',
    tags: 'systematic basis non straight line benefit pattern capacity weights accrued rent',
    related: ['stepped', 'split'],
    focus: '2026-12-31',
    highlight: 0,
    steps: (s) => [
      [
        'First year rental income',
        s.rentalRows![0].income,
        'Apply 50% to the total rent of 30,000. Use this basis only where it better represents how the benefits of use diminish over time.',
      ],
      [
        'Accrued rental income',
        s.rentalRows![0].closing,
        'Subtract the annual cash receipt from earned income. The resulting accrual will unwind as later receipts exceed income.',
      ],
      [
        'First year cost expense',
        s.rouRows[0].idcExpense,
        'Recognise the same 50% share of the incremental lease costs in the first year.',
      ],
    ],
  },
  advanceFinance: {
    slug: 'finance-lease-advance-receipts-residual',
    title: 'Advance receipts with an unguaranteed residual',
    question: 'How much finance income accrues after the first rent is collected at commencement?',
    terms:
      'Equipment worth 10,000 is leased for five years. The financier collects 2,100 at the beginning of each year and expects to recover 1,000 at expiry. There are no direct costs.',
    reference: 'IFRS 16.67–70 and 75–76',
    tags: 'advance net investment financier implicit rate EY illustration 18',
    related: ['advance', 'basic'],
    focus: '2026-12-31',
    steps: (s) => [
      [
        'Implicit annual rate',
        s.rate,
        'Solve for the yield on all five receipts and the residual, treating the first payment as immediate.',
        'rate',
      ],
      [
        'Opening net investment',
        s.PV,
        'Deduct the first 2,100 from the equipment value before accruing any income.',
      ],
      [
        'First year finance income',
        s.liabilityRows[0].interest,
        'Apply the full rate to 7,900. The next cash receipt occurs at the beginning of year two.',
      ],
    ],
  },
  dealerResidual: {
    slug: 'dealer-finance-lease-residual-guarantee',
    title: 'Dealer finance lease with a residual guarantee',
    question: 'How does a partially guaranteed residual affect the dealer’s revenue and cost of sales?',
    terms:
      'Equipment costing 100,000 has a fair value of 111,000. The dealer receives 15,000 annually in arrears for ten years. Of a 50,000 expected residual, 30,000 is guaranteed. Assume the market rate equals the implicit rate of approximately 10.0783%.',
    reference: 'IFRS 16.70–75',
    tags: 'manufacturer dealer gross profit unguaranteed residual guarantee EY illustration 20',
    related: ['dealer', 'residual'],
    steps: (s) => [
      [
        'Sales revenue',
        s.lessor!.sale!.revenue,
        'Discount the ten receipts and the qualifying guarantee at the market rate. This amount is below fair value.',
      ],
      [
        'Cost of sales',
        s.lessor!.sale!.cost,
        'Deduct the present value of the unguaranteed 20,000 from the 100,000 inventory carrying amount.',
      ],
      [
        'Selling profit',
        s.dealerProfit!,
        'Subtract cost of sales from revenue. The subsequent finance income is earned over ten years.',
      ],
    ],
  },
  officeExtension: {
    slug: 'office-rent-escalation-operating-lease-extension',
    title: 'Office rent escalation and lease extension',
    question: 'How does an office landlord spread an existing rent accrual over a revised ten-year term?',
    terms:
      'Rent starts at 100,000 in arrears and increases by 2% each year for ten years. After year five, the parties replace the five remaining payments with ten annual rents of 110,000.',
    reference: 'IFRS 16.81 and 87',
    tags: 'KPMG 16 operating lessor modification stepped rent accrual extension',
    related: ['review', 'stepped'],
    focus: '2031-12-31',
    steps: (s) => [
      [
        'Original annual income',
        s.rentalRows![0].income,
        'Add the original ten annual rents, each rounded to cents, and divide by ten.',
      ],
      [
        'Year five accrual',
        s.rentalRows![4].closing,
        'Compare five years of income with the first five receipts. Using whole-unit income each year would change this accrual slightly.',
      ],
      [
        'Revised annual income',
        s.rentalRows![5].income,
        'Deduct the accrued balance from 1,100,000 of new receipts. Spread the difference over the ten years from the modification date.',
      ],
    ],
  },
};
