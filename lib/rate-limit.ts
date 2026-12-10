type Entry = { count: number; resetAt: number };
const requests = new Map<string, Entry>();

export function rateLimit(key: string, max = 20, windowMs = 600_000) {
  const now = Date.now();
  const current = requests.get(key);
  if (!current || current.resetAt <= now) {
    requests.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: max - 1 };
  }
  if (current.count >= max) return { success: false, remaining: 0 };
  current.count += 1;
  return { success: true, remaining: max - current.count };
}
