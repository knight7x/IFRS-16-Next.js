import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'IFRS 16 Leases — Complete Standards Guide | LeaseAccounting.software',
  description: 'A complete reference guide to IFRS 16 Leases. Scope, recognition criteria, measurement, lessee and lessor accounting, sale and leaseback, disclosures, and key definitions.'
};

export default function StandardsGuidePage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans">
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[#21262d] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[#00C2D4] hover:underline">Home</Link>
        <span className="mx-2">›</span>
        <span>Resources</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-slate-900 dark:text-white">Standards Guide</span>
      </div>

      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-start relative">
        {/* Sticky Sidebar */}
        <aside className="w-full md:w-72 flex-shrink-0 md:sticky top-0 md:h-[calc(100vh-53px)] overflow-y-auto border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#21262d] bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none p-6 md:p-8 z-10">
          <div className="text-xs font-semibold text-slate-600 dark:text-[#8b949e] uppercase tracking-wider mb-4">On this page</div>
          <nav className="flex flex-col space-y-3">
            <a href="#what-is-ifrs-16" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">What Is IFRS 16?</a>
            <a href="#scope-and-exclusions" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Scope and Exclusions</a>
            <a href="#identifying-a-lease" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Identifying a Lease</a>
            <a href="#lessee-initial-measurement" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Lessee Initial Measurement</a>
            <a href="#lessee-subsequent-measurement" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Lessee Subsequent Measurement</a>
            <a href="#lessee-exemptions" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Lessee Exemptions</a>
            <a href="#lessor-accounting" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Lessor Accounting Summary</a>
            <a href="#key-definitions" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Key Definitions</a>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-6 md:p-12 lg:p-16 max-w-4xl w-full">
          <div className="mb-12">
            <div className="inline-block border border-[#00C2D4]/40 text-[#00C2D4] text-xs font-semibold px-3 py-1 rounded-full bg-[#00C2D4]/10 mb-6 tracking-wide uppercase">
              IFRS 16 — Technical Reference
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-6">
              IFRS 16 Leases — The Complete Standards Guide
            </h1>
            <p className="text-lg md:text-xl text-slate-600 dark:text-[#8b949e] leading-relaxed">
              A practitioner-level reference covering every aspect of IFRS 16 from scope exclusions to disclosure requirements. Written for CA Final students, finance professionals, and auditors who need technical depth, not summaries.
            </p>
          </div>
          
          <section id="what-is-ifrs-16" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 1 — What Is IFRS 16?</h2>
            <div className="space-y-4 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>
                IFRS 16 Leases was issued by the IASB in January 2016 and became effective for annual reporting periods beginning on or after 1 January 2019. It replaced IAS 17 Leases, IFRIC 4, SIC-15, and SIC-27.
              </p>
              <div className="border-l-4 border-[#00C2D4] pl-5 py-2 my-6 bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none rounded-r-lg">
                <p className="text-slate-900 dark:text-white italic">
                  The fundamental change IFRS 16 introduced was the elimination of the operating lease off-balance-sheet treatment for lessees. Under IAS 17, operating lease payments were simply expensed as incurred, leaving no balance sheet recognition. Under IFRS 16, virtually all leases for lessees create an on-balance-sheet Right-of-Use asset and a corresponding lease liability, regardless of whether the lease would previously have been classified as operating or finance.
                </p>
              </div>
              <p>
                For lessors, IFRS 16 largely preserved the IAS 17 model: lessors still classify leases as either finance or operating based on the transfer of risks and rewards.
              </p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="scope-and-exclusions" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 2 — Scope and Exclusions</h2>
            <div className="space-y-4 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>IFRS 16 applies to all leases, including subleases, with the following exclusions:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Leases to explore for or use minerals, oil, natural gas and similar non-regenerative resources</li>
                <li>Leases of biological assets within the scope of IAS 41</li>
                <li>Service concession arrangements within the scope of IFRIC 12</li>
                <li>Licences of intellectual property granted by a lessor within the scope of IFRS 15</li>
                <li>Rights held by a lessee under licensing agreements within the scope of IAS 38 for motion picture films, video recordings, plays, manuscripts, patents, and copyrights</li>
              </ul>
              <p>A lessee may — but is not required to — apply IFRS 16 to leases of intangible assets other than those excluded above.</p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="identifying-a-lease" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 3 — Identifying a Lease (The Control Test)</h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>
                A contract contains a lease if it conveys the right to control the use of an identified asset for a period of time in exchange for consideration.
              </p>
              <p>Three questions must be answered:</p>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">1. Is there an identified asset?</h3>
                <p>An asset is identified if it is explicitly specified in the contract, or implicitly specified when made available for use. A supplier's substitution right makes an asset non-identified only if the supplier has both the practical ability to substitute and would benefit economically from doing so.</p>
              </div>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">2. Does the customer have the right to obtain substantially all the economic benefits from use?</h3>
                <p>Within the defined scope of the right to use, the customer must be entitled to substantially all the economic output, cash flows, and other benefits arising from using the asset throughout the period of use.</p>
              </div>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">3. Does the customer have the right to direct the use of the identified asset?</h3>
                <p>The customer directs use if it decides how and for what purpose the asset is used throughout the period — for example, by determining when the asset operates, what output it produces, and where it is deployed.</p>
              </div>
              
              <p className="font-semibold text-slate-900 dark:text-white">If all three conditions are met, the contract contains a lease.</p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="lessee-initial-measurement" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 4 — Lessee Recognition and Initial Measurement</h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>At the commencement date, a lessee recognizes:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>A Right-of-Use (ROU) asset</li>
                <li>A Lease Liability</li>
              </ul>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Lease Liability Initial Measurement</h3>
                <p>The lease liability is measured at the present value of lease payments that are unpaid at the commencement date, discounted at the interest rate implicit in the lease. If that rate cannot be readily determined, the lessee's incremental borrowing rate (IBR) is used instead.</p>
                <p className="mt-4">Lease payments included in the measurement comprise:</p>
                <ul className="list-disc pl-5 space-y-2 mt-2">
                  <li>Fixed payments less any lease incentives receivable</li>
                  <li>Variable payments depending on an index or rate, initially measured using the index or rate at commencement</li>
                  <li>Exercise price of a purchase option if reasonably certain to be exercised</li>
                  <li>Payments of penalties for terminating the lease if the lease term reflects termination</li>
                  <li>Residual value guarantees expected to be payable by the lessee</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">ROU Asset Initial Measurement</h3>
                <p>The ROU asset is measured at cost, comprising:</p>
                <ul className="list-disc pl-5 space-y-2 mt-2">
                  <li>The initial measurement of the lease liability</li>
                  <li>Any lease payments made at or before the commencement date, less any lease incentives received</li>
                  <li>Initial direct costs incurred by the lessee</li>
                  <li>An estimate of costs to dismantle and restore the underlying asset (if an obligation exists under IAS 37)</li>
                </ul>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="lessee-subsequent-measurement" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 5 — Lessee Subsequent Measurement</h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Lease Liability</h3>
                <p>After commencement, the lease liability is increased to reflect interest (using the effective interest method) and decreased to reflect lease payments made. The carrying amount is remeasured when there is a reassessment or modification.</p>
              </div>
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Right-of-Use Asset</h3>
                <p>The ROU asset is subsequently measured using the cost model (unless the lessee applies the revaluation model for assets of the same class, or fair value per IAS 40 for investment property ROU assets).</p>
                <p className="mt-2">Under the cost model, the ROU asset is depreciated from the commencement date to the earlier of the end of the useful life of the ROU asset or the end of the lease term. However, if the lessee is expected to obtain ownership (transfer at end of lease or BPO reasonably certain), the asset is depreciated over the useful life of the underlying asset.</p>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="lessee-exemptions" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 6 — Lessee Exemptions</h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>A lessee may elect not to apply IFRS 16 to:</p>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Short-Term Leases</h3>
                <p>A lease that at the commencement date has a lease term of 12 months or less. The election is made by class of underlying asset. A lease containing a purchase option is never a short-term lease.</p>
              </div>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Leases of Low-Value Assets</h3>
                <p>Assets that when new have a low individual value (typically below USD 5,000). The assessment is made on an absolute basis per individual asset, not on the portfolio. Examples: tablets, personal computers, office furniture, telephones.</p>
              </div>
              
              <p className="italic">For both exemptions, the lessee recognizes lease payments as an expense on a straight-line basis over the lease term.</p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="lessor-accounting" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 7 — Lessor Accounting Summary</h2>
            <div className="space-y-6 text-slate-600 dark:text-[#8b949e] leading-[1.8] text-base">
              <p>Lessors classify leases at commencement based on transfer of risks and rewards:</p>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Finance Lease</h3>
                <p>A lease that transfers substantially all the risks and rewards incidental to ownership. Indicators include: transfer of ownership, bargain purchase option, lease term for the major part of economic life, PV of payments substantially equal to fair value, and specialized nature.</p>
              </div>
              
              <div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-2">Operating Lease</h3>
                <p>A lease that does not transfer substantially all risks and rewards. Asset stays on the lessor's balance sheet. Depreciated per IAS 16. Rental income recognized on a straight-line or systematic basis.</p>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-[#21262d] mb-16" />

          <section id="key-definitions" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Section 8 — Key Definitions</h2>
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Commencement Date</strong> — The date on which a lessor makes an underlying asset available for use by a lessee.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Inception Date</strong> — The earlier of the date of a lease agreement and the date of commitment by the parties to the principal terms.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Incremental Borrowing Rate (IBR)</strong> — The rate of interest that a lessee would have to pay to borrow over a similar term, with a similar security, the funds necessary to obtain an asset of a similar value in a similar economic environment.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Lease Term</strong> — The non-cancellable period for which a lessee has the right to use an underlying asset, including optional extension periods reasonably certain to be exercised and periods covered by termination options reasonably certain not to be exercised.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Net Investment in Lease (NIL)</strong> — The gross investment in the lease discounted at the interest rate implicit in the lease.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Gross Investment in Lease (GIL)</strong> — The sum of lease payments receivable under a finance lease plus any unguaranteed residual value accruing to the lessor.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Unearned Finance Income (UFI)</strong> — The difference between GIL and NIL.
              </div>
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border-l-4 border-[#00C2D4] p-4 rounded-r-lg text-base">
                <strong className="text-white">Right-of-Use Asset</strong> — An asset that represents a lessee's right to use an underlying asset for the lease term.
              </div>
            </div>

            <div className="mt-16 text-center p-8 bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none rounded-xl border border-slate-200 dark:border-[#21262d]">
              <p className="text-slate-600 dark:text-[#8b949e] mb-4 text-lg">Ready to apply these standards? The calculator handles all scenarios described in this guide.</p>
              <Link href="/" className="inline-block bg-[#00C2D4] text-[#000000] font-bold px-8 py-4 rounded-lg hover:bg-[#00a8b8] transition-colors">
                Open the Calculator →
              </Link>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}
