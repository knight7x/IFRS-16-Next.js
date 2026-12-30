import Link from 'next/link';
import { PolicyPage } from '@/components/ReadingPage';

export const metadata = {
  title: 'Cookies Policy | LeaseAccounting.software',
  description: 'Cookies Policy for LeaseAccounting.software.',
};

export default function CookiesPolicyPage() {
  return (
    <PolicyPage page="cookies">
      <ul>
        <li>Clerk uses essential cookies to manage sign-in and account sessions.</li>
        <li>Local storage remembers the colour theme and whether you have dismissed the storage notice.</li>
        <li>
          Session storage keeps calculator drafts in the current browser tab. Use Clear all to remove them.
        </li>
        <li>
          You can calculate as a guest. History, disclosure extracts, Excel downloads and posting to the
          community require sign-in. See the <Link href="/legal/privacy">privacy policy</Link> for details.
        </li>
      </ul>
    </PolicyPage>
  );
}
