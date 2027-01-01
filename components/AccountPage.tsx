import type { ReactNode } from 'react';
import { ArrowLeft, History, FileSpreadsheet, MessagesSquare } from 'lucide-react';
import Link from 'next/link';
import { SitePage } from './SitePage';

export function AccountPage({ title, children }: { title: string; children: ReactNode }) {
  const connected = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;
  return (
    <SitePage group="Account" title={title}>
      <div className="account-layout site-rim">
        <div className="account-widget">
          {connected ? (
            children
          ) : (
            <p role="status" className="site-panel site-padding">
              Account access is currently unavailable.
            </p>
          )}
        </div>
        <div className="site-panel site-padding site-advice">
          <h2>With your account</h2>
          <ul className="account-benefits">
            <li>
              <History size={21} aria-hidden />
              Keep lease portfolios and compare saved versions in History.
            </li>
            <li>
              <FileSpreadsheet size={21} aria-hidden />
              Prepare disclosures and export Excel workbooks.
            </li>
            <li>
              <MessagesSquare size={21} aria-hidden />
              Ask a question or reply in the community.
            </li>
          </ul>
          <hr />
          <p>You can calculate a schedule as a guest.</p>
          <Link className="guide-link" href="/">
            <ArrowLeft size={16} aria-hidden /> Back to calculator
          </Link>
        </div>
      </div>
    </SitePage>
  );
}
