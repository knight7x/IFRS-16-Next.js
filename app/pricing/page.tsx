import Link from 'next/link';
import { ArrowUpRight, ChevronDown, Download } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { officeSample } from '@/lib/workpapers/sample';
import { formatNumber } from '@/lib/formatters';
import { sampleUrl } from '@/lib/pricing';
import Plans from './Plans';
import SampleSheets from './SampleSheets';
import './pricing.css';

// Let visitors review the proposed rates without indexing them as active offers.
export const metadata = {
  ...pageMetadata(
    '/pricing',
    'IFRS 16 Plans and Pricing Preview',
    'Compare proposed plans for individual Excel workpapers and lease portfolios. Download a free IFRS 16 sample workbook and review its linked calculations.',
  ),
  robots: { index: false, follow: true },
};

export default function PricingPage() {
  const { schedule: s, book, draft } = officeSample();
  const sheets = [
    {
      name: 'Lease liability',
      columns: ['Rent applied', 'Interest', 'Closing'],
      rows: s.liabilityRows.map((r) => ({
        year: r.date.slice(0, 4),
        amounts: [r.payment, r.interest, r.closingBalance],
      })),
      explanation:
        'The first rent is paid up front. The opening liability of $' +
        formatNumber(s.PV) +
        ' covers the two unpaid rents.',
    },
    {
      name: 'ROU asset',
      columns: ['Opening', 'Depreciation', 'Closing'],
      rows: s.rouRows.map((r) => ({
        year: r.date.slice(0, 4),
        amounts: [r.opening, r.depreciation, r.closing],
      })),
      explanation:
        'The initial right-of-use asset of $' +
        formatNumber(s.ROUAsset) +
        ' includes the first payment of $' +
        formatNumber(s.upfront) +
        '.',
    },
  ];
  return (
    <Plans>
      <section className="price-sample site-panel" id="sample" aria-labelledby="sample-title">
        <div>
          <p className="price-kicker">Free Excel sample</p>
          <h2 id="sample-title">Inside a lease workpaper</h2>
          <p>
            {draft.entityName}, a fictional company, pays ${s.upfront.toLocaleString('en-US')} at the start of
            each year for a three-year office lease. Follow the calculations at a {draft.ibr}% discount rate
            from the first payment to the journal checks.
          </p>
          <a className="primary" download href={sampleUrl}>
            <Download size={17} aria-hidden />
            Download free sample
          </a>
          <p className="price-file">XLSX · {book.SheetNames.length} worksheets · No sign-in</p>
        </div>
        <SampleSheets sheets={sheets} />
      </section>
      <section className="price-questions" aria-labelledby="price-questions-title">
        <div>
          <h2 id="price-questions-title">Questions about plans</h2>
          <Link href="/feedback?topic=business" className="guide-link">
            Ask about pricing <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
        <div>
          <details>
            <summary>
              Will I be charged during the preview?
              <ChevronDown size={17} aria-hidden />
            </summary>
            <p>
              No. Checkout is closed. You can still calculate as a guest and sign in to use both Excel
              formats, portfolios and disclosures. Previewing a plan does not start a subscription.
            </p>
          </details>
          <details>
            <summary>
              How do the Excel downloads differ?
              <ChevronDown size={17} aria-hidden />
            </summary>
            <p>
              The values-only file is a fixed copy of your results. A formula workpaper lets you change
              selected inputs and follow the linked calculations. Journal postings and reporting extracts stay
              fixed. If the lease changes, recalculate it on the site before posting.{' '}
              <Link href="/resources/documentation#excel-export">Read the export guide</Link>.
            </p>
          </details>
          <details>
            <summary>
              What happens to my saved leases?
              <ChevronDown size={17} aria-hidden />
            </summary>
            <p>
              Your current access and saved versions stay the same during this preview. Recent keeps the last
              ten calculations. Save a lease to a portfolio to keep it separately.{' '}
              <Link href="/resources/documentation#portfolios">See how portfolios work</Link>.
            </p>
          </details>
        </div>
      </section>
    </Plans>
  );
}
