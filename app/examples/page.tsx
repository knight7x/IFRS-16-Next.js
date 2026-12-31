import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { directory, examplePath } from '@/lib/examples/directory';
import { publicMetadata, siteOrigin } from '@/lib/seo';
import ExampleDirectory from './ExampleDirectory';

export const metadata = publicMetadata('/examples');

// Place common tasks from all three calculators in the first screen.
const leads = [
  'lessee.basic',
  'lessor.dealer',
  'saleandleaseback.below',
  'lessee.space',
  'lessee.company',
  'saleandleaseback.example24',
];
function rank(item: (typeof directory)[number]) {
  const index = leads.indexOf(item.mode + '.' + item.key);
  return index === -1 ? leads.length : index;
}
const items = [...directory].sort((a, b) => rank(a) - rank(b));
const list = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'IFRS 16 worked examples',
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.title,
    url: siteOrigin + examplePath(item),
  })),
};

export default function ExamplesPage() {
  return (
    <SitePage
      group="Worked examples"
      title="IFRS 16 worked examples"
      intro="Choose a lease to see the calculation and dated journal entries. Open the same figures in the calculator to try different terms."
      action={
        <Link href="/validation" className="secondary">
          <ShieldCheck size={17} aria-hidden />
          Validation centre
        </Link>
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(list).replace(/</g, '\\u003c') }}
      />
      <ExampleDirectory items={items} />
    </SitePage>
  );
}
