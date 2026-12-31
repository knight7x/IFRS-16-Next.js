import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronDown, BookOpen, ShieldCheck } from 'lucide-react';
import { ActionLink, SitePage } from '@/components/SitePage';
import { directory, examplePath, findExample } from '@/lib/examples/directory';
import type { Step } from '@/lib/examples/definition';
import { workExample } from '@/lib/examples/workings';
import { formatNumber, formatDisplayDate } from '@/lib/formatters';
import { pageMetadata, siteOrigin } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return directory.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const item = findExample((await params).slug);
  if (!item) notFound();
  return pageMetadata(examplePath(item), item.title + ' | IFRS 16 worked example', item.question);
}

function figure(step: Step) {
  return step[3] === 'rate'
    ? step[1].toLocaleString('en-US', {
        style: 'percent',
        minimumFractionDigits: 2,
        maximumFractionDigits: 6,
      })
    : formatNumber(step[1]);
}

function Schedule({ work }: { work: ReturnType<typeof workExample> }) {
  const { schedule, change, separate } = work;
  const last = schedule.rows[schedule.rows.length - 1];
  const ended = change && last.date < change;
  return (
    <details className="site-panel example-schedule">
      <summary>
        <span>{schedule.title} schedule</span>
        <span>
          {schedule.rows.length} periods
          <ChevronDown aria-hidden size={20} />
        </span>
      </summary>
      <p>
        {schedule.note}
        {separate && ' This schedule covers only the added asset.'}
        {change &&
          !separate &&
          (ended
            ? ' The schedule stops before the change on ' +
              formatDisplayDate(change) +
              '. The journal above removes the remaining balance.'
            : ' The change on ' +
              formatDisplayDate(change) +
              ' can cause a difference between the closing balance and the next opening balance.')}
      </p>
      <div className="example-scroll" role="region" aria-label={schedule.title + ' schedule'} tabIndex={0}>
        <table aria-label={schedule.title + ' in currency units'}>
          <thead>
            <tr>
              <th scope="col">Period end</th>
              {schedule.headers.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {schedule.rows.map((r, i) => (
              <tr key={i}>
                <th scope="row">{formatDisplayDate(r.date)}</th>
                {r.values.map((value, j) => (
                  <td key={j}>{formatNumber(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default async function ExamplePage({ params }: Props) {
  const item = findExample((await params).slug);
  if (!item) notFound();
  const work = workExample(item);
  const { guide, steps, role, highlight, journal, date } = work;
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Worked examples', item: siteOrigin + '/examples' },
      { '@type': 'ListItem', position: 2, name: item.title, item: siteOrigin + examplePath(item) },
    ],
  };
  return (
    <SitePage
      group={role}
      title={item.title}
      intro={item.question}
      back={['Worked examples', '/examples']}
      action={<ActionLink href={work.href}>Open in calculator</ActionLink>}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, '\\u003c') }}
      />
      <article className="site-rim example-article">
        <div className="example-answer glass">
          <div>
            <h2>{highlight[0]}</h2>
            <strong>
              {figure(highlight)}
              {highlight[3] !== 'rate' && <small> CU</small>}
            </strong>
          </div>
          <div className="example-reference">
            <p>{item.reference}</p>
            {work.differences > 0 && (
              <p className="example-rounding">
                {work.differences === 1 ? 'One figure differs' : work.differences + ' figures differ'} from
                the source after rounding.
              </p>
            )}
            {item.comparison ? (
              <Link className="guide-link" href={'/validation#' + item.comparison.id}>
                <ShieldCheck aria-hidden size={17} /> Compare with {item.comparison.label}
              </Link>
            ) : (
              <Link className="guide-link" href="/resources/standards-guide">
                <BookOpen aria-hidden size={17} /> IFRS 16 guide
              </Link>
            )}
          </div>
        </div>
        <section className="site-panel example-method">
          <h2>Lease terms</h2>
          <p>
            {guide.terms}
            {work.sale && ' The transfer qualifies as a sale under IFRS 15.'}
          </p>
          <h2>Calculation</h2>
          <ol>
            {steps.map((step, i) => (
              <li key={i}>
                <h3>
                  {step[0]} <span>{figure(step)}</span>
                </h3>
                <p>{step[2]}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="site-panel example-journal">
          <div>
            <h2>Journal entries</h2>
            <time dateTime={date}>{formatDisplayDate(date)}</time>
          </div>
          <p>{role} · Amounts in currency units (CU)</p>
          {journal.map((group, i) => (
            <table key={group[0].group}>
              <caption>{group[0].description || 'Entry ' + (i + 1)}</caption>
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Debit</th>
                  <th scope="col">Credit</th>
                </tr>
              </thead>
              <tbody>
                {group.map((line, j) => (
                  <tr key={j}>
                    <th scope="row">{line.account}</th>
                    <td>{formatNumber(line.debit)}</td>
                    <td>{formatNumber(line.credit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
          <Link className="guide-link non-printable" href={work.href}>
            See all entries in the calculator <ArrowRight size={16} aria-hidden />
          </Link>
        </section>
        <Schedule work={work} />
      </article>
      <nav className="example-related" aria-label="More worked examples">
        <h2>Related examples</h2>
        {guide.related.map((other) => (
          <Link prefetch={false} className="site-panel" key={other.key} href={examplePath(other)}>
            {other.title}
            <ArrowRight size={18} aria-hidden />
          </Link>
        ))}
      </nav>
    </SitePage>
  );
}
