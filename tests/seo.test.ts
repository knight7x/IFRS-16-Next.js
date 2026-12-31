import assert from 'node:assert/strict';
import { directory, examplePath } from '../lib/examples/directory';
import { existsSync } from 'node:fs';
import test from 'node:test';
import robots from '../app/robots';
import sitemap from '../app/sitemap';
import { publicMetadata, publicPaths, siteOrigin } from '../lib/seo';

test('the sitemap advertises a single HTTPS origin and public, static routes only', () => {
  assert.equal(siteOrigin, 'https://www.leaseaccounting.software');
  const expected = [
    '/',
    '/about/contact',
    '/about/the-architect',
    '/capabilities/accountants',
    '/capabilities/auditors',
    '/capabilities/banks',
    '/capabilities/students',
    '/examples',
    '/legal/cookies',
    '/legal/privacy',
    '/legal/terms',
    '/resources/documentation',
    '/resources/standards-guide',
    '/solutions/lessee',
    '/solutions/lessor',
    '/solutions/sale-and-leaseback',
    '/standards/ifrs-16',
    '/validation',
  ];
  assert.deepEqual(
    sitemap()
      .map(({ url }) => url)
      .sort(),
    [...expected, ...directory.map(examplePath)].sort().map((path) => siteOrigin + path),
  );
  assert.equal(new Set(sitemap().map((item) => item.url)).size, 66);
  assert.ok(existsSync('app/examples/[slug]/page.tsx'));
  for (const path of expected) {
    assert.ok(existsSync('app' + (path === '/' ? '' : path) + '/page.tsx'), path);
  }
});

test('public pages have unique titles and descriptions with matching social and canonical URLs', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const path of publicPaths) {
    const metadata = publicMetadata(path);
    const canonical = siteOrigin + path;
    assert.equal(metadata.alternates?.canonical, canonical);
    assert.equal(metadata.openGraph?.url, canonical);
    assert.ok(metadata.title && metadata.description);
    assert.equal(metadata.openGraph?.description, metadata.description);
    assert.equal(metadata.twitter?.description, metadata.description);
    titles.add(metadata.title);
    descriptions.add(metadata.description);
  }
  assert.equal(titles.size, publicPaths.length);
  assert.equal(descriptions.size, publicPaths.length);
});

test('robots advertises the sitemap and lets crawlers read page-level noindex directives', () => {
  const policy = robots();
  assert.equal(policy.sitemap, siteOrigin + '/sitemap.xml');
  assert.deepEqual(policy.rules, { userAgent: '*', allow: '/', disallow: ['/api/', '/__clerk/'] });
});
