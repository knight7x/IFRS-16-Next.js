import Link from 'next/link';

export const metadata = {
  title: 'Cookies Policy | LeaseAccounting.software',
  description: 'Cookies Policy for LeaseAccounting.software.',
};

export default function CookiesPolicyPage() {
  return (
    <div className="text-slate-900 dark:text-white font-sans pb-24">
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-[var(--border-color)] text-sm text-slate-600 dark:text-[#8b949e]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Home
        </Link>
        <span className="mx-2">›</span>
        <span>Legal</span>
        <span className="mx-2">›</span>
        <span className="text-slate-900 dark:text-white">Cookies Policy</span>
      </div>

      <article className="max-w-3xl mx-auto px-6 md:px-12 mt-16 md:mt-24">
        <h1 className="text-4xl font-extrabold tracking-tight mb-8">Cookies Policy</h1>

        <div className="space-y-6 text-slate-700 dark:text-[#c9d1d9] text-lg leading-relaxed">
          <ul className="list-disc pl-6 space-y-4">
            <li>Clerk uses essential cookies to manage sign-in and account sessions.</li>
            <li>
              Local storage remembers the colour theme and whether you have dismissed the storage notice.
            </li>
            <li>
              Session storage keeps calculator drafts in the current browser tab. Use Clear all to remove
              them.
            </li>
            <li>
              You can calculate as a guest. History, disclosure extracts, Excel downloads and posting to the
              community require sign-in. See the{' '}
              <Link className="underline" href="/legal/privacy">
                privacy policy
              </Link>{' '}
              for details.
            </li>
          </ul>
        </div>
      </article>
    </div>
  );
}
