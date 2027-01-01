import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { ReadingPage } from '@/components/ReadingPage';
import PublishedChecks from '@/components/PublishedChecks';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/about/the-architect');

export default function TheArchitectPage() {
  return (
    <ReadingPage
      group="About"
      title="About LeaseAccounting"
      intro="LeaseAccounting helps finance teams prepare IFRS 16 schedules and audit teams check them. Follow a payment from the lease agreement through to the journal entry and closing balance."
      action={['Open calculator', '/']}
      chapters={[
        {
          id: 'purpose',
          heading: 'From contract to journal',
          body: (
            <>
              <p>
                Two leases with the same rent can have different opening balances. A payment made at
                commencement contributes to the cost of the right-of-use asset. The opening liability covers
                the payments still unpaid. Selecting advance or arrears changes both the payment dates and the
                interest calculation.
              </p>
              <p>
                Choose <strong>Worked examples</strong> and open the three-year advance lease. Select a period
                in the liability schedule to see how the closing balance was calculated, then open the related
                journal entries.
              </p>
              <div className="practice-links">
                <Link href="/capabilities/accountants">Prepare the month-end close</Link>
                <Link href="/capabilities/auditors">Review a client schedule</Link>
              </div>
            </>
          ),
        },
        {
          id: 'checks',
          heading: 'Check the figures',
          body: <PublishedChecks />,
        },
        {
          id: 'features',
          heading: 'What the calculator covers',
          label: 'Scope and limits',
          body: (
            <>
              <ul>
                <li>
                  <Link href="/solutions/lessee">Lessee accounting</Link> covers the lease liability,
                  right-of-use asset, interest, depreciation and changes to lease terms.
                </li>
                <li>
                  <Link href="/solutions/lessor">Lessor accounting</Link> covers the net investment in a
                  finance lease or rent and depreciation under an operating lease.
                </li>
                <li>
                  <Link href="/solutions/sale-and-leaseback">Sale and leaseback</Link> applies your conclusion
                  about whether the transfer qualifies as a sale.
                </li>
              </ul>
              <p>
                Use one contract and one currency per schedule. Review the lease term, discount rate, options
                and classification against the signed agreement. Assess tax, foreign exchange and any
                disclosures outside the calculator separately. A balanced entry alone cannot establish whether
                the assumptions are appropriate.
              </p>
            </>
          ),
        },
        {
          id: 'philosophy',
          heading: 'Free access and saved data',
          label: 'Access and privacy',
          body: (
            <>
              <p>
                Calculate and review schedules for free without an account. Guest calculations run in your
                browser and drafts stay in the current tab.
              </p>
              <p>
                Sign in for Excel exports, disclosure extracts and history. When you calculate while signed
                in, the site saves your inputs to your account. History shows your latest ten calculations. Choose Save to portfolio to keep a lease and its versions separately.
                Clearing a draft leaves saved records in place.
              </p>
              <p>
                Use an anonymous reference when trying a client case. Read the{' '}
                <Link href="/legal/privacy">privacy policy</Link> and{' '}
                <Link href="/legal/terms">terms of use</Link> before entering client information.
              </p>
            </>
          ),
        },
        {
          id: 'origins',
          heading: 'Why I built it',
          label: 'About the founder',
          body: (
            <>
              <p>
                While preparing for my CA Final exams at the Institute of Chartered Accountants of Pakistan, I
                kept running into the same problem. Moving one rent payment meant working through the whole
                schedule again to find out which journal entries changed.
              </p>
              <p>
                I built LeaseAccounting so I could change an assumption, pick a period and follow the
                difference. That is also how I suggest using it when a spreadsheet and the calculator
                disagree. Start with the first period where the balances differ.
              </p>
              <div className="founder-credit">
                <span>
                  <strong>Abrar Ahmad</strong>Founder of LeaseAccounting
                </span>
                <a
                  href="https://www.linkedin.com/in/abrar-ahmad2003/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn <ArrowUpRight size={16} aria-hidden />
                </a>
              </div>
            </>
          ),
        },
        {
          id: 'sources',
          heading: 'References and corrections',
          label: 'Sources and feedback',
          body: (
            <>
              <p>
                The <Link href="/resources/standards-guide">standards guide</Link> summarises the
                requirements. Refer to the{' '}
                <a href="https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/">
                  IFRS Foundation’s IFRS 16 page
                </a>{' '}
                for the standard and amendments. The examples use illustrative dates and the currency you
                select. Changing the currency label does not convert the amounts.
              </p>
              <p>
                <Link href="/feedback?topic=findings">Report a calculation difference</Link> with sample
                figures, the first affected date and the expected and actual amounts. Please leave out names,
                contract numbers and confidential details.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
