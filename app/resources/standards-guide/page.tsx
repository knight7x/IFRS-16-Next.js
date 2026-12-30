import { ReadingPage } from '@/components/ReadingPage';

export const metadata = {
  title: 'IFRS 16 Leases — Complete Standards Guide | LeaseAccounting.software',
  description:
    'A practical guide to IFRS 16 Leases. Scope, recognition criteria, measurement, lessee and lessor accounting, sale and leaseback, disclosures, and key definitions.',
};

export default function StandardsGuidePage() {
  return (
    <ReadingPage
      group="Resources"
      title="IFRS 16 Leases — A practical guide"
      intro="Follow a lease from identification to financial reporting. Use the linked standard for the full requirements and exceptions."
      action={['Open calculator', '/']}
      chapters={[
        {
          id: 'what-is-ifrs-16',
          heading: 'What Is IFRS 16?',
          body: (
            <>
              <div>
                <p>
                  IFRS 16 Leases was issued by the IASB in January 2016 and became effective for annual
                  reporting periods beginning on or after 1 January 2019. It replaced IAS 17 Leases, IFRIC 4,
                  SIC-15, and SIC-27.
                </p>
                <div data-callout>
                  <p>
                    Under IFRS 16, a lessee usually recognizes a right-of-use asset and a corresponding lease
                    liability at commencement. Certain short-term leases and leases of low-value assets
                    qualify for recognition exemptions.
                  </p>
                </div>
                <p>
                  Lessors continue to classify leases as finance or operating based on the transfer of risks
                  and rewards.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'scope-and-exclusions',
          heading: 'Scope and Exclusions',
          body: (
            <>
              <div>
                <p>
                  IFRS 16 applies to all leases, including subleases, except for the arrangements listed
                  below.
                </p>
                <ul>
                  <li>
                    Leases to explore for or use minerals, oil, natural gas and similar non-regenerative
                    resources
                  </li>
                  <li>Leases of biological assets within the scope of IAS 41 held by a lessee</li>
                  <li>Service concession arrangements within the scope of IFRIC 12</li>
                  <li>Licences of intellectual property granted by a lessor within the scope of IFRS 15</li>
                  <li>
                    Rights held by a lessee under licensing agreements within the scope of IAS 38 for motion
                    picture films, video recordings, plays, manuscripts, patents, and copyrights
                  </li>
                </ul>
                <p>
                  A lessee may — but is not required to — apply IFRS 16 to leases of intangible assets other
                  than those excluded above.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'identifying-a-lease',
          heading: 'Identifying a Lease (The Control Test)',
          label: 'Identifying a Lease',
          body: (
            <>
              <div>
                <p>
                  A contract contains a lease if it conveys the right to control the use of an identified
                  asset for a period of time in exchange for consideration.
                </p>
                <p>Consider these three questions.</p>

                <div>
                  <h3>1. Is there an identified asset?</h3>
                  <p>
                    An asset is identified if it is explicitly specified in the contract, or implicitly
                    specified when made available for use. A supplier’s substitution right makes an asset
                    non-identified only if the supplier has both the practical ability to substitute and would
                    benefit economically from doing so.
                  </p>
                </div>

                <div>
                  <h3>
                    2. Does the customer have the right to obtain substantially all the economic benefits from
                    use?
                  </h3>
                  <p>
                    Within the defined scope of the right to use, the customer must be entitled to
                    substantially all the economic output, cash flows, and other benefits arising from using
                    the asset throughout the period of use.
                  </p>
                </div>

                <div>
                  <h3>3. Does the customer have the right to direct the use of the identified asset?</h3>
                  <p>
                    The customer directs use if it decides how and for what purpose the asset is used
                    throughout the period — for example, by determining when the asset operates, what output
                    it produces, and where it is deployed. If those decisions are predetermined, consider
                    whether the customer can operate the asset without changes to its instructions or designed
                    the asset in a way that predetermined its use.
                  </p>
                </div>

                <p>If all three conditions are met, the contract contains a lease.</p>
              </div>
            </>
          ),
        },
        {
          id: 'lessee-initial-measurement',
          heading: 'Lessee Recognition and Initial Measurement',
          label: 'Lessee Initial Measurement',
          body: (
            <>
              <div>
                <p>Unless an exemption applies, a lessee recognizes both items at commencement.</p>
                <ul>
                  <li>A Right-of-Use (ROU) asset</li>
                  <li>A Lease Liability</li>
                </ul>

                <div>
                  <h3>Lease Liability Initial Measurement</h3>
                  <p>
                    The lease liability is measured at the present value of lease payments that are unpaid at
                    the commencement date, discounted at the interest rate implicit in the lease. If that rate
                    cannot be readily determined, the lessee’s incremental borrowing rate (IBR) is used
                    instead.
                  </p>
                  <p>Include the following amounts when applicable.</p>
                  <ul>
                    <li>Fixed and in-substance fixed payments less lease incentives receivable</li>
                    <li>
                      Variable payments depending on an index or rate, initially measured using the index or
                      rate at commencement
                    </li>
                    <li>Exercise price of a purchase option if reasonably certain to be exercised</li>
                    <li>
                      Payments of penalties for terminating the lease if the lease term reflects termination
                    </li>
                    <li>Residual value guarantees expected to be payable by the lessee</li>
                  </ul>
                </div>

                <div>
                  <h3>ROU Asset Initial Measurement</h3>
                  <p>The following items form the initial cost of the ROU asset.</p>
                  <ul>
                    <li>The initial measurement of the lease liability</li>
                    <li>
                      Any lease payments made at or before the commencement date, less any lease incentives
                      received
                    </li>
                    <li>Initial direct costs incurred by the lessee</li>
                    <li>
                      An estimate of costs to dismantle and restore the underlying asset (if an obligation
                      exists under IAS 37)
                    </li>
                  </ul>
                </div>
              </div>
            </>
          ),
        },
        {
          id: 'lessee-subsequent-measurement',
          heading: 'Lessee Subsequent Measurement',
          body: (
            <>
              <div>
                <div>
                  <h3>Lease Liability</h3>
                  <p>
                    After commencement, the lease liability is increased to reflect interest (using the
                    effective interest method) and decreased to reflect lease payments made. Certain
                    reassessments and modifications require remeasurement. Account for a qualifying scope
                    increase at a commensurate standalone price as a separate lease.
                  </p>
                </div>
                <div>
                  <h3>Right-of-Use Asset</h3>
                  <p>
                    The ROU asset is subsequently measured using the cost model (unless the lessee applies the
                    revaluation model for assets of the same class, or fair value per IAS 40 for investment
                    property ROU assets).
                  </p>
                  <p>
                    Under the cost model, the ROU asset is depreciated from the commencement date to the
                    earlier of the end of the useful life of the ROU asset or the end of the lease term.
                    However, if the lessee is expected to obtain ownership (transfer at end of lease or
                    exercise of a purchase option is reasonably certain), the asset is depreciated over the
                    useful life of the underlying asset.
                  </p>
                </div>
              </div>
            </>
          ),
        },
        {
          id: 'lessee-exemptions',
          heading: 'Lessee Exemptions',
          body: (
            <>
              <div>
                <p>
                  A lessee can elect to expense payments for either of these two categories under IFRS 16.5–8.
                </p>

                <div>
                  <h3>Short-Term Leases</h3>
                  <p>
                    A lease that at the commencement date has a lease term of 12 months or less. The election
                    is made by class of underlying asset. A lease containing a purchase option is never a
                    short-term lease.
                  </p>
                </div>

                <div>
                  <h3>Leases of Low-Value Assets</h3>
                  <p>
                    Assess the individual asset when new. IFRS 16 sets no fixed monetary threshold. Consider
                    whether the asset can be used on its own or with readily available resources and whether
                    it depends heavily on other assets. The election is made lease by lease. An actual or
                    expected sublease precludes the exemption for the head lease.
                  </p>
                </div>

                <p>
                  Expense the payments on a straight-line basis over the lease term unless another systematic
                  basis better represents the pattern of benefit.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'lessor-accounting',
          heading: 'Lessor Accounting Summary',
          body: (
            <>
              <div>
                <p>Lessors classify each lease at inception and recognize it at commencement.</p>

                <div>
                  <h3>Finance Lease</h3>
                  <p>
                    A lease that transfers substantially all the risks and rewards incidental to ownership.
                    Indicators include transfer of ownership, bargain purchase option, lease term for the
                    major part of economic life, PV of payments substantially equal to fair value, and
                    specialized nature.
                  </p>
                </div>

                <div>
                  <h3>Operating Lease</h3>
                  <p>
                    A lease that does not transfer substantially all risks and rewards. The lessor retains the
                    underlying asset and applies the relevant depreciation policy. Recognize lease income
                    evenly unless another systematic basis better reflects how benefits from use diminish.
                  </p>
                </div>
              </div>
            </>
          ),
        },
        {
          id: 'sale-and-leaseback',
          heading: 'Sale and Leaseback',
          body: (
            <>
              <div>
                <p>
                  First assess whether control transfers under IFRS 15. If the transfer fails the sale test,
                  the seller retains the asset and recognizes a financial liability for the proceeds. The
                  buyer recognizes a financial asset.
                </p>
                <p>
                  For a sale, measure the seller’s right-of-use asset using the share of the previous carrying
                  amount that relates to the rights retained. Recognize a gain or loss only on rights
                  transferred.
                </p>
                <p>
                  Use the more readily determinable difference between proceeds and fair value or between the
                  present values of contractual and market rents. Treat below-market terms as prepaid rent and
                  above-market terms as additional financing.
                </p>
                <p>
                  IFRS 16.98–103, including paragraph 102A, addresses subsequent measurement. The
                  seller-lessee determines lease payments so that it recognizes no gain or loss on the
                  retained right of use. A partial or full termination can still give rise to a gain or loss.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'disclosure-requirements',
          heading: 'Disclosure Requirements',
          body: (
            <>
              <div>
                <p>
                  For lessees, IFRS 16.51–60 covers items such as depreciation and carrying amounts by asset
                  class, interest expense, cash outflows and additions. Consider exempt and variable payments,
                  sale and leaseback gains or losses, and a separate maturity analysis of lease liabilities.
                </p>
                <p>
                  For lessors, IFRS 16.89–97 covers finance and operating lease income, changes in net
                  investment and exposure to residual asset risk. Show undiscounted lease payments receivable
                  for each of the first five years and an aggregate for later years. Reconcile finance lease
                  receipts to net investment.
                </p>
                <p>
                  Combine the schedules for all relevant contracts and explain material risks, options and
                  judgements. The calculator provides selected figures for individual leases.
                </p>
                <a href="https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/">
                  IFRS Foundation · IFRS 16 Leases
                </a>
              </div>
            </>
          ),
        },
        {
          id: 'key-definitions',
          heading: 'Key Definitions',
          body: (
            <>
              <div>
                <div data-callout>
                  <strong>Commencement Date</strong> — The date on which a lessor makes an underlying asset
                  available for use by a lessee.
                </div>
                <div data-callout>
                  <strong>Inception Date</strong> — The earlier of the date of a lease agreement and the date
                  of commitment by the parties to the principal terms.
                </div>
                <div data-callout>
                  <strong>Incremental Borrowing Rate (IBR)</strong> — The rate of interest that a lessee would
                  have to pay to borrow over a similar term, with similar security, the funds necessary to
                  obtain an asset of a similar value to the right-of-use asset in a similar economic
                  environment.
                </div>
                <div data-callout>
                  <strong>Lease Term</strong> — The non-cancellable period for which a lessee has the right to
                  use an underlying asset, including optional extension periods reasonably certain to be
                  exercised and periods covered by termination options reasonably certain not to be exercised.
                </div>
                <div data-callout>
                  <strong>Net Investment in Lease (NIL)</strong> — The gross investment in the lease
                  discounted at the interest rate implicit in the lease.
                </div>
                <div data-callout>
                  <strong>Gross Investment in Lease (GIL)</strong> — The sum of lease payments receivable
                  under a finance lease plus any unguaranteed residual value accruing to the lessor.
                </div>
                <div data-callout>
                  <strong>Unearned Finance Income (UFI)</strong> — The difference between GIL and NIL.
                </div>
                <div data-callout>
                  <strong>Right-of-Use Asset</strong> — An asset that represents a lessee’s right to use an
                  underlying asset for the lease term.
                </div>
              </div>
            </>
          ),
        },
      ]}
    />
  );
}
