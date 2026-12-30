import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageSearch } from '../lib/pageSearch';
import { feedbackTopics } from '../lib/feedbackTopics';

test('guide search matches section headings and hyphenated terms in their text', () => {
  const search = pageSearch('  DEPRECIATION  right-of-use ');
  assert.equal(search('Depreciation', 'A right‑of‑use asset'), true);
  assert.equal(search('Lease payments', 'A right of use asset'), false);
  assert.equal(pageSearch('right of use')('Right-of-use asset'), true);
  assert.equal(pageSearch('   ')('All chapters'), true);
});

test('discussion search matches author, title and body in one record and treats symbols literally', () => {
  const post = ['Monthly schedule', '10% interest', 'Example author'];
  assert.equal(pageSearch('author 10% MONTHLY')(...post), true);
  assert.equal(pageSearch('(.*)')(...post), false);
  assert.equal(pageSearch('another author')(...post), false);
});

test('contact topics retain the four direct links and delivery subjects', () => {
  assert.deepEqual(Object.fromEntries(feedbackTopics.map((t) => [t.key, t.subject])), {
    findings: 'Communicate Findings',
    business: 'Business Inquiries',
    feature: 'Request a Feature',
    bug: 'Report a Bug',
  });
});
