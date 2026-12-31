// Treat a reference as one term. Otherwise "IE 18" can match a different
// example simply because its lease term happens to be 18 years.
export function validationSearch(query: string) {
  const normalized = query
    .replace(/\b(?:illustrative\s+example|ie)\s*(\d+[ab]?)\b/gi, 'ie$1')
    .replace(/\b(?:example|illustration)\s*(\d+[ab]?)\b/gi, 'ref$1')
    .replace(/\b(ey|kpmg)\s*(\d+)\b/gi, '$1 ref$2')
    .replace(/\bsale\s+(?:and|&)\s+leaseback\b/gi, 'sale & leaseback');
  return pageSearch(normalized);
}

// Keep guide and discussion searches in the browser. Treat punctuation between words as a space.
function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[\s\-‐‑–—/]+/g, ' ')
    .trim();
}

export function pageSearch(query: string) {
  const terms = normalize(query).split(' ').filter(Boolean);
  return (...fields: string[]) => {
    if (!terms.length) return true;
    const text = normalize(fields.join(' '));
    return terms.every((term) => text.includes(term));
  };
}
