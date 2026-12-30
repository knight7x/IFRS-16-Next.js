import { SitePage, ActionLink, TopicList } from '@/components/SitePage';

export const metadata = {
  title: 'IFRS 16 Leases Standard Overview | LeaseAccounting.software',
  description: 'An overview of lease recognition, measurement, presentation, and disclosure.',
};

export default function IFRS16StandardOverviewPage() {
  const topics = [
    {
      title: 'Scope & Exclusions',
      desc: 'Understand which contracts fall under IFRS 16 and which are specifically excluded.',
      href: '/resources/standards-guide#scope-and-exclusions',
    },
    {
      title: 'Identifying a Lease',
      desc: 'Assess the asset, economic benefits and right to direct use.',
      href: '/resources/standards-guide#identifying-a-lease',
    },
    {
      title: 'Lessee Accounting',
      desc: 'Initial and subsequent measurement of the ROU asset and lease liability.',
      href: '/resources/standards-guide#lessee-initial-measurement',
    },
    {
      title: 'Lessor Accounting',
      desc: 'Operating vs. Finance lease classification and accounting consequences.',
      href: '/resources/standards-guide#lessor-accounting',
    },
    {
      title: 'Sale & Leaseback (IFRS 16.100)',
      desc: 'Qualifying conditions and resulting gain/loss and ROU asset proportioning.',
      href: '/resources/standards-guide#sale-and-leaseback',
    },
    {
      title: 'Disclosure Requirements',
      desc: 'Selected lessee and lessor disclosures, including maturity analyses.',
      href: '/resources/standards-guide#disclosure-requirements',
    },
    {
      title: 'Exemptions',
      desc: 'Short-term leases and leases of low-value assets recognition exemptions.',
      href: '/resources/standards-guide#lessee-exemptions',
    },
    {
      title: 'Key Definitions',
      desc: 'Commencement date, Incremental Borrowing Rate (IBR), Lease term, and more.',
      href: '/resources/standards-guide#key-definitions',
    },
  ];

  return (
    <SitePage
      group="Standards"
      title="IFRS 16 Leases"
      intro="Choose a topic to open the relevant section of the guide. IFRS 16 applies to annual reporting periods beginning on or after 1 January 2019."
      action={<ActionLink href="/resources/standards-guide">Open the full guide</ActionLink>}
    >
      <TopicList topics={topics} />
    </SitePage>
  );
}
