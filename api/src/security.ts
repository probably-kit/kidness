import type { Request, RequestHandler } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { ApiError } from './errors.js';

export const noStore: RequestHandler = (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
};

export function requireCsrf(request: Request, origin: string, expected?: string): void {
  const submitted = request.get('x-csrf-token') ?? '';
  if (request.get('origin') !== origin || !expected || submitted.length !== expected.length) {
    throw new ApiError(403, 'CSRF');
  }
  const actualBytes = Buffer.from(submitted);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    throw new ApiError(403, 'CSRF');
  }
}

export function isMutation(request: Request): boolean {
  return !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
}

const windowMs = 15 * 60_000;
const maxAttempts = 5;

type Bucket = { attempts: number; expiresAt: number };

export function createLoginLimiter() {
  const buckets = new Map<string, Bucket>();
  let nextSweep = 0;

  return {
    reserve(ip: string, account: string) {
      const now = Date.now();
      if (now >= nextSweep) {
        for (const [key, bucket] of buckets) if (bucket.expiresAt <= now) buckets.delete(key);
        nextSweep = now + 60_000;
      }

      const keys = [`ip:${ip}`, `account:${account}`];
      const current = keys.map((key) => {
        const bucket = buckets.get(key);
        return bucket && bucket.expiresAt > now ? bucket : { attempts: 0, expiresAt: now + windowMs };
      });
      const blocked = current.filter((bucket) => bucket.attempts >= maxAttempts);
      if (blocked.length) {
        return { retryAfter: Math.ceil((Math.max(...blocked.map((bucket) => bucket.expiresAt)) - now) / 1000) };
      }

      current.forEach((bucket, index) => {
        const key = keys[index];
        if (key !== undefined) buckets.set(key, bucket);
        bucket.attempts++;
      });
      return {
        release() {
          current.forEach((bucket, index) => {
            const key = keys[index];
            if (key !== undefined && --bucket.attempts === 0 && buckets.get(key) === bucket) buckets.delete(key);
          });
        },
      };
    },
  };
}
