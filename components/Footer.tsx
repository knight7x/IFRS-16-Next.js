import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import CookieBanner from './CookieBanner';
import Wordmark from './Wordmark';

const columns = [
  {
    title: 'Standards',
    links: [
      ['IFRS 16 Leases', '/standards/ifrs-16'],
      ['IFRS 16 Guide', '/resources/standards-guide'],
    ],
  },
  {
    title: 'Resources',
    links: [
      ['Worked examples', '/examples'],
      ['Documentation', '/resources/documentation'],
      ['Community', '/community/discussions'],
    ],
  },
  {
    title: 'About',
    links: [
      ['About the calculator', '/about/the-architect'],
      ['Pricing', '/pricing'],
      ['Validation centre', '/validation'],
      ['Contact us', '/about/contact'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Privacy Policy', '/legal/privacy'],
      ['Terms of Use', '/legal/terms'],
      ['Cookies Policy', '/legal/cookies'],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-frame glass">
        <div className="footer-main">
          <div className="footer-brand">
            <Wordmark />
            <p>
              Build IFRS 16 schedules and journal entries for <Link href="/solutions/lessee">lessees</Link>,{' '}
              <Link href="/solutions/lessor">lessors</Link> and{' '}
              <Link href="/solutions/sale-and-leaseback">sale and leaseback transactions</Link>.
            </p>
          </div>
          <nav aria-label="Footer" className="footer-links">
            {columns.map(({ title, links }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>
                  {links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={href}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <CookieBanner />
        <div className="footer-base">
          <p>© {new Date().getFullYear()} LeaseAccounting.software. All rights reserved.</p>
          <a href="#top-menu">
            Back to top <ArrowUp size={16} aria-hidden />
          </a>
        </div>
      </div>
    </footer>
  );
}
