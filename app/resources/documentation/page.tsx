import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'IFRS 16 Calculator Documentation | How to Use | LeaseAccounting.software',
  description: 'Complete user guide for the IFRS 16 Lease Accountant Hub. Learn how to input lease parameters, interpret results, handle modifications, and export workpapers.'
};

export default function DocumentationPage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans">
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[#21262d] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[#00C2D4] hover:underline">Home</Link>
        <span className="mx-2">›</span>
        <span>Resources</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-slate-900 dark:text-white">Documentation</span>
      </div>

      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-start relative">
        {/* Sticky Sidebar */}
        <aside className="w-full md:w-72 flex-shrink-0 md:sticky top-0 md:h-[calc(100vh-53px)] overflow-y-auto border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#21262d] bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none p-6 md:p-8 z-10">
          <div className="text-xs font-semibold text-slate-600 dark:text-[#8b949e] uppercase tracking-wider mb-4">On this page</div>
          <nav className="flex flex-col space-y-3">
            <a href="#getting-started" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Getting Started</a>
            <a href="#lessee-parameters" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Lessee Calculator Parameters</a>
            <a href="#understanding-output" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Understanding the Output</a>
            <a href="#modification-types" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Modification Types</a>
            <a href="#excel-export" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">Excel Export Guide</a>
            <a href="#faq" className="text-slate-600 dark:text-[#8b949e] hover:text-[#00C2D4] transition-colors text-sm">FAQ</a>
          </nav>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-6 md:p-12 lg:p-16 max-w-4xl w-full">
          <div className="mb-12">
            <div className="inline-block border border-[#00C2D4]/40 text-[#00C2D4] text-xs font-semibold px-3 py-1 rounded-full bg-[#00C2D4]/10 mb-6 tracking-wide uppercase">
              Documentation
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-6">
              IFRS 16 Calculator Documentation
            </h1>
            <p className="text-lg md:text-xl text-slate-600 dark:text-[#8b949e] leading-relaxed">
              Complete user guide for the IFRS 16 Lease Accountant Hub. Learn how to input lease parameters, interpret results, handle modifications, and export workpapers.
            </p>
          </div>
          
          <section id="getting-started" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Getting Started in 3 Steps</h2>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed mb-4 text-base">
              The IFRS 16 Lease Accountant Hub requires no account, no installation, and no configuration. Navigate to the Lessee, Lessor, or Sale & Leaseback tab depending on your transaction type. Fill in the input fields described below. Click Calculate. Results appear immediately.
            </p>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">
              The tool handles all standard IFRS 16 scenarios for both lessees and lessors, including lease modifications, sale and leaseback transactions, reassessments, and the full range of Day-1 cost components. All calculations run in your browser. Nothing is stored or transmitted.
            </p>
          </section>

          <section id="lessee-parameters" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Lessee Calculator — Input Field Reference</h2>
            
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Entity Name</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">The name of the reporting entity. Used in disclosure note headings and Excel export headers. Does not affect calculations.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Reporting Date</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">The financial year-end date for which disclosure extracts are generated. The tool uses this to split the lease liability into current and non-current portions and to produce SOFP and SOCI extracts for the correct period.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Lease Term (Years)</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">The non-cancellable lease term. Per IFRS 16, include extension periods the lessee is reasonably certain to exercise and exclude termination option periods the lessee is reasonably certain to exercise. Enter as a decimal if needed (e.g., 2.5 for a two-and-a-half year lease).</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Lease Payment Per Period</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">The fixed lease payment amount per payment period. Do not divide by the number of periods per year — if you pay Rs. 50,000 monthly, enter 50,000. The tool handles frequency conversion internally.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Payment Frequency</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">Monthly, Quarterly, or Annually. Determines the number of periods per year (12, 4, or 1) and the periodic interest rate used in the amortization loop.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Payment Timing</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">In Advance (annuity due) or In Arrears (ordinary annuity). In Advance means the first payment falls on the commencement date. In Arrears means the first payment falls at the end of the first period. The interest calculation formula differs between the two — the engine applies the correct formula automatically.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Incremental Borrowing Rate (IBR)</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">The annual rate the lessee would pay to borrow, over a similar term and with similar security, the funds needed to obtain an asset of similar value. Enter as a percentage — for 10% enter 10, not 0.10.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2"><code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-[15px]">Lease Commencement Date</code></h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">The date on which the lessor makes the underlying asset available for use. This is the date the first journal entry is booked and the first row of the amortization schedule is dated.</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Advanced Day-1 Parameters (Optional):</h3>
                <ul className="list-disc pl-5 space-y-3 text-slate-600 dark:text-[#8b949e] text-base">
                  <li><strong className="text-white font-medium">Guaranteed Residual Value (GRV):</strong> Amount the lessee guarantees to the lessor at the end of the lease term. Included in lease payments and in the PV calculation. Final period payment = regular PMT + GRV.</li>
                  <li><strong className="text-white font-medium">Purchase Option Exercise Price:</strong> The price at which the lessee can purchase the asset at end of term. Include only if reasonably certain to be exercised per IFRS 16.</li>
                  <li><strong className="text-white font-medium">Initial Direct Costs (IDC):</strong> Incremental costs to obtain the lease (commissions, legal fees). Added to ROU asset cost. Generates a separate Day-1 journal entry.</li>
                  <li><strong className="text-white font-medium">Lease Incentives Received:</strong> Cash received from the lessor as an incentive. Reduces ROU asset cost. Generates a Dr Cash / Cr ROU Asset journal entry.</li>
                  <li><strong className="text-white font-medium">PV of Dismantling Costs:</strong> Present value of the estimated cost to restore the underlying asset at end of lease, if the lessee has an obligation under IAS 37. Added to ROU asset cost with a corresponding provision entry.</li>
                  <li><strong className="text-white font-medium">Useful Life of Asset:</strong> Required when a Purchase Option exists or ownership transfers. Overrides the lease term as the depreciation period per IFRS 16.</li>
                </ul>
              </div>
            </div>
          </section>

          <section id="understanding-output" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Understanding the Output</h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2 text-slate-900 dark:text-white">Lease Liability Amortization Table</h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">
                  Columns: Date, Period, Opening Balance, Interest Expense, Lease Payment, Closing Balance. The Interest Expense column represents the effective interest for the period (Opening Balance × periodic rate for arrears; post-payment balance × periodic rate for advance). The Closing Balance should reach zero on the final row.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2 text-slate-900 dark:text-white">ROU Asset Schedule</h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">
                  Columns: Date, Period, Opening ROU Asset, Depreciation, Closing ROU Asset. Depreciation is straight-line: initial ROU cost divided by the number of periods. For purchase option scenarios, cost is divided by useful life periods instead.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2 text-slate-900 dark:text-white">KPI Summary Cards</h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">
                  Four summary figures appear above the tables: Initial Lease Liability (the PV at commencement), Initial ROU Asset Cost (may differ from liability if Day-1 adjustments exist), Total Lease Payments (undiscounted sum of all payments), and Total Interest Expense (total finance cost over the lease term).
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2 text-slate-900 dark:text-white">Journal Entries Tab</h3>
                <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">
                  Dated entries for every transaction from Day 1 through the final period. Pre-modification entries appear first, followed by modification entries if applicable, followed by post-modification entries.
                </p>
              </div>
            </div>
          </section>

          <section id="modification-types" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Modification Types — Quick Reference</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 dark:text-[#8b949e] border-collapse border border-slate-200 dark:border-[#21262d]">
                <thead className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none text-white">
                  <tr>
                    <th className="px-4 py-3 border border-slate-200 dark:border-[#21262d] font-semibold">Type</th>
                    <th className="px-4 py-3 border border-slate-200 dark:border-[#21262d] font-semibold">Discount Rate Used</th>
                    <th className="px-4 py-3 border border-slate-200 dark:border-[#21262d] font-semibold">P&amp;L Entry</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-slate-50 dark:bg-[#0d1117] hover:bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none transition-colors">
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">CPI / Index Change</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Original IBR</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">No</td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#0d1117] hover:bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none transition-colors">
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Floating Rate (KIBOR)</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Revised IBR</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">No</td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#0d1117] hover:bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none transition-colors">
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Term / Purchase Option</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Revised IBR</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">No</td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#0d1117] hover:bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none transition-colors">
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Scope Decrease</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Original IBR for Step 1, Revised for Step 2</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Yes — Step 1</td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#0d1117] hover:bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none transition-colors">
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Scope Increase (commensurate)</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Revised IBR for new lease</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">No</td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-[#0d1117] hover:bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none transition-colors">
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Mixed Modification</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Both in cascade</td>
                    <td className="px-4 py-3 border border-slate-200 dark:border-[#21262d]">Yes — Step 1 only</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-slate-600 dark:text-[#8b949e] text-sm">
              For all modification types except scope decrease (partial termination), the adjustment goes entirely to the ROU asset. P&amp;L is only touched in Step 1 of a scope decrease.
            </p>
          </section>

          <section id="excel-export" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Excel Export</h2>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed mb-4 text-base">
              Click the <strong className="text-white">Export to Excel</strong> button below any completed schedule. The download begins immediately. Open in Microsoft Excel, LibreOffice Calc, or Google Sheets.
            </p>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed mb-4 text-base">
              Worksheets included: Liability Schedule, ROU Asset Schedule, Journal Entries, Modification Summary (if applicable), Disclosures Extract (if generated).
            </p>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed text-base">
              All monetary cells are formatted as Excel numbers with the <code className="font-mono text-[#00C2D4] bg-[#00C2D4]/10 px-1.5 py-0.5 rounded text-sm">#,##0.00</code> accounting format. Columns are auto-fitted. The file can be annotated and attached directly to audit working paper files.
            </p>
          </section>

          <section id="faq" className="mb-16 scroll-mt-12">
            <h2 className="text-2xl font-bold mb-6 pb-2 border-b border-slate-200 dark:border-[#21262d]">Frequently Asked Questions</h2>
            
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none p-5 rounded-lg border border-slate-200 dark:border-[#21262d]">
                <h3 className="text-slate-900 dark:text-white font-semibold mb-2">Q: What if I cannot determine the implicit rate?</h3>
                <p className="text-slate-600 dark:text-[#8b949e] text-base">A: Use the lessee's incremental borrowing rate (IBR) instead. This is the rate the lessee would pay to borrow a similar amount over a similar term with similar security. Per IFRS 16, the implicit rate takes precedence where it can be readily determined.</p>
              </div>
              
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none p-5 rounded-lg border border-slate-200 dark:border-[#21262d]">
                <h3 className="text-slate-900 dark:text-white font-semibold mb-2">Q: How do I handle a lease with a rent-free period at commencement?</h3>
                <p className="text-slate-600 dark:text-[#8b949e] text-base">A: A rent-free period is simply a period with a payment of zero. Include the rent-free months in the lease term. The PV calculation distributes the finance cost evenly using the effective interest method, reducing the front-loaded balance even during zero-payment periods.</p>
              </div>
              
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none p-5 rounded-lg border border-slate-200 dark:border-[#21262d]">
                <h3 className="text-slate-900 dark:text-white font-semibold mb-2">Q: My lease has payments that increase by a fixed percentage each year. How do I input this?</h3>
                <p className="text-slate-600 dark:text-[#8b949e] text-base">A: Fixed-percentage escalation is a variable payment linked to an index. Use the initial payment for the PV calculation. When the escalation triggers, use the CPI Reassessment modification type — the liability is remeasured at the new payment amount using the original IBR.</p>
              </div>
              
              <div className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none p-5 rounded-lg border border-slate-200 dark:border-[#21262d]">
                <h3 className="text-slate-900 dark:text-white font-semibold mb-2">Q: The final period closing balance is showing a tiny decimal like 0.0000000018. Is this wrong?</h3>
                <p className="text-slate-600 dark:text-[#8b949e] text-base">A: No. This is floating-point arithmetic drift. The tool applies a final-period hardcoding rule that forces the closing balance to exactly 0.00 and adjusts the final interest and principal split accordingly. If you see this, refresh the calculation to apply the correction.</p>
              </div>
            </div>

            <div className="mt-12 text-center p-8 bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none rounded-xl border border-slate-200 dark:border-[#21262d]">
              <p className="text-slate-600 dark:text-[#8b949e] mb-4 text-base">Can't find what you need? Submit a question via the Feedback page.</p>
              <Link href="/feedback" className="inline-block bg-[#00C2D4] text-[#000000] font-bold px-6 py-3 rounded-lg hover:bg-[#00a8b8] transition-colors">
                Contact Support
              </Link>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}

