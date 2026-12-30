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
