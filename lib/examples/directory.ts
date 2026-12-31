import { scenarios, type Scenario } from '../scenarios';
import { benchmarks } from '../benchmarks';
import { lesseeGuides } from './lessee';
import { lessorGuides } from './lessor';
import { saleGuides } from './sale';
import type { Guide } from './definition';

const guides: Record<Scenario['mode'], Record<string, Guide<string>>> = {
  lessee: lesseeGuides,
  lessor: lessorGuides,
  saleandleaseback: saleGuides,
};

function guideFor(sample: Pick<Scenario, 'mode' | 'key'>) {
  const guide = guides[sample.mode][sample.key];
  if (!guide) throw new Error('No worked example for ' + sample.mode + '/' + sample.key);
  return guide;
}

export function examplePath(sample: Pick<Scenario, 'mode' | 'key'>) {
  return '/examples/' + guideFor(sample).slug;
}

export const directory = scenarios.map((sample) => {
  const { slug, title, question, tags, terms, reference } = guideFor(sample);
  const benchmark = benchmarks.find((c) => c.mode === sample.mode && c.key === sample.key);
  return {
    ...sample,
    slug,
    title,
    question,
    tags,
    terms,
    reference,
    comparison: benchmark ? { id: benchmark.id, label: benchmark.reference } : null,
  };
});
export type Example = (typeof directory)[number];

export function findExample(slug: string) {
  return directory.find((item) => item.slug === slug);
}
export function articleFor(item: Example) {
  const guide = guideFor(item);
  const related = guide.related.map((key) => {
    const other = directory.find((c) => c.mode === item.mode && c.key === key);
    if (!other) throw new Error('Missing related example ' + key);
    return other;
  });
  return { ...guide, related };
}
