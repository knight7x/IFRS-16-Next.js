import { scenarios, scenarioDraft } from './scenarios';
import { run } from './workspace';
import type { Schedule } from './types';

export const illustrations =
  'https://service.betterregulation.com/sites/default/files/2023-03/ifrs-16-leases%20Ill%20Ex%202022.pdf';
export const modifications =
  'https://assets.kpmg.com/content/dam/kpmgsites/xx/pdf/ifrg/2024/lease-modifications-2018.pdf.coredownload.pdf';

// The published columns are independent, whole-unit transcriptions. The other
// columns come from the same presets and schedule used in the browser.
export const publishedChecks = [
  {
    key: 'shorter',
    title: 'More space, shorter term',
    source: 'IFRS 16 · Illustrative Example 18',
    publisher: 'IFRS Foundation',
    href: illustrations + '#page=34',
    facts:
      'A ten-year lease starts at 100,000 a year in arrears, discounted at 6%. At the start of year six, the tenant adds space but cuts the remaining term from five years to three. The annual rent rises to 150,000 and the revised rate is 7%.',
    method:
      'Discount the two cancelled payments at 6%. Deduct two fifths of the remaining asset to get the gain. Then discount the three revised payments at 7%.',
    published: { removedLiability: 153935, removedAsset: 147202, gainLoss: 6733, newLiability: 393647 },
  },
  {
    key: 'quarterSpace',
    title: 'Returning a quarter of the office',
    source: 'Lease modifications · Example 3',
    publisher: 'KPMG',
    href: modifications + '#page=14',
    facts:
      'A tenant pays 100,000 at each year end for ten years. The initial rate is 7%. At the start of year seven, the tenant gives up 25% of the floor area. The remaining four payments fall to 75,000 each and the revised rate is 8%.',
    method:
      'Remove 25% of the liability and asset before applying the new rate. The gain uses the unrounded balances. Subtracting the two displayed reductions gives a figure one cent lower.',
    published: { removedLiability: 84680, removedAsset: 70236, gainLoss: 14444, newLiability: 248410 },
  },
] as const;

const figures = {
  removedLiability: 'Liability removed',
  removedAsset: 'Asset removed',
  gainLoss: 'Gain on termination',
  newLiability: 'Revised liability',
};

export function compareExample(item: (typeof publishedChecks)[number]) {
  const sample = scenarios.find((s) => s.mode === 'lessee' && s.key === item.key);
  if (!sample) throw new Error('Missing worked example: ' + item.key);
  return compareModification(item, run(sample.mode, scenarioDraft(sample)));
}

export function compareModification(item: (typeof publishedChecks)[number], schedule: Schedule) {
  const change = schedule.modData;
  return (Object.keys(figures) as (keyof typeof figures)[]).map((key) => {
    const value = change?.[key];
    if (value === undefined || !Number.isFinite(value)) throw new Error('Missing result: ' + key);
    return {
      key,
      label: figures[key],
      value,
      published: item.published[key],
      matches: Math.round(value) === item.published[key],
    };
  });
}
