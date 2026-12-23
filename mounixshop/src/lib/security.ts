
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { env } from "./env";

/** AES-256-GCM encryption for delivery data at rest. */
function key(): Buffer {
  if (env.deliveryKey) {
    const buf = Buffer.from(env.deliveryKey, "base64");
    if (buf.length === 32) return buf;
  }
  // Demo fallback key (documented in README): production MUST set DELIVERY_ENCRYPTION_KEY.
  return Buffer.alloc(32, 7);
}
export function encryptDelivery(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv.toString("base64"), cipher.getAuthTag().toString("base64"), enc.toString("base64")].join(".");
}
export function decryptDelivery(payload: string): string {
  const [iv, tag, data] = payload.split(".").map((s) => Buffer.from(s, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

/** HMAC webhook signature check (constant-time). */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!env.webhookSecret || !signature) return false;
  const expected = createHmac("sha256", env.webhookSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected); const b = Buffer.from(signature.replace(/^sha256=/, ""));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Simple in-memory rate limiter (per instance; use Upstash/Redis at scale). */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(keyName: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(keyName);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(keyName, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}
export function clientKey(req: Request, scope: string): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${scope}:${ip}`;
}
