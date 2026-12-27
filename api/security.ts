import { BadRequestException, ForbiddenException, HttpException, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';

const derive = promisify(scrypt);
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const token = () => randomBytes(32).toString('base64url');
export const sessionCookie = process.env.NODE_ENV === 'production' ? '__Host-grain_session' : 'grain_session';
export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };

export async function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + ((await derive(password, salt, 64)) as Buffer).toString('hex');
}

export async function checkPassword(password: string, stored?: string) {
  const [salt, expected] = (stored ?? ('0'.repeat(32) + ':' + '0'.repeat(128))).split(':');
  const computed = (await hashPassword(password, salt)).split(':')[1];
  return timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(expected, 'hex')) && !!stored;
}

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException(result.error.issues[0]?.message ?? 'Invalid request.');
  return result.data;
}

export function signatureMatches(secret: string, data: string | Buffer, supplied: string) {
  if (!/^[a-fA-F0-9]{64}$/.test(supplied)) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(data).digest(), Buffer.from(supplied, 'hex'));
}

function kycKey() {
  const key = Buffer.from(process.env.KYC_ENCRYPTION_KEY ?? '', 'base64');
  if (key.length !== 32) throw new ServiceUnavailableException('Identity document processing is unavailable.');
  return key;
}

export function encryptKyc(data: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', kycKey(), iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
}

export function validatedKyc(contentType: 'image/jpeg' | 'image/png' | 'application/pdf', value: string) {
  const bytes = Buffer.from(value, 'base64');
  const signatures = { 'image/jpeg': 'ffd8ff', 'image/png': '89504e470d0a1a0a', 'application/pdf': '255044462d' };
  if (bytes.length > 2 * 1024 * 1024 || !bytes.subarray(0, 8).toString('hex').startsWith(signatures[contentType])) {
    throw new BadRequestException('Upload a valid JPEG, PNG or PDF under 2 MB.');
  }
  return encryptKyc(bytes);
}

export function decryptKyc(ciphertext: Uint8Array) {
  const bytes = Buffer.from(ciphertext);
  const decipher = createDecipheriv('aes-256-gcm', kycKey(), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
}

export function requireSameOrigin(origin: string | undefined, marker: string | undefined) {
  const allowed = process.env.APP_ORIGIN ?? 'http://localhost:3000';
  if (origin !== allowed || marker !== '1') throw new ForbiddenException('Request origin is not allowed.');
}

const attempts = new Map<string, { count: number; expires: number }>();
export function rateLimit(key: string, limit: number, windowMs = 60_000) {
  const now = Date.now();
  if (attempts.size >= 10_000) {
    for (const [existing, entry] of attempts) if (entry.expires <= now) attempts.delete(existing);
    if (attempts.size >= 10_000 && !attempts.has(key)) throw new HttpException('Try again in a minute.', 429);
  }
  const current = attempts.get(key);
  if (!current || current.expires <= now) {
    attempts.set(key, { count: 1, expires: now + windowMs });
    return;
  }
  if (++current.count > limit) throw new HttpException('Too many requests. Try again shortly.', 429);
}
