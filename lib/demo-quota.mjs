const windowMs = 60 * 60 * 1000;
let resetAt = Date.now() + windowMs;
let used = 0;

export class DemoQuotaExceeded extends Error {
 constructor(retryAfter) {
  super('Demo AI quota reached');
  this.retryAfter = retryAfter;
 }
}

export function takeModelSlot() {
 const setting = process.env.DEMO_AI_MAX_CALLS_PER_HOUR ?? '20';
 const limit = /^\d+$/.test(setting) && Number.isSafeInteger(Number(setting)) ? Number(setting) : 0;
 const now = Date.now();
 if (now >= resetAt) {
  resetAt = now + windowMs;
  used = 0;
 }
 if (used >= limit) throw new DemoQuotaExceeded(Math.ceil((resetAt - now) / 1000));
 used++;
}
