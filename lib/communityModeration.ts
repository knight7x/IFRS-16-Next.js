export function validateContent(title: string, content: string): { valid: boolean; error?: string } {
  // Check 1 - Empty fields
  if (typeof title !== 'string' || title.trim() === '') {
    return { valid: false, error: 'Title cannot be empty.' };
  }
  if (typeof content !== 'string' || content.trim() === '') {
    return { valid: false, error: 'Content cannot be empty.' };
  }

  // Check 2 - Link detection
  const linkRegex = /(https?:\/\/|www\.|\.com|\.org|\.net|\.io|\.pk)/i;
  const combined = title + ' ' + content;
  if (linkRegex.test(combined)) {
    return { valid: false, error: 'Links are not allowed in posts or replies.' };
  }

  // Check 3 - Banned words
  const bannedWords = [
    'crypto',
    'bitcoin',
    'forex',
    'sex',
    'porn',
    'fuck',
    'shit',
    'nude',
    'escort',
    'betting',
    'casino',
    'onlyfans',
    'mlm',
    'ponzi',
  ];
  const lowerCombined = combined.toLowerCase();
  for (const word of bannedWords) {
    if (lowerCombined.includes(word)) {
      return { valid: false, error: 'Your post contains content that violates community guidelines.' };
    }
  }

  // Check 4 - Length
  if (title.length > 200) {
    return { valid: false, error: 'Title must be under 200 characters.' };
  }
  if (content.length > 3000) {
    return { valid: false, error: 'Content must be under 3000 characters.' };
  }

  return { valid: true };
}
