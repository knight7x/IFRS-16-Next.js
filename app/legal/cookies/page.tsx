import Link from 'next/link';

export const metadata = {
  title: 'Cookies Policy | LeaseAccounting.software',
  description: 'Cookies Policy for LeaseAccounting.software.'
};

export default function CookiesPolicyPage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans pb-24">
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[#21262d] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[#00C2D4] hover:underline">Home</Link>
        <span className="mx-2">›</span>
        <span>Legal</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">Cookies Policy</span>
      </div>

      <main className="max-w-3xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <h1 className="text-4xl font-extrabold tracking-tight mb-8">Cookies Policy</h1>
        
        <div className="space-y-6 text-slate-700 dark:text-[#c9d1d9] text-lg leading-relaxed">
          <ul className="list-disc pl-6 space-y-4">
            <li>We do not use advertising cookies.</li>
            <li>We do not use tracking cookies or analytics cookies that identify individuals.</li>
            <li>Vercel Web Analytics, which powers our traffic data, is cookie-free and privacy-preserving.</li>
            <li>If your browser stores any data locally from this site, it is limited to your browser's own session state (e.g., remembering which tab you had open) and is never transmitted to any server.</li>
            <li>You do not need to accept or reject cookies to use this tool. It works the same regardless.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
