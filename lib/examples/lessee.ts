import type { examples } from '../lesseeExamples';
import { posting, type Guide } from './definition';

type Key = keyof typeof examples;
export const lesseeGuides: Record<Key, Guide<Key>> = {
  basic: {
    slug: 'lease-payments-in-advance',
    title: 'Lease payments in advance',
    question:
      'Why is the opening lease liability lower than the right-of-use asset when the first rent is paid on day one?',
    terms:
      'An office lease starts on 1 January 2026. Pay 10,000 at the beginning of each of three years. The annual discount rate is 10%. There are no other initial costs.',
    reference: 'IFRS 16.22–27 and 36–37',
    tags: 'present value PV annuity due ROU initial recognition interest amortisation',
    related: ['implied', 'step'],
    highlight: 0,
    steps: (s) => [
      [
        'Initial lease liability',
        s.PV,
        'Only two rents remain unpaid. Discount one for a year and the other for two years, using 10,000 ÷ 1.10 + 10,000 ÷ 1.10².',
      ],
      [
        'Right-of-use asset',
        s.ROUAsset,
        'Add the 10,000 already paid to the liability. The first payment creates part of the asset cost.',
      ],
      [
        'First year interest',
        s.liabilityRows[0].interest,
        'Multiply the opening liability by 10%. The next rent falls on 1 January 2027, after the first interest charge.',
      ],
    ],
  },
  implied: {
    slug: 'implicit-interest-rate-residual-guarantee',
    title: 'Implicit interest rate and residual guarantee',
    question:
      'Which residual amounts determine the implicit rate, and how much of the guarantee enters the lessee’s liability?',
    terms:
      'Three payments of 10,000 fall at year-end. Fair value is 28,000 and the lessor incurs 500 of initial direct costs. The guaranteed residual is 3,000 and the unguaranteed amount is 2,000.',
    reference: 'IFRS 16.26–27 and Appendix A',
    tags: 'IRR discount rate guaranteed residual value GRV in arrears',
    related: ['basic', 'company'],
    highlight: 0,
    steps: (s) => [
      [
        'Implicit annual rate',
        s.rate,
        'Find the rate that discounts all three rents and the full 5,000 residual to 28,500. The terms here provide enough information to determine the rate.',
        'rate',
      ],
      [
        'Lease liability',
        s.PV,
        'The lessee expects to pay only 800 under the guarantee. Discount this amount at the end of year three along with the contractual rents.',
      ],
      [
        'First year interest',
        s.liabilityRows[0].interest,
        'Apply the unrounded implicit rate to the liability before deducting the first 10,000 payment.',
      ],
    ],
  },
  extension: {
    slug: 'lease-extension-option-reassessment',
    title: 'Reassessing a lease extension option',
    question:
      'How does the liability change when a five-year extension becomes reasonably certain after six years?',
    terms:
      'Ten annual rents of 50,000 are payable in advance at 5%. Initial direct costs are 20,000 and an incentive is 5,000. At the start of year seven, include five further rents of 55,000 and use 6%.',
    reference: 'IFRS 16.18–21 and 39–41',
    tags: 'renewal reassessment lease term reasonably certain discount rate',
    related: ['longer', 'index'],
    focus: 'change',
    steps: (s) => [
      [
        'Liability before reassessment',
        s.modData!.oldLiability,
        'Four original rents remain. The first is due immediately, so discount only the other three at the old rate.',
      ],
      [
        'Liability before paying rent',
        s.modData!.beforeRent!,
        'Value the four original and five extension payments together at 6%. The first extension payment is four years away.',
      ],
      [
        'Increase in liability',
        s.modData!.remeasurement!,
        'Subtract the unrounded old balance and add the increase to the asset. Record the 50,000 advance separately, after remeasurement.',
      ],
    ],
  },
  index: {
    slug: 'cpi-rent-review-remeasurement',
    title: 'CPI rent review and lease remeasurement',
    question:
      'When a consumer price index reset changes the next rent, which discount rate applies to the remaining payments?',
    terms:
      'A ten-year property lease costs 50,000 each year in advance. The rent resets at the start of year three when the index increases from 125 to 135. The original discount rate is 5%.',
    reference: 'IFRS 16.27–28 and 42–43',
    tags: 'inflation indexation CPI increase revised rent unchanged discount rate',
    related: ['sales', 'extension'],
    focus: 'change',
    steps: (s) => [
      [
        'Revised annual rent',
        s.modData!.advance!,
        'Apply the index ratio of 135 ÷ 125 to the original rent. Remeasure when the increase affects the contractual payments.',
      ],
      [
        'Revised liability before rent',
        s.modData!.beforeRent!,
        'Value the remaining eight payments in advance at the original 5%. This change comes from CPI, with no change in a floating interest rate.',
      ],
      [
        'Asset and liability increase',
        s.modData!.remeasurement!,
        'Compare the revised liability with the carrying amount immediately before reset. Then pay the new advance rent against the liability.',
      ],
    ],
  },
  sales: {
    slug: 'variable-lease-payments-sales',
    title: 'Variable lease payments based on sales',
    question: 'How does a tenant record turnover rent when the lease also includes a fixed annual payment?',
    terms:
      'A shop pays 50,000 in advance for ten years plus 1% of annual sales. First-year sales are 800,000. Use 5% to discount fixed rent.',
    reference: 'IFRS 16.27–28 and 38(b)',
    tags: 'percentage sales contingent rent expense revenue variable',
    related: ['index', 'basic'],
    focus: '2026-12-31',
    steps: (s) => [
      [
        'Opening liability',
        s.PV,
        'Discount the nine outstanding fixed rents. Sales are a performance measure, so no forecast turnover rent enters this amount.',
      ],
      [
        'Initial asset',
        s.ROUAsset,
        'Include the first 50,000 paid at commencement in the cost of the right of use.',
      ],
      [
        'Turnover rent expense',
        posting(s, 'Variable lease expense', '2026-12-31'),
        'Multiply actual sales by 1%. Recognise the expense when sales trigger the rent. This example assumes immediate settlement.',
      ],
    ],
  },
  added: {
    slug: 'lease-modification-separate-asset',
    title: 'Adding space as a separate lease',
    question: 'When does additional office space create a new lease, and when does the tenant recognise it?',
    terms:
      'An existing ten-year lease costs 100,000 a year in arrears at 6%. A separate floor is agreed at its stand-alone price in January 2031. It becomes available on 1 July 2031 for nine half-yearly rents of 20,000 in arrears at a nominal 7%.',
    reference: 'IFRS 16.22 and 44',
    tags: 'IE 15 scope increase separate lease modification additional asset',
    related: ['longer', 'shorter'],
    focus: 'separate',
    steps: (s) => [
      [
        'Original initial liability',
        s.PV,
        'The additional floor is a distinct right priced at a commensurate amount. Keep the original lease on its existing schedule.',
      ],
      [
        'New half-year rate',
        s.separateLeases![0].rate,
        'Divide the nominal annual rate by two to match the half-yearly payment frequency.',
        'rate',
      ],
      [
        'Separate lease liability',
        s.separateLeases![0].PV,
        'Discount the nine payments as of the date the floor becomes available. This illustration adds timing and amounts to the principle in Example 15.',
      ],
    ],
  },
  longer: {
    slug: 'lease-term-extension-modification',
    title: 'Lease modification extending the term',
    question: 'How do you measure a negotiated four-year extension when annual rent stays the same?',
    terms:
      'A ten-year lease has annual payments of 100,000 in arrears at 6%. After six years, the parties negotiate four additional years for the same property. The revised discount rate is 7%.',
    reference: 'IFRS 16.44–46',
    tags: 'increase in scope longer term extension revised discount rate',
    related: ['extension', 'added'],
    focus: 'change',
    steps: (s) => [
      [
        'Existing liability',
        s.modData!.oldLiability,
        'Value the four remaining rents at the original rate just before the agreement changes.',
      ],
      [
        'Revised liability',
        s.modData!.newLiability,
        'The same asset is used for longer. Discount eight annual rents at 7% as of the modification date.',
      ],
      [
        'Increase in the asset',
        s.modData!.remeasurement!,
        'Add the liability increase to the existing right of use. Depreciate the revised asset over the new remaining term.',
      ],
    ],
  },
  space: {
    slug: 'lease-modification-decrease-in-scope',
    title: 'Lease modification with a decrease in scope',
    question:
      'How do you calculate the gain on a partial termination when the tenant returns half the office?',
    terms:
      'The original ten-year lease costs 50,000 each year in arrears at 6%. After five years the tenant gives up 50% of the floor area. The five remaining payments fall to 30,000 a year. The revised rate is 5%.',
    reference: 'IFRS 16.45–46(a)',
    tags: 'scope decrease reduction modification calculator partial surrender termination gain downsizing',
    related: ['quarterSpace', 'shorter'],
    focus: 'change',
    steps: (s) => [
      [
        'Liability removed',
        s.modData!.removedLiability!,
        'Apply the 50% reduction to the liability just before modification. The rent falls by 40%, but area is the measure of rights surrendered here.',
      ],
      [
        'Asset removed',
        s.modData!.removedAsset!,
        'Remove half the carrying amount of the right-of-use asset after five years of depreciation.',
      ],
      [
        'Partial termination gain',
        s.modData!.gainLoss,
        'Subtract the asset removed from the liability removed. Next, remeasure the remaining liability using five rents of 30,000 at 5% and adjust the retained asset.',
      ],
    ],
  },
  shorter: {
    slug: 'lease-modification-shorter-term-more-space',
    title: 'A shorter lease with more floor space',
    question: 'How can one modification create a termination gain and an increase in the right-of-use asset?',
    terms:
      'A tenant pays 100,000 at each year-end for ten years at 6%. At the start of year six the remaining term falls from five years to three, but extra space increases annual rent to 150,000. Use 7% for the revised payments.',
    reference: 'IFRS 16.44–46',
    tags: 'mixed modification example 18 partial termination decrease increase scope shorter term',
    related: ['space', 'longer'],
    focus: 'change',
    steps: (s) => [
      [
        'Cancelled payment liability',
        s.modData!.removedLiability!,
        'Discount only the two cancelled rents, originally due four and five years from the change date, at 6%.',
      ],
      [
        'Right of use surrendered',
        s.modData!.removedAsset!,
        'Two of the five remaining years are lost. Remove two fifths of the asset carrying amount.',
      ],
      [
        'Termination gain',
        s.modData!.gainLoss,
        'The liability removed exceeds the asset removed. Record this difference first. Then reprice the retained term at 7% and recognise the increase for extra space.',
      ],
    ],
  },
  quarterSpace: {
    slug: 'partial-termination-office-lease',
    title: 'Partial termination of an office lease',
    question:
      'What changes when a tenant returns 25% of the office and the discount rate increases at the same time?',
    terms:
      'Rent is 100,000 in arrears for ten years at 7%. At the start of year seven, one quarter of the space is returned. Four rents of 75,000 remain, discounted at 8%.',
    reference: 'IFRS 16.45–46(a)',
    tags: 'scope reduction surrender floor area KPMG example 3 rounding',
    related: ['space', 'discount'],
    focus: 'change',
    steps: (s) => [
      [
        'Liability reduction',
        s.modData!.removedLiability!,
        'Remove a quarter of the present value of the four original payments using the old rate.',
      ],
      [
        'Asset reduction',
        s.modData!.removedAsset!,
        'Remove the same fraction of the asset carrying amount after six years of depreciation.',
      ],
      [
        'Termination gain',
        s.modData!.gainLoss,
        'Use the unrounded amounts. Subtracting the displayed reductions loses one cent. Remeasure the retained portion separately at 8%.',
      ],
    ],
  },
  discount: {
    slug: 'rent-reduction-without-scope-change',
    title: 'Rent reduction without a change in scope',
    question:
      'Does a negotiated rent concession produce a termination gain if the tenant keeps the same space and term?',
    terms:
      'At the end of year five, a tenant and landlord agree to reduce five remaining year-end payments from 100,000 to 95,000. The rate at commencement was 6%. The revised rate is 7%.',
    reference: 'IFRS 16.45–46(b)',
    tags: 'price change consideration only discount rent concession modification',
    related: ['space', 'index'],
    focus: 'change',
    steps: (s) => [
      [
        'Old liability',
        s.modData!.oldLiability,
        'Discount the original five rents at 6% to reconstruct the liability before the concession.',
      ],
      [
        'New liability',
        s.modData!.newLiability,
        'Use 7% for the revised five rents. The tenant retains the whole office for the full remaining term.',
      ],
      [
        'Reduction in the asset',
        -s.modData!.remeasurement!,
        'Reduce both the liability and the asset by the difference. No right has been surrendered, so there is no termination gain here.',
      ],
    ],
  },
  step: {
    slug: 'rent-free-period-stepped-rent',
    title: 'Rent-free months and stepped payments',
    question: 'Why does interest accrue in the first three months even though no rent is due?',
    terms:
      'A three-year lease has three rent-free months. Monthly payments in advance are then 10,000 for nine months, 11,000 for the second year and 12,000 for the third. Use a nominal annual rate of 10%.',
    reference: 'IFRS 16.22–27 and 36–37',
    tags: 'rent holiday stepped escalation uneven schedule monthly',
    related: ['basic', 'index'],
    focus: '2026-01-31',
    highlight: 0,
    steps: (s) => [
      [
        'Initial lease liability',
        s.PV,
        'Include all three zero payments when discounting the 36 monthly amounts. The first cash payment is three months away.',
      ],
      [
        'Monthly rate',
        s.rate,
        'Divide the nominal 10% annual rate by twelve. Retain the full rate in the calculation.',
        'rate',
      ],
      [
        'January interest',
        s.liabilityRows[0].interest,
        'With no rent paid, interest increases the liability in January. Depreciation starts when the premises are available.',
      ],
    ],
  },
  company: {
    slug: 'dismantling-restoration-provision-journal-entries',
    title: 'Dismantling and restoration provision',
    question:
      'Where do restoration costs, maintenance services and advance rent appear in the commencement journal?',
    terms:
      'Equipment is leased for three years at 12,000 a year in advance. Relative stand-alone prices allocate 10,000 to rent and 2,000 to service. The lease rate is 10%. The restoration obligation has a present value of 2,500.',
    reference: 'IFRS 16.12–14 and 24–25 · IAS 37.45–47 and 60',
    tags: 'decommissioning dismantling provision journal entries service component restoration costs impairment',
    related: ['basic', 'implied'],
    steps: (s) => [
      [
        'Initial lease liability',
        s.PV,
        'Discount just the two unpaid rentals of 10,000. The service portion of the first payment goes to prepaid services.',
      ],
      [
        'Restoration provision',
        posting(s, 'Restoration provision', '2026-01-01', 'credit'),
        'Recognise the initial restoration estimate as a separate provision. The example unwinds its discount at 5%, separately from lease interest.',
      ],
      [
        'Right-of-use asset',
        s.ROUAsset,
        'Add the first rent of 10,000 and the provision of 2,500 to the lease liability. The full calculator also shows subsequent impairment and final restoration settlement.',
      ],
    ],
  },
};
