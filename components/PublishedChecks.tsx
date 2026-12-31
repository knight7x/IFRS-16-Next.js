import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { compareExample, publishedChecks } from '@/lib/publishedChecks';

const amount = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

export default function PublishedChecks() {
  return (
    <>
      <p>
        Compare the calculator with two published lessee examples. Both sources show whole currency units. The
        calculator retains precision until it displays the result. Select an example to see the inputs and
        calculations.
      </p>
      {publishedChecks.map((item) => {
        const rows = compareExample(item);
        const gain = rows.find((row) => row.key === 'gainLoss')!;
        return (
          <details className="source-check" key={item.key}>
            <summary>
              <span>
                <small>{item.publisher}</small>
                <strong>{item.title}</strong>
              </span>
              <span className="check-amount">
                <small>Termination gain</small>
                <strong>{amount.format(gain.value)}</strong>
              </span>
              <ChevronDown size={18} aria-hidden />
            </summary>
            <div className="check-body">
              <p>{item.facts}</p>
              <table>
                <caption>{item.source} (currency units)</caption>
                <thead>
                  <tr>
                    <th scope="col">Measure</th>
                    <th scope="col">Published</th>
                    <th scope="col">Calculator</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.key} data-gain={row.key === 'gainLoss' || undefined}>
                      <th scope="row">{row.label}</th>
                      <td>{whole.format(row.published)}</td>
                      <td>{amount.format(row.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                <strong>
                  {rows.every((row) => row.matches)
                    ? 'All four figures agree to the nearest whole unit.'
                    : 'One or more figures differ from the source. Review them before use.'}
                </strong>{' '}
                {item.method}
              </p>
              <div className="check-actions">
                <Link
                  href={'/?tab=lessee&example=' + item.key}
                  className="guide-link"
                  aria-label={'Open example for ' + item.source}
                >
                  Open example <ArrowRight size={16} aria-hidden />
                </Link>
                {item.key === 'shorter' && (
                  <a
                    href="https://www.ifrs.org/content/dam/ifrs/supporting-implementation/ifrs-16/ifrs-16-supporting-implementation-webcast-slides/ifrs-16-lease-modifications-lessees-webcast-march-2017.pdf#page=15"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    IFRS walkthrough (PDF) <ArrowUpRight size={15} aria-hidden />
                  </a>
                )}
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  {item.source} (PDF) <ArrowUpRight size={15} aria-hidden />
                </a>
              </div>
            </div>
          </details>
        );
      })}
      <div className="practice-links">
        <Link href="/validation">View all published comparisons and schedule checks</Link>
      </div>
      <p>These comparisons cover only the figures shown and do not imply endorsement by either publisher.</p>
    </>
  );
}
