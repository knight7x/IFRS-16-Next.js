import Link from 'next/link';

export const metadata = {
  title: 'About the Architect | LeaseAccounting.software',
  description: 'LeaseAccounting.software was built by a CA Finalist at ICAP. Built during exam preparation to solve a real problem: no free, accurate, comprehensive IFRS 16 tool existed.'
};

export default function TheArchitectPage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans pb-24">
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[#21262d] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[#00C2D4] hover:underline">Home</Link>
        <span className="mx-2">›</span>
        <span>About</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">The Architect</span>
      </div>

      <main className="max-w-4xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">
            The Architect
          </h1>
          <p className="text-xl md:text-2xl text-slate-600 dark:text-[#8b949e] leading-relaxed">
            This tool was not built by a software company. It was built by an accountant who needed it.
          </p>
        </div>

        <div className="space-y-12">
          <section className="bg-white dark:bg-[#161b22] shadow-sm dark:shadow-none border border-slate-200 dark:border-[#21262d] rounded-xl p-8 md:p-10">
            <div className="space-y-6 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                LeaseAccounting.software was designed and built by a CA Finalist sitting the CFAP level at the Institute of Chartered Accountants of Pakistan (ICAP). The tool was developed during active exam preparation — which means every calculation, every journal entry format, every disclosure note layout, and every modification type was built against the same technical references used in professional accounting examinations: Nasir Abbas FCA's IFRS 16 class notes and Zubair Saleem's AAFR notes.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[#21262d] pb-4">Why This Exists</h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                During CFAP preparation, there was no free tool that could handle IFRS 16 completely. Existing calculators handled basic lessee amortization but failed on modifications, sale and leaseback, lessor accounting, and disclosure generation. Spreadsheet models existed but were rigid, error-prone, and not built to handle the full standard.
              </p>
              <p>
                The decision was made to build one — a single, self-contained tool that could solve any IFRS 16 problem a CA Final student, practising accountant, or auditor would encounter.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[#21262d] pb-4">What Was Built</h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                Over several months of development alongside exam preparation, the tool was expanded from a basic lessee calculator to a comprehensive platform covering:
              </p>
              <ul className="list-disc pl-6 space-y-3 mt-4 text-slate-600 dark:text-[#8b949e]">
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">Full lessee accounting</strong> including all six modification types</li>
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">Complete lessor accounting</strong> for both financier and manufacturer/dealer lessors</li>
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">Sale and leaseback</strong> for all three IFRS 16.100 scenarios</li>
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">Financial statement disclosure generation</strong> from the underlying schedule</li>
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">Excel workpaper export</strong> with accounting number format</li>
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">190+ currency support</strong></li>
                <li><strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">Advanced Day-1 parameters</strong> including IDC, incentives, and dismantling provisions</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[#21262d] pb-4">The Philosophy</h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                Every feature was built to solve a real problem encountered either in exam preparation or in practice. Nothing was added for marketing reasons. The math was stress-tested against published model answers and verified by independent calculation before each feature was released.
              </p>
              <p>
                The tool is free because the accounting profession should have access to accurate, compliant IFRS 16 tools without subscription fees.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[#21262d] pb-4">The Standard It Was Built Against</h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                Primary references: IFRS 16 Leases (IASB, 2016), Nasir Abbas FCA class notes, Zubair Saleem AAFR notes, ICAP CA Final past papers.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
