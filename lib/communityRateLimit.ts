const rateLimitMap = new Map<string, number[]>();

export function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const windowMs = 600000; // 10 minutes

  if (!rateLimitMap.has(userId)) {
    rateLimitMap.set(userId, []);
  }

  const timestamps = rateLimitMap.get(userId)!;
  
  // Filter out timestamps older than 10 minutes
  const recentTimestamps = timestamps.filter(ts => now - ts < windowMs);
  
  if (recentTimestamps.length >= 5) {
    rateLimitMap.set(userId, recentTimestamps);
    return true;
  }

  recentTimestamps.push(now);
  rateLimitMap.set(userId, recentTimestamps);
  
  return false;
}
