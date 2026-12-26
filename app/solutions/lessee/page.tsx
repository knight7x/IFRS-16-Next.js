import Guide from '@/components/Guide';

export const metadata = {
  title: 'Lessee accounting under IFRS 16 | LeaseAccounting',
  description:
    'Calculate the liability for unpaid lease payments, then build the right-of-use asset and a dated journal for each period.',
};

export default function Page() {
  return (
    <Guide
      group="Solutions"
      title={'Lessee accounting under IFRS 16'}
      intro={
        'Calculate the liability for unpaid lease payments, then build the right-of-use asset and a dated journal for each period.'
      }
      mode="lessee"
      reference={
        'IFRS 16, paragraphs 3–16, 18–46 and 47–60. The worked cases adapt Illustrative Examples 13–19 with calendar dates and the selected currency.'
      }
      sections={[
        [
          'Scope, control and term',
          'At inception, assess scope and the right to direct use of an identified asset and obtain substantially all the economic benefits. Review substitution rights and decisions predetermined by design. The optional checks record your conclusions.\nStart with the enforceable, non-cancellable period. Include extension periods when exercise is reasonably certain and periods after a break when avoiding termination is reasonably certain. Check economic incentives and significant events within the lessee’s control when reassessing.',
        ],
        [
          'What belongs in the opening liability?',
          'Use the present value of payments still outstanding when the asset becomes available. Use the implicit rate when readily determinable. Otherwise use the incremental borrowing rate. An advance paid at commencement enters the asset cost directly. Include fixed and in-substance fixed rent, current index or rate payments, expected residual guarantee payments, reasonably certain purchase prices and exit penalties reflected in the term.',
        ],
        [
          'Calculate the implicit rate',
          'Where the required lessor information is known, choose Calculate implicit rate. The rate equates the present value of net rentals and terminal proceeds to the underlying asset’s fair value plus the lessor’s qualifying direct costs. Enter guaranteed and unguaranteed residuals separately and exclude services. Only the amount the lessee expects to pay under a guarantee enters the lessee’s liability. Where the rate cannot be readily determined, use the incremental borrowing rate.',
        ],
        [
          'Worked example',
          'A three-year lease starts on 1 January 2026. The lessee pays 10,000 at the beginning of each year. At 10%, the two outstanding payments have a present value of 17,355.37. The first 10,000 brings the initial asset to 27,355.37 before other adjustments.\nUnder Load example, choose Advance · 3 years to inspect the journal and the interest charge of 1,735.54 for 2026.',
        ],
        [
          'Adjust the right-of-use asset',
          'Include qualifying direct costs and the present value of the restoration obligation. Deduct incentives received. Enter the expected guarantee payment and include a purchase price only when exercise is reasonably certain.',
        ],
        [
          'Choose the depreciation period',
          'Use the shorter of the lease term and the useful life of the right of use, unless ownership transfers or purchase is reasonably certain. In that case enter the useful life of the underlying asset.',
        ],
        [
          'Changes and exemptions',
          'Enter dated changes in order at payment period starts, before any advance due on the same date. An index change and a revised guarantee normally keep the existing rate. A floating rate reset, revised lease term or revised purchase decision calls for a revised rate. Use the revised rate for a negotiated modification.\nFor a scope reduction, enter the physical percentage surrendered separately from the revised remaining term. The calculation removes the old discounted tail for lost time and compares it with the asset portion surrendered. Use the separate lease option only for an additional right priced commensurately with its stand-alone price. Recognition starts when that asset becomes available.\nShort-term leases require a term of 12 months or less and no purchase option. Apply that election by asset class and reassess as a new lease if the term changes or the lease is modified. For low-value items, assess each asset when new, whether it can be used independently and whether it will be sublet.',
        ],
        [
          'Rent patterns and services',
          'Choose Custom schedule for different instalments. Enter 0 x 3, 10000 x 9 for three rent-free months and nine monthly payments. Use relative stand-alone prices to separate associated services, or record the paragraph 15 class election where eligible. The schedule expenses separate services over each payment period. Sales and usage rent is recorded when triggered. The input assumes period-end recognition with either cash settlement or an outstanding payable.',
        ],
        [
          'Asset movements',
          'The cost model uses straight-line depreciation and user-assessed impairment amounts. An impairment reversal cannot exceed the carrying value without impairment. Where a policy applies, enter IAS 16 revaluations for the class or IAS 40 fair values for qualifying investment property. The latter requires values adjusted to avoid counting a separate lease liability twice. Assess a cash-generating unit and any tax effects separately.',
        ],
        [
          'Check a modification',
          'Load IE 18. At the start of year six the contract shortens from five remaining years to three. The space increases, so the physical surrender is zero. The reduction in the old liability is 153,935.18. The removed asset is 147,201.74. Their difference gives a gain of 6,733.44. Remeasuring the retained payments at 7% reduces the liability and asset by 4,869.59. The extra space increases both by 131,215.80. Open Journal entries to see the three steps. Published examples may round intermediate figures to whole units.',
        ],
        [
          'Boundaries of this calculation',
          'Use regular payment dates in a single currency. The engine accepts up to 1,200 periods and 60 changes on distinct payment boundaries. It assumes scheduled payments settle as entered. For irregular dates, arrears in default, changes within a payment period, negative rates or a net receivable, prepare a separate dated valuation.\nReview foreign currency translation, tax, transition, financing of refundable deposits, asset restoration estimate changes, finance subleases and group disclosures separately. The calculator accepts operating sublease income already earned and collected. Select the dedicated sale and leaseback calculator for transfers of assets.',
        ],
        [
          'Review the output',
          'Read the schedule and dated entries as a guest. Sign in to export a workbook or prepare a reporting-date extract.',
        ],
      ]}
    />
  );
}
