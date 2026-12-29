import Link from 'next/link';

export const metadata = {
  title: 'IFRS 16 Leases Standard Overview | LeaseAccounting.software',
  description: 'An overview of lease recognition, measurement, presentation, and disclosure.',
};

export default function IFRS16StandardOverviewPage() {
  const topics = [
    {
      title: 'Scope & Exclusions',
      desc: 'Understand which contracts fall under IFRS 16 and which are specifically excluded.',
      href: '/resources/standards-guide#scope-and-exclusions',
    },
    {
      title: 'Identifying a Lease',
      desc: 'Assess the asset, economic benefits and right to direct use.',
      href: '/resources/standards-guide#identifying-a-lease',
    },
    {
      title: 'Lessee Accounting',
      desc: 'Initial and subsequent measurement of the ROU asset and lease liability.',
      href: '/resources/standards-guide#lessee-initial-measurement',
    },
    {
      title: 'Lessor Accounting',
      desc: 'Operating vs. Finance lease classification and accounting consequences.',
      href: '/resources/standards-guide#lessor-accounting',
    },
    {
      title: 'Sale & Leaseback (IFRS 16.100)',
      desc: 'Qualifying conditions and resulting gain/loss and ROU asset proportioning.',
      href: '/resources/standards-guide#sale-and-leaseback',
    },
    {
      title: 'Disclosure Requirements',
      desc: 'Selected lessee and lessor disclosures, including maturity analyses.',
      href: '/resources/standards-guide#disclosure-requirements',
    },
    {
      title: 'Exemptions',
      desc: 'Short-term leases and leases of low-value assets recognition exemptions.',
      href: '/resources/standards-guide#lessee-exemptions',
    },
    {
      title: 'Key Definitions',
      desc: 'Commencement date, Incremental Borrowing Rate (IBR), Lease term, and more.',
      href: '/resources/standards-guide#key-definitions',
    },
  ];

  return (
    <div className="text-slate-900 dark:text-white font-sans">
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[var(--border-color)] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Home
        </Link>
        <span className="mx-2">›</span>
        <span>Standards</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">IFRS 16 Leases</span>
      </div>

      <article className="max-w-6xl mx-auto px-6 md:px-12 py-16 md:py-24">
        <div className="mb-16 text-center max-w-3xl mx-auto">
          <div className="inline-block border border-highlight/40 text-[var(--accent)] text-xs font-semibold px-3 py-1 rounded-full bg-highlight/10 mb-6 tracking-wide uppercase">
            Standard Overview
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">
            IFRS 16 Leases — Standard Overview
          </h1>
          <p className="text-lg md:text-xl text-slate-600 dark:text-[#8b949e] leading-relaxed">
            An overview of lease recognition, measurement, presentation, and disclosure. Effective for periods
            beginning on or after 1 January 2019.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {topics.map((topic, idx) => (
            <Link
              key={idx}
              href={topic.href}
              className="block group bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border border-slate-200 dark:border-[var(--border-color)] rounded-xl p-6 hover:border-highlight/50 transition-all duration-200 hover:-translate-y-1"
            >
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3 group-hover:text-[var(--accent)] transition-colors">
                {topic.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-[#8b949e] leading-relaxed">{topic.desc}</p>
              <div className="mt-4 flex items-center text-[var(--accent)] text-sm font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                Read section <span className="ml-1">→</span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-16 text-center p-8 bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none rounded-xl border border-slate-200 dark:border-[var(--border-color)]">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Explore the requirements</h2>
          <p className="text-slate-600 dark:text-[#8b949e] mb-6 text-lg">
            Read the guide for the recognition criteria, measurement rules and common exceptions.
          </p>
          <Link
            href="/resources/standards-guide"
            className="inline-block bg-action text-black dark:text-white font-bold px-8 py-4 rounded-lg hover:bg-action-hover transition-colors"
          >
            Open the IFRS 16 guide
          </Link>
        </div>
      </article>
    </div>
  );
}
