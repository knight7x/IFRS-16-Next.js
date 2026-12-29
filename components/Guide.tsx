import Link from 'next/link';
import type { Mode } from '@/lib/types';
import { modes } from '@/lib/workspace';

type Section = [title: string, body: string, id?: string];
export default function Guide({
  group,
  title,
  intro,
  mode,
  sections,
  reference,
}: {
  group: string;
  title: string;
  intro: string;
  mode: Mode;
  sections: Section[];
  reference: string;
}) {
  return (
    <article className="workspace guide">
      <div className="text-sm muted mb-7">
        <Link href="/" className="guide-link">
          Calculator
        </Link>{' '}
        / {group}
      </div>
      <div className="grid gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div>
          <h1>{title}</h1>
          <p className="my-5 text-lg muted leading-relaxed">{intro}</p>
          <Link className="primary mb-4" href={'/?tab=' + mode}>
            Open {modes[mode].toLowerCase()} calculator
          </Link>
          {sections.map(([heading, body, id], i) => (
            <section id={id || 'section-' + i} className="my-6 py-3 scroll-mt-6" key={heading}>
              <h2 className="text-xl font-semibold mb-3 tracking-tight">{heading}</h2>
              {body.split('\n').map((line) => (
                <p className="leading-relaxed muted mt-3" key={line}>
                  {line}
                </p>
              ))}
            </section>
          ))}
        </div>
        <aside className="self-start lg:sticky lg:top-6">
          <nav className="panel p-5 mb-5">
            <h2 className="mb-3 font-bold">On this page</h2>
            {sections.map(([heading, , id], i) => (
              <a
                className="block py-2 text-sm hover:underline muted"
                key={heading}
                href={'#' + (id || 'section-' + i)}
              >
                {heading}
              </a>
            ))}
          </nav>
          <div className="summary">
            <h2 className="font-semibold">Reference</h2>
            <p className="mt-2 mb-4 text-slate-200 leading-relaxed">{reference}</p>
            <a
              className="underline underline-offset-4 text-[#75e6d1] dark:text-highlight"
              href="https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/"
            >
              IFRS Foundation · IFRS 16
            </a>
          </div>
        </aside>
      </div>
    </article>
  );
}
