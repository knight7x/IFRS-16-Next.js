import Link from 'next/link';

export const metadata = {
  title: 'About the Architect | LeaseAccounting.software',
  description:
    'A CA Finalist at ICAP built LeaseAccounting.software during CFAP exam preparation to check IFRS 16 schedules and journals.',
};

export default function TheArchitectPage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans pb-24">
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[var(--border-color)] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Home
        </Link>
        <span className="mx-2">›</span>
        <span>About</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">The Architect</span>
      </div>

      <article className="max-w-4xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">The Architect</h1>
          <p className="text-xl md:text-2xl text-slate-600 dark:text-[#8b949e] leading-relaxed">
            A CA Finalist built this calculator while studying for the CFAP exams at the Institute of
            Chartered Accountants of Pakistan.
          </p>
        </div>

        <div className="space-y-12">
          <section className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border border-slate-200 dark:border-[var(--border-color)] rounded-xl p-8 md:p-10">
            <div className="space-y-6 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                The calculator grew out of a practical problem during revision. Changing the timing of one
                payment meant rebuilding the liability schedule, depreciation and journal entries by hand.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[var(--border-color)] pb-4">
              Why This Exists
            </h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                A lease question can start with a simple payment stream and then introduce a purchase option,
                a rent change or an early termination. Students need to see which figures change and why.
              </p>
              <p>
                The calculator keeps the schedule and the journal entries together so students, accountants
                and auditors can trace the effect of each assumption.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[var(--border-color)] pb-4">
              What Was Built
            </h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>The original lessee calculator now includes these features.</p>
              <ul className="list-disc pl-6 space-y-3 mt-4 text-slate-600 dark:text-[#8b949e]">
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Lessee accounting
                  </strong>{' '}
                  including modifications and reassessments
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Lessor accounting
                  </strong>{' '}
                  for both financier and manufacturer/dealer lessors
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Sale and leaseback
                  </strong>{' '}
                  with fair value adjustments and failed-sale financing
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Financial statement extracts
                  </strong>{' '}
                  from the underlying schedule
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Excel workpaper export
                  </strong>{' '}
                  with accounting number format
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Searchable reporting currencies
                  </strong>
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-[#c9d1d9] font-medium">
                    Advanced Day-1 parameters
                  </strong>{' '}
                  including IDC, incentives, and dismantling provisions
                </li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[var(--border-color)] pb-4">
              The Philosophy
            </h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                Worked examples let you compare the results against your own workings. The tests cover present
                values, changes in lease terms, accounting entries and reporting dates.
              </p>
              <p>
                The tool is free for students and practitioners. Review the assumptions and contract before
                using the figures in a set of accounts.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white border-b border-slate-200 dark:border-[var(--border-color)] pb-4">
              The Standard It Was Built Against
            </h2>
            <div className="space-y-4 text-slate-700 dark:text-[#c9d1d9] leading-relaxed text-lg">
              <p>
                The original study materials included IFRS 16 Leases, Nasir Abbas FCA’s class notes, Zubair
                Saleem’s AAFR notes and ICAP CA Final past papers.
              </p>
            </div>
          </section>
        </div>
      </article>
    </div>
  );
}
