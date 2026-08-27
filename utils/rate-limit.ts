const requests = new Map<string, number[]>();

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 5;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const timestamps = requests.get(key) ?? [];
  const recent = timestamps.filter((t) => now - t < WINDOW_MS);
  requests.set(key, recent);

  if (recent.length >= MAX_REQUESTS) {
    const oldest = recent[0];
    return { allowed: false, retryAfterMs: oldest + WINDOW_MS - now };
  }

  recent.push(now);
  requests.set(key, recent);
  return { allowed: true, retryAfterMs: 0 };
}
