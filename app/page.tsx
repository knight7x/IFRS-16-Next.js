import { publicMetadata, siteName, siteOrigin } from '@/lib/seo';
import CalculatorWorkspace from './CalculatorWorkspace';

export const metadata = publicMetadata('/');

const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: siteName,
  alternateName: 'LeaseAccounting.software',
  url: siteOrigin + '/',
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, '\\u003c') }}
      />
      <noscript>
        <p className="workspace notice">
          Enable JavaScript to calculate a schedule. You can still read the{' '}
          <a href="/resources/documentation">calculator guide</a> and the{' '}
          <a href="/resources/standards-guide">IFRS 16 guide</a>.
        </p>
      </noscript>
      <CalculatorWorkspace />
    </>
  );
}
