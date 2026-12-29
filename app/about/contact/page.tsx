import Link from 'next/link';

export const metadata = {
  title: 'Contact | LeaseAccounting.software',
  description:
    'Contact the LeaseAccounting.software team. Report calculation errors, request features, or communicate findings about IFRS 16 compliance.',
};

export default function ContactPage() {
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
        <span className="text-slate-900 dark:text-white">Contact Us</span>
      </div>

      <article className="max-w-5xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <div className="mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">Get in Touch</h1>
          <p className="text-xl text-slate-600 dark:text-[#8b949e] leading-relaxed max-w-2xl mx-auto">
            For a calculation issue, include the timing, amounts and expected result. Remove confidential
            details before sending.
            <br className="hidden md:block" />
            <span className="block mt-4 text-base">
              Alternatively, email directly:{' '}
              <a
                href="mailto:mlkabrar3@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent)', textDecoration: 'underline' }}
              >
                mlkabrar3@gmail.com
              </a>
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 4 - Business Inquiries */}
          <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border border-slate-200 dark:border-[var(--border-color)] rounded-xl p-8 flex flex-col">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Business Inquiries</h3>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed flex-grow mb-8">
              Interested in partnership opportunities, bulk licensing for your firm, or custom integrations?
              We offer tailored solutions for enterprises, audit firms, and educational institutions.
              Let&apos;s discuss how we can collaborate.
            </p>
            <Link
              href="/feedback?topic=business"
              className="inline-block text-center border border-slate-200 dark:border-[var(--border-color)] hover:border-highlight bg-slate-50 dark:bg-[var(--input-fill)] text-[var(--accent)] font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              Contact Business
            </Link>
          </div>

          {/* Card 1 */}
          <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border border-slate-200 dark:border-[var(--border-color)] rounded-xl p-8 flex flex-col">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Communicate Findings</h3>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed flex-grow mb-8">
              Found a calculation that does not match your expected IFRS 16 result? Describe the lease
              parameters, the expected output, and the actual output. Every finding is investigated and, where
              valid, corrected in the tool.
            </p>
            <Link
              href="/feedback?topic=findings"
              className="inline-block text-center border border-slate-200 dark:border-[var(--border-color)] hover:border-highlight bg-slate-50 dark:bg-[var(--input-fill)] text-[var(--accent)] font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              Submit Findings
            </Link>
          </div>

          {/* Card 2 */}
          <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border border-slate-200 dark:border-[var(--border-color)] rounded-xl p-8 flex flex-col">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Request a Feature</h3>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed flex-grow mb-8">
              Missing a scenario? Need a specific output format? Preparing for an exam and need a particular
              IFRS 16 scenario handled? Feature requests from accountants and students directly shape the
              development roadmap.
            </p>
            <Link
              href="/feedback?topic=feature"
              className="inline-block text-center border border-slate-200 dark:border-[var(--border-color)] hover:border-highlight bg-slate-50 dark:bg-[var(--input-fill)] text-[var(--accent)] font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              Request Feature
            </Link>
          </div>

          {/* Card 3 */}
          <div className="bg-white dark:bg-[var(--bg-primary)] shadow-sm dark:shadow-none border border-slate-200 dark:border-[var(--border-color)] rounded-xl p-8 flex flex-col">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Report a Bug</h3>
            <p className="text-slate-600 dark:text-[#8b949e] leading-relaxed flex-grow mb-8">
              Encountered incorrect numbers, a UI error, or a crash? Report it with the steps to reproduce.
              Bugs affecting calculation accuracy are treated as critical and addressed immediately.
            </p>
            <Link
              href="/feedback?topic=bug"
              className="inline-block text-center border border-slate-200 dark:border-[var(--border-color)] hover:border-highlight bg-slate-50 dark:bg-[var(--input-fill)] text-[var(--accent)] font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              Report Bug
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
