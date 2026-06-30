import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy | LeaseAccounting.software',
  description: 'Privacy Policy for LeaseAccounting.software.'
};

export default function PrivacyPolicyPage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans pb-24">
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[#21262d] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[#00C2D4] hover:underline">Home</Link>
        <span className="mx-2">›</span>
        <span>Legal</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-slate-900 dark:text-white">Privacy Policy</span>
      </div>

      <main className="max-w-3xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <h1 className="text-4xl font-extrabold tracking-tight mb-8">Privacy Policy</h1>
        
        <div className="space-y-8 text-[#c9d1d9] text-lg leading-relaxed">
          <p className="text-slate-600 dark:text-[#8b949e] italic mb-8">Last updated: 2026</p>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">What data we collect</h2>
            <p>None. No registration, no login, no form submissions stored server-side.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Calculations</h2>
            <p>Run entirely in the browser. No lease parameters or financial figures are transmitted to any server.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Analytics</h2>
            <p>Vercel Web Analytics is used to track page views and traffic sources. This collects no personal data and requires no cookies.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Cookies</h2>
            <p>No tracking cookies are set. Vercel's analytics is cookie-free.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Third-party services</h2>
            <p>Vercel (hosting and analytics). No advertising networks. No data brokers.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Your rights</h2>
            <p>Since no personal data is collected, there is nothing to access, correct, or delete.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Contact</h2>
            <p><a href="mailto:mlkabrar3@gmail.com?subject=Privacy%20Policy%20Inquiry" className="text-[#00C2D4] hover:underline">mlkabrar3@gmail.com</a></p>
          </section>
        </div>
      </main>
    </div>
  );
}
