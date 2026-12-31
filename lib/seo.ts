import type { Metadata } from 'next';

export const siteOrigin = 'https://www.leaseaccounting.software';
export const siteName = 'LeaseAccounting';

// Only stable, public pages go in the sitemap. Calculator tabs and drafts share the home URL.
const pages = {
  '/': {
    title: 'IFRS 16 Lease Calculator',
    description:
      'Free IFRS 16 lease calculator for finance teams and auditors. Check lease liabilities, right-of-use assets, interest and journal entries without signing in.',
  },
  '/examples': {
    title: 'IFRS 16 Worked Examples and Journal Entries',
    description:
      'Search IFRS 16 worked examples for lessees, lessors and sale and leaseback. Trace cash flows, journal entries and balances, then open the case in the calculator.',
  },
  '/validation': {
    title: 'IFRS 16 Calculation Validation Centre',
    description:
      'Compare lease calculations with IFRS Foundation, EY and KPMG examples. Inspect rounding differences, journal entries and payment schedules by lease type.',
  },
  '/solutions/lessee': {
    title: 'IFRS 16 Lessee Accounting and Lease Liability',
    description:
      'Work through lease payments, the opening right-of-use asset, interest and depreciation. See how a change in lease terms affects the schedule and journal entries.',
  },
  '/solutions/lessor': {
    title: 'IFRS 16 Lessor Accounting for Finance and Operating Leases',
    description:
      'Compare finance and operating leases under IFRS 16. Follow the net investment, finance income, rental income and depreciation in the lessor schedules.',
  },
  '/solutions/sale-and-leaseback': {
    title: 'IFRS 16 Sale and Leaseback Accounting',
    description:
      'Start with the IFRS 15 sale assessment. Follow the seller-lessee calculations for the retained right of use, gain on sale or financing liability.',
  },
  '/standards/ifrs-16': {
    title: 'IFRS 16 Leases Overview',
    description:
      'Check the scope of IFRS 16, how to identify a lease and which recognition, measurement and disclosure requirements apply to lessees and lessors.',
  },
  '/resources/documentation': {
    title: 'How to Use the IFRS 16 Lease Calculator',
    description:
      'Load a worked example or enter your contract terms. Learn how to check the preview, calculate a schedule, review journal entries and export to Excel.',
  },
  '/resources/standards-guide': {
    title: 'IFRS 16 Guide to Measurement and Disclosures',
    description:
      'Find definitions, recognition criteria and measurement guidance for lessees, lessors and sale and leaseback transactions, with IFRS 16 paragraph references.',
  },
  '/capabilities/accountants': {
    title: 'IFRS 16 Journal Entries and Reconciliations',
    description:
      'Use the payment schedule to reconcile lease interest, cash paid and the carrying amount of a right-of-use asset at the reporting date.',
  },
  '/capabilities/auditors': {
    title: 'How to Review an IFRS 16 Lease Schedule',
    description:
      'Check the lease term, discount rate and payment dates against the agreement. Recalculate the schedule and trace differences to the underlying assumptions.',
  },
  '/capabilities/students': {
    title: 'IFRS 16 Practice for Accounting Students',
    description:
      'Check your IFRS 16 workings step by step. Compare payment dates, the initial lease liability, the cost of the right-of-use asset and journal entries.',
  },
  '/capabilities/banks': {
    title: 'IFRS 16 Branch Leases and Equipment Finance',
    description:
      'Review branch rent and the surrender of leased space as a lessee, or calculate the net investment in an equipment lease as a finance lessor.',
  },
  '/about/the-architect': {
    title: 'About the IFRS 16 Calculator and Calculation Checks',
    description:
      'Compare two IFRS 16 lease modifications with published examples, check calculation limits and meet Abrar Ahmad, the founder of LeaseAccounting.',
  },
  '/about/contact': {
    title: 'Contact and Calculation Feedback',
    description:
      'Report an issue with an IFRS 16 calculation, ask about the software or suggest a feature. Find the right feedback form or contact the team by email.',
  },
  '/legal/privacy': {
    title: 'Privacy Policy',
    description:
      'Read how LeaseAccounting handles guest calculations, saved lease inputs, account information and feedback, and how to request help with your data.',
  },
  '/legal/terms': {
    title: 'Terms of Use',
    description:
      'Read the conditions for using the IFRS 16 calculator and its outputs, including your responsibility to check results and the limits of the tool.',
  },
  '/legal/cookies': {
    title: 'Cookies Policy',
    description:
      'Learn how sign-in cookies, browser storage and session storage work, which preferences are remembered and how to clear calculator drafts.',
  },
} as const;

type PublicPath = keyof typeof pages;
export const publicPaths = Object.keys(pages) as PublicPath[];

export function publicMetadata(path: PublicPath): Metadata {
  const { title, description } = pages[path];
  return pageMetadata(path, title, description);
}

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const url = new URL(path, siteOrigin).href;
  const image = {
    url: siteOrigin + '/lease-accounting.png',
    width: 1200,
    height: 630,
    alt: 'LeaseAccounting IFRS 16 lease calculator',
  };
  return {
    title: title + ' | ' + siteName,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, siteName, title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
