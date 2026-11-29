import "server-only";

import type { Context } from "hono";

/**
 * Fixed-window, in-memory rate limiter.
 *
 * Deliberately simple: state lives in this process, which is correct for the current
 * single-container deployment. If the app is ever scaled to several instances, move the
 * counters to a shared store (Postgres or Redis) or each instance will allow its own quota.
 */
type Bucket = { count: number; resetAt: number };

const MAX_TRACKED_KEYS = 10_000;

export const createRateLimiter = ({ limit, windowMs }: { limit: number; windowMs: number }) => {
    const buckets = new Map<string, Bucket>();

    const sweep = (now: number) => {
        for (const [key, bucket] of buckets) {
            if (bucket.resetAt <= now) buckets.delete(key);
        }
    };

    const current = (key: string, now: number) => {
        const bucket = buckets.get(key);
        if (!bucket || bucket.resetAt <= now) return null;
        return bucket;
    };

    return {
        /** Seconds until the key may try again, or 0 if it is under the limit. */
        retryAfter(key: string): number {
            const now = Date.now();
            const bucket = current(key, now);
            if (!bucket || bucket.count < limit) return 0;
            return Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
        },
        /** Records one attempt against the key. */
        hit(key: string) {
            const now = Date.now();
            if (buckets.size >= MAX_TRACKED_KEYS) sweep(now);
            const bucket = current(key, now);
            if (bucket) bucket.count += 1;
            else buckets.set(key, { count: 1, resetAt: now + windowMs });
        },
        reset(key: string) {
            buckets.delete(key);
        },
    };
};

/**
 * Best-effort client IP. X-Forwarded-For is only trustworthy when a proxy you control sets it,
 * so IP limits are a coarse first line; per-account limits must not depend on it.
 */
export const getClientIp = (c: Context) =>
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || c.req.header("x-real-ip") || "unknown";

export const tooManyRequests = (c: Context, retryAfterSeconds: number) => {
    c.header("Retry-After", String(retryAfterSeconds));
    const minutes = Math.ceil(retryAfterSeconds / 60);
    return c.json(
        { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
        429
    );
};
