import Link from 'next/link';
import { ActionLink, SitePage } from '@/components/SitePage';

export const metadata = { title: 'Page not found | LeaseAccounting' };

export default function NotFound() {
  return (
    <SitePage group="404" title="Page not found" intro="Check the address or use one of the links below.">
      <div className="site-panel site-padding form-actions">
        <ActionLink href="/">Open calculator</ActionLink>
        <Link className="secondary" href="/resources/documentation">
          Calculator guide
        </Link>
        <Link className="secondary" href="/about/contact">
          Contact us
        </Link>
      </div>
    </SitePage>
  );
}
