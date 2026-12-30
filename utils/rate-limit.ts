export type RateLimitOptions = {
  windowMs?: number;
  max?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  retryAfterMs: number;
  limit: number;
  remaining: number;
};

const DEFAULT_WINDOW_MS = 60_000; // 1 minute
const DEFAULT_MAX_REQUESTS = 5;
const SWEEP_INTERVAL_MS = 60_000;
const MAX_TRACKED_KEYS = 10_000;

type MemoryEntry = {
  timestamps: number[];
  windowMs: number;
};

const requests = new Map<string, MemoryEntry>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < SWEEP_INTERVAL_MS && requests.size <= MAX_TRACKED_KEYS) return;
  lastSweep = now;
  for (const [key, entry] of requests) {
    const recent = entry.timestamps.filter((t) => now - t < entry.windowMs);
    if (recent.length === 0) requests.delete(key);
    else requests.set(key, { timestamps: recent, windowMs: entry.windowMs });
  }
}

function checkMemory(key: string, windowMs: number, max: number, now: number): RateLimitResult {
  sweep(now);

  const recent = (requests.get(key)?.timestamps ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    const retryAfterMs = Math.max(0, recent[0] + windowMs - now);
    requests.delete(key);
    requests.set(key, { timestamps: recent, windowMs });
    return { allowed: false, retryAfterMs, limit: max, remaining: 0 };
  }

  recent.push(now);
  // Delete + set keeps the Map ordered by last use, so trimming evicts the oldest keys.
  requests.delete(key);
  requests.set(key, { timestamps: recent, windowMs });
  while (requests.size > MAX_TRACKED_KEYS) {
    const oldestKey = requests.keys().next().value;
    if (oldestKey === undefined) break;
    requests.delete(oldestKey);
  }

  return { allowed: true, retryAfterMs: 0, limit: max, remaining: Math.max(0, max - recent.length) };
}

const UPSTASH_SCRIPT = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
return {current, ttl}
`;

async function checkUpstash(
  url: string,
  token: string,
  key: string,
  windowMs: number,
  max: number,
): Promise<RateLimitResult | null> {
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/eval`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([UPSTASH_SCRIPT, "1", `cdps:ratelimit:${key}`, String(windowMs)]),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;

    const payload = await response.json() as { result?: [number, number] };
    const [count, ttl] = payload.result ?? [];
    if (typeof count !== "number") return null;

    if (count > max) {
      const retryAfterMs = typeof ttl === "number" && ttl > 0 ? ttl : windowMs;
      return { allowed: false, retryAfterMs, limit: max, remaining: 0 };
    }
    return { allowed: true, retryAfterMs: 0, limit: max, remaining: Math.max(0, max - count) };
  } catch {
    // Redis tidak tersedia: jatuh ke limiter in-memory agar request tidak diblokir.
    return null;
  }
}

/**
 * Fixed-window rate limiter. Memakai Upstash Redis REST bila
 * UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN diatur (berbagi antar
 * instance serverless); jika tidak, memakai Map in-memory yang dibatasi.
 */
export async function checkRateLimit(
  key: string,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const max = options.max ?? DEFAULT_MAX_REQUESTS;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    const remote = await checkUpstash(url, token, key, windowMs, max);
    if (remote) return remote;
  }

  return checkMemory(key, windowMs, max, Date.now());
}

export function retryAfterSeconds(retryAfterMs: number): number {
  return Math.max(1, Math.ceil(retryAfterMs / 1000));
}

function isValidIp(value: string): boolean {
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split(".").every((part) => Number(part) <= 255);
  }
  return value.includes(":") && value.length <= 45 && /^[0-9a-f:.]+$/i.test(value);
}

/**
 * Ambil IP klien dari header yang diisi platform/proxy tepercaya. Untuk
 * x-forwarded-for, ambil hop paling kanan (ditambahkan proxy terdekat) karena
 * entri paling kiri bisa dipalsukan klien.
 */
export function getClientIp(req: Request): string {
  const headers = req.headers;
  const trusted = [
    headers.get("x-vercel-forwarded-for")?.split(",")[0],
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
  ];
  for (const candidate of trusted) {
    const ip = candidate?.trim();
    if (ip && isValidIp(ip)) return ip;
  }

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      if (isValidIp(parts[i])) return parts[i];
    }
  }
  return "unknown";
}
