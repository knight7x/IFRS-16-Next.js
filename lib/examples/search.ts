import type { Example } from './directory';
import { validationSearch } from '../pageSearch';

export const areas = { all: 'All', lessee: 'Lessee', lessor: 'Lessor', saleandleaseback: 'Sale & leaseback' };
export type Area = keyof typeof areas;

// Preserve reference numbers as a unit so IE 18 is not confused with an 18-year term.
export function matchExamples(examples: Example[], query: string, area: Area) {
  const text = query
    .replace(/\bifrs\s*16\b/gi, '')
    .replace(/\bexamples\b/gi, 'example')
    .replace(/\b(?:calculator|calculations?|worked|journal(?: entr(?:y|ies))?|JE|schedules?)\b/gi, '');
  const role = text.trim().match(/^(lessee|lessor)(?:\s+example)?$/i)?.[1].toLowerCase();
  const match = validationSearch(text);
  return examples.filter((item) => {
    if (area !== 'all' && item.mode !== area) return false;
    if (role) return role === item.mode;
    const ref = item.comparison;
    const number = ref?.id.match(/\d+[ab]?/)?.[0] ?? '';
    return match(
      areas[item.mode],
      item.title,
      item.question,
      item.terms,
      item.slug,
      item.tags,
      item.reference,
      item.label,
      'lease example',
      ref?.id.startsWith('ie') ? 'illustrative' : '',
      item.mode === 'lessee' ? 'lease liability' : '',
      ref?.label ?? '',
      ref?.id ?? '',
      number ? 'ref' + number : '',
      /IE 15/.test(item.label) ? 'ie15 ref15 illustrative' : '',
      item.mode === 'saleandleaseback' ? 'sale leaseback slb' : '',
    );
  });
}
