import Link from 'next/link';

export const metadata = {
  title: 'Terms of Use | LeaseAccounting.software',
  description: 'Terms of Use for LeaseAccounting.software.',
};

export default function TermsOfUsePage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans pb-24">
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[var(--border-color)] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Home
        </Link>
        <span className="mx-2">›</span>
        <span>Legal</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">Terms of Use</span>
      </div>

      <article className="max-w-3xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <h1 className="text-4xl font-extrabold tracking-tight mb-8">Terms of Use</h1>

        <div className="space-y-6 text-slate-700 dark:text-[#c9d1d9] text-lg leading-relaxed">
          <ul className="list-disc pl-6 space-y-4">
            <li>The tool is provided free of charge for informational and educational purposes.</li>
            <li>
              Calculations are intended to assist with IFRS 16 compliance but do not constitute professional
              accounting advice.
            </li>
            <li>
              Users should verify outputs against the IFRS 16 standard and consult a qualified professional
              for material financial decisions.
            </li>
            <li>No warranty is given that outputs are free from error for every scenario.</li>
            <li>
              Users may not reproduce, resell, or commercially redistribute the tool or its output without
              permission.
            </li>
            <li>
              The underlying calculation engine and codebase are the intellectual property of
              LeaseAccounting.software.
            </li>
            <li>
              By using the tool, users accept that the outputs are reference tools and not certified financial
              statements.
            </li>
          </ul>
        </div>
      </article>
    </div>
  );
}
