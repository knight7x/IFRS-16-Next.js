import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight, BookOpen } from 'lucide-react';
import { ActionLink, SitePage } from './SitePage';
import SectionNav from './SectionNav';

type Chapter = { id: string; heading: string; body: ReactNode; label?: string };
type Props = {
  group: string;
  title: string;
  intro: string;
  chapters: Chapter[];
  action: [label: string, href: string];
  reference?: string;
};

export function ReadingPage({ group, title, intro, chapters, action, reference }: Props) {
  return (
    <SitePage
      group={group}
      title={title}
      intro={intro}
      action={<ActionLink href={action[1]}>{action[0]}</ActionLink>}
    >
      <div className="reading-grid">
        <SectionNav items={chapters.map(({ id, heading, label }) => ({ id, title: label || heading }))} />
        <article className="site-panel prose-page">
          {chapters.map(({ heading, id, body }, i) => (
            <section key={id} id={id} tabIndex={-1} aria-labelledby={id + '-title'}>
              <h2 id={id + '-title'}>
                <span aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                {heading}
              </h2>
              {body}
            </section>
          ))}
          {reference && (
            <aside className="reading-reference">
              <h3>
                <BookOpen size={19} aria-hidden /> Reference
              </h3>
              <p>{reference}</p>
              <div>
                <Link href="/resources/standards-guide">Read the IFRS 16 guide</Link>
                <a href="https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/">
                  IFRS Foundation <ArrowUpRight aria-hidden size={16} />
                </a>
              </div>
            </aside>
          )}
          <a className="guide-link non-printable" href="#top-menu">
            <ArrowUp aria-hidden size={16} />
            Back to top
          </a>
        </article>
      </div>
    </SitePage>
  );
}

const legalPages = { privacy: 'Privacy Policy', terms: 'Terms of Use', cookies: 'Cookies Policy' };

export function PolicyPage({ page, children }: { page: keyof typeof legalPages; children: ReactNode }) {
  return (
    <SitePage group="Legal" title={legalPages[page]}>
      <div className="reading-grid">
        <nav aria-label="Policies" className="policy-links site-panel">
          {Object.entries(legalPages).map(([slug, title]) => (
            <Link key={slug} aria-current={slug === page ? 'page' : undefined} href={'/legal/' + slug}>
              {title}
            </Link>
          ))}
        </nav>
        <article className="prose-page site-panel">{children}</article>
      </div>
    </SitePage>
  );
}
