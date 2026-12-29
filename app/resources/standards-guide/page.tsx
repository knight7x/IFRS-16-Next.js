import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'IFRS 16 Leases — Complete Standards Guide | LeaseAccounting.software',
  description:
    'A practical guide to IFRS 16 Leases. Scope, recognition criteria, measurement, lessee and lessor accounting, sale and leaseback, disclosures, and key definitions.',
};

export default function StandardsGuidePage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans">
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[var(--border-color)] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Home
        </Link>
        <span className="mx-2">›</span>
        <span>Resources</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">Standards Guide</span>
      </div>

      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-start relative">
        {/* Sticky Sidebar */}
        <aside className="w-full md:w-72 flex-shrink-0 md:sticky top-0 md:h-[calc(100vh-53px)] overflow-y-auto border-b md:border-b-0 md:border-r border-slate-200 dark:border-[var(--border-color)] bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none p-6 md:p-8 z-10">
          <div className="text-xs font-semibold text-slate-600 dark:text-[#8b949e] uppercase tracking-wider mb-4">
            On this page
          </div>
          <nav className="flex flex-col space-y-3">
            <a
              href="#what-is-ifrs-16"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              What Is IFRS 16?
            </a>
            <a
              href="#scope-and-exclusions"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Scope and Exclusions
            </a>
            <a
              href="#identifying-a-lease"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Identifying a Lease
            </a>
            <a
              href="#lessee-initial-measurement"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Lessee Initial Measurement
            </a>
            <a
              href="#lessee-subsequent-measurement"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Lessee Subsequent Measurement
            </a>
            <a
              href="#lessee-exemptions"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Lessee Exemptions
            </a>
            <a
              href="#lessor-accounting"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Lessor Accounting Summary
            </a>
            <a
              href="#sale-and-leaseback"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Sale and Leaseback
            </a>
            <a
              href="#disclosure-requirements"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Disclosure Requirements
            </a>
            <a
              href="#key-definitions"
              className="text-slate-600 dark:text-[#8b949e] hover:text-[var(--accent)] transition-colors text-sm"
            >
              Key Definitions
            </a>
          </nav>
        </aside>

        {/* Content Area */}
        <article className="flex-1 p-6 md:p-12 lg:p-16 max-w-4xl w-full">
          <div className="mb-12">
            <div className="inline-block border border-highlight/40 text-[var(--accent)] text-xs font-semibold px-3 py-1 rounded-full bg-highlight/10 mb-6 tracking-wide uppercase">
              IFRS 16 — Technical Reference
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-6">
              IFRS 16 Leases — A practical guide
            </h1>
            <p className="text-lg md:text-xl text-slate-600 dark:text-[#8b949e] leading-relaxed">
              Follow a lease from identification to financial reporting. Use the linked standard for the full
              requirements and exceptions.
            </p>
          </div>

          <section id="what-is-ifrs-16" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 1 — What Is IFRS 16?
            </h2>
            <div className="space-y-4 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>
                IFRS 16 Leases was issued by the IASB in January 2016 and became effective for annual
                reporting periods beginning on or after 1 January 2019. It replaced IAS 17 Leases, IFRIC 4,
                SIC-15, and SIC-27.
              </p>
              <div className="border-l-4 border-highlight pl-5 py-2 my-6 bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none rounded-r-lg">
                <p className="text-slate-900 dark:text-white italic">
                  Under IFRS 16, a lessee usually recognizes a right-of-use asset and a corresponding lease
                  liability at commencement. Certain short-term leases and leases of low-value assets qualify
                  for recognition exemptions.
                </p>
              </div>
              <p>
                Lessors continue to classify leases as finance or operating based on the transfer of risks and
                rewards.
              </p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="scope-and-exclusions" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 2 — Scope and Exclusions
            </h2>
            <div className="space-y-4 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>
                IFRS 16 applies to all leases, including subleases, except for the arrangements listed below.
              </p>
              <ul className="list-disc pl-5 space-y-2">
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
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="identifying-a-lease" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 3 — Identifying a Lease (The Control Test)
            </h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>
                A contract contains a lease if it conveys the right to control the use of an identified asset
                for a period of time in exchange for consideration.
              </p>
              <p>Consider these three questions.</p>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">
                  1. Is there an identified asset?
                </h3>
                <p>
                  An asset is identified if it is explicitly specified in the contract, or implicitly
                  specified when made available for use. A supplier’s substitution right makes an asset
                  non-identified only if the supplier has both the practical ability to substitute and would
                  benefit economically from doing so.
                </p>
              </div>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">
                  2. Does the customer have the right to obtain substantially all the economic benefits from
                  use?
                </h3>
                <p>
                  Within the defined scope of the right to use, the customer must be entitled to substantially
                  all the economic output, cash flows, and other benefits arising from using the asset
                  throughout the period of use.
                </p>
              </div>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">
                  3. Does the customer have the right to direct the use of the identified asset?
                </h3>
                <p>
                  The customer directs use if it decides how and for what purpose the asset is used throughout
                  the period — for example, by determining when the asset operates, what output it produces,
                  and where it is deployed. If those decisions are predetermined, consider whether the
                  customer can operate the asset without changes to its instructions or designed the asset in
                  a way that predetermined its use.
                </p>
              </div>

              <p className="font-semibold text-slate-900 dark:text-white">
                If all three conditions are met, the contract contains a lease.
              </p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="lessee-initial-measurement" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 4 — Lessee Recognition and Initial Measurement
            </h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>Unless an exemption applies, a lessee recognizes both items at commencement.</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>A Right-of-Use (ROU) asset</li>
                <li>A Lease Liability</li>
              </ul>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">
                  Lease Liability Initial Measurement
                </h3>
                <p>
                  The lease liability is measured at the present value of lease payments that are unpaid at
                  the commencement date, discounted at the interest rate implicit in the lease. If that rate
                  cannot be readily determined, the lessee’s incremental borrowing rate (IBR) is used instead.
                </p>
                <p className="mt-4">Include the following amounts when applicable.</p>
                <ul className="list-disc pl-5 space-y-2 mt-2">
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
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">
                  ROU Asset Initial Measurement
                </h3>
                <p>The following items form the initial cost of the ROU asset.</p>
                <ul className="list-disc pl-5 space-y-2 mt-2">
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
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="lessee-subsequent-measurement" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 5 — Lessee Subsequent Measurement
            </h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Lease Liability</h3>
                <p>
                  After commencement, the lease liability is increased to reflect interest (using the
                  effective interest method) and decreased to reflect lease payments made. Certain
                  reassessments and modifications require remeasurement. Account for a qualifying scope
                  increase at a commensurate standalone price as a separate lease.
                </p>
              </div>
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Right-of-Use Asset</h3>
                <p>
                  The ROU asset is subsequently measured using the cost model (unless the lessee applies the
                  revaluation model for assets of the same class, or fair value per IAS 40 for investment
                  property ROU assets).
                </p>
                <p className="mt-2">
                  Under the cost model, the ROU asset is depreciated from the commencement date to the earlier
                  of the end of the useful life of the ROU asset or the end of the lease term. However, if the
                  lessee is expected to obtain ownership (transfer at end of lease or exercise of a purchase
                  option is reasonably certain), the asset is depreciated over the useful life of the
                  underlying asset.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="lessee-exemptions" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 6 — Lessee Exemptions
            </h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>
                A lessee can elect to expense payments for either of these two categories under IFRS 16.5–8.
              </p>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Short-Term Leases</h3>
                <p>
                  A lease that at the commencement date has a lease term of 12 months or less. The election is
                  made by class of underlying asset. A lease containing a purchase option is never a
                  short-term lease.
                </p>
              </div>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">
                  Leases of Low-Value Assets
                </h3>
                <p>
                  Assess the individual asset when new. IFRS 16 sets no fixed monetary threshold. Consider
                  whether the asset can be used on its own or with readily available resources and whether it
                  depends heavily on other assets. The election is made lease by lease. An actual or expected
                  sublease precludes the exemption for the head lease.
                </p>
              </div>

              <p className="italic">
                Expense the payments on a straight-line basis over the lease term unless another systematic
                basis better represents the pattern of benefit.
              </p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="lessor-accounting" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 7 — Lessor Accounting Summary
            </h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>Lessors classify each lease at inception and recognize it at commencement.</p>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Finance Lease</h3>
                <p>
                  A lease that transfers substantially all the risks and rewards incidental to ownership.
                  Indicators include transfer of ownership, bargain purchase option, lease term for the major
                  part of economic life, PV of payments substantially equal to fair value, and specialized
                  nature.
                </p>
              </div>

              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Operating Lease</h3>
                <p>
                  A lease that does not transfer substantially all risks and rewards. The lessor retains the
                  underlying asset and applies the relevant depreciation policy. Recognize lease income evenly
                  unless another systematic basis better reflects how benefits from use diminish.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[var(--border-color)] mb-16" />

          <section id="sale-and-leaseback" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 8 — Sale and Leaseback
            </h2>
            <div className="space-y-4 text-slate-700 dark:text-slate-300 leading-relaxed">
              <p>
                First assess whether control transfers under IFRS 15. If the transfer fails the sale test, the
                seller retains the asset and recognizes a financial liability for the proceeds. The buyer
                recognizes a financial asset.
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
                IFRS 16.98–103, including paragraph 102A, addresses subsequent measurement. The seller-lessee
                determines lease payments so that it recognizes no gain or loss on the retained right of use.
                A partial or full termination can still give rise to a gain or loss.
              </p>
            </div>
          </section>
          <section id="disclosure-requirements" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 9 — Disclosure Requirements
            </h2>
            <div className="space-y-4 text-slate-700 dark:text-slate-300 leading-relaxed">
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
              <a
                className="inline-block underline text-[var(--accent)]"
                href="https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/"
              >
                IFRS Foundation · IFRS 16 Leases
              </a>
            </div>
          </section>

          <section id="key-definitions" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[var(--border-color)]">
              Section 10 — Key Definitions
            </h2>
            <div className="space-y-4">
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Commencement Date</strong> — The date on
                which a lessor makes an underlying asset available for use by a lessee.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Inception Date</strong> — The earlier of
                the date of a lease agreement and the date of commitment by the parties to the principal
                terms.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Incremental Borrowing Rate (IBR)</strong> —
                The rate of interest that a lessee would have to pay to borrow over a similar term, with
                similar security, the funds necessary to obtain an asset of a similar value to the
                right-of-use asset in a similar economic environment.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Lease Term</strong> — The non-cancellable
                period for which a lessee has the right to use an underlying asset, including optional
                extension periods reasonably certain to be exercised and periods covered by termination
                options reasonably certain not to be exercised.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Net Investment in Lease (NIL)</strong> —
                The gross investment in the lease discounted at the interest rate implicit in the lease.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Gross Investment in Lease (GIL)</strong> —
                The sum of lease payments receivable under a finance lease plus any unguaranteed residual
                value accruing to the lessor.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Unearned Finance Income (UFI)</strong> —
                The difference between GIL and NIL.
              </div>
              <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border-l-4 border-highlight p-4 rounded-r-lg text-base">
                <strong className="text-slate-900 dark:text-white">Right-of-Use Asset</strong> — An asset that
                represents a lessee’s right to use an underlying asset for the lease term.
              </div>
            </div>

            <div className="mt-16 text-center p-8 bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none rounded-xl border border-slate-200 dark:border-[var(--border-color)]">
              <p className="text-slate-600 dark:text-[#8b949e] mb-4 text-lg">
                Try a worked example and review the calculator assumptions for your contract.
              </p>
              <Link
                href="/"
                className="inline-block bg-action text-black dark:text-white font-bold px-8 py-4 rounded-lg hover:bg-action-hover transition-colors"
              >
                Open the Calculator →
              </Link>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
