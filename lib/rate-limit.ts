interface RateEntry {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000; // 15 minutes lock after 5 failures

const attemptsStore = new Map<string, RateEntry>();

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = attemptsStore.get(ip);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
    };
  }

  if (now - entry.firstFailureAt > WINDOW_MS) {
    attemptsStore.delete(ip);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const existing = attemptsStore.get(ip);

  if (!existing || now - existing.firstFailureAt > WINDOW_MS) {
    attemptsStore.set(ip, {
      failures: 1,
      firstFailureAt: now,
      lockedUntil: 0,
    });
    return;
  }

  const nextFailures = existing.failures + 1;
  attemptsStore.set(ip, {
    failures: nextFailures,
    firstFailureAt: existing.firstFailureAt,
    lockedUntil: nextFailures >= MAX_FAILURES ? now + LOCK_MS : 0,
  });
}

export function resetLoginFailures(ip: string): void {
  attemptsStore.delete(ip);
}
