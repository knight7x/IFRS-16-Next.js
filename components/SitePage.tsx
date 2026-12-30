import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, Mail } from 'lucide-react';

type PageProps = {
  group: string;
  title: string;
  intro?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  back?: [label: string, href: string];
};

export function SitePage({ group, title, intro, action, children, back = ['Calculator', '/'] }: PageProps) {
  return (
    <div className="site-page">
      <div className="site-heading">
        <div>
          <nav aria-label="Breadcrumb" className="site-path">
            <Link href={back[1]}>{back[0]}</Link>
            <ChevronRight size={15} aria-hidden />
            <span>{group}</span>
          </nav>
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </div>
        {action && <div className="site-action non-printable">{action}</div>}
      </div>
      {children}
    </div>
  );
}

export function ActionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="primary" href={href}>
      {children}
      <ArrowRight size={17} aria-hidden />
    </Link>
  );
}

export function ContactEmail() {
  return (
    <a className="site-email" href="mailto:mlkabrar3@gmail.com">
      <Mail size={17} aria-hidden />
      mlkabrar3@gmail.com
    </a>
  );
}

type Destination = { href: string; title: string; desc: string; icon?: ReactNode };

export function TopicList({ topics }: { topics: Destination[] }) {
  return (
    <ul className="topic-list site-rim">
      {topics.map(({ href, title, desc, icon }, idx) => (
        <li key={href}>
          <Link className="site-panel" href={href}>
            <span aria-hidden className="topic-mark">
              {icon ?? String(idx + 1).padStart(2, '0')}
            </span>
            <div>
              <h2>{title}</h2>
              <p>{desc}</p>
            </div>
            <ArrowRight size={19} aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
