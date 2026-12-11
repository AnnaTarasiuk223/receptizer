import crypto from 'crypto';
import { createLimiter } from './rateLimit.ts';

export const CODE_LENGTH = 6;
const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

interface CodeEntry {
  codeHash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
  sentAt: number;
}
interface TokenEntry {
  email: string;
  expiresAt: number;
}

// Зберігається в пам'яті сервера: після перезапуску незавершені відновлення скасовуються.
const codes = new Map<string, CodeEntry>();
const tokens = new Map<string, TokenEntry>();

/** Запит коду: не більше 8 разів за 15 хвилин з однієї IP-адреси. */
const forgotByIp = createLimiter(8, 15 * 60 * 1000);
/** Перевірка коду: не більше 20 спроб за 15 хвилин з однієї IP-адреси. */
const verifyByIp = createLimiter(20, 15 * 60 * 1000);
/** Не більше 5 кодів на одну пошту за годину (захист від спаму та перебору). */
const codesPerEmail = createLimiter(5, 60 * 60 * 1000);

function sha(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function cleanup(): void {
  const now = Date.now();
  for (const [k, v] of codes) if (v.expiresAt < now) codes.delete(k);
  for (const [k, v] of tokens) if (v.expiresAt < now) tokens.delete(k);
}

setInterval(cleanup, 5 * 60 * 1000).unref();

export function isForgotRateLimited(ip: string): boolean {
  return forgotByIp.hit(ip);
}

export function isVerifyRateLimited(ip: string): boolean {
  return verifyByIp.hit(ip);
}

/**
 * Створює новий 6-значний код. Повертає null, якщо ще діє перерва між надсиланнями
 * або для цієї пошти вичерпано годинний ліміт кодів.
 */
export function issueCode(email: string): string | null {
  cleanup();
  const existing = codes.get(email);
  if (existing && Date.now() - existing.sentAt < RESEND_COOLDOWN_MS) return null;
  if (codesPerEmail.hit(email)) return null;

  const code = crypto.randomInt(0, 10 ** CODE_LENGTH).toString().padStart(CODE_LENGTH, '0');
  const salt = crypto.randomBytes(8).toString('hex');
  codes.set(email, {
    codeHash: sha(`${salt}:${email}:${code}`),
    salt,
    expiresAt: Date.now() + CODE_TTL_MS,
    attempts: 0,
    sentAt: Date.now(),
  });
  return code;
}

/** Видаляє активний код (наприклад, якщо не вдалося надіслати лист). */
export function invalidateCode(email: string): void {
  codes.delete(email);
}

/** Перевіряє код. Після 5 невдалих спроб код анулюється. Успіх повертає одноразовий токен. */
export function verifyCode(email: string, code: string): string | null {
  cleanup();
  const entry = codes.get(email);
  if (!entry) return null;

  entry.attempts += 1;
  const expected = Buffer.from(entry.codeHash, 'hex');
  const actual = Buffer.from(sha(`${entry.salt}:${email}:${code}`), 'hex');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    if (entry.attempts >= MAX_ATTEMPTS) codes.delete(email);
    return null;
  }

  codes.delete(email);
  const token = crypto.randomBytes(32).toString('hex');
  tokens.set(sha(token), { email, expiresAt: Date.now() + CODE_TTL_MS });
  return token;
}

/** Одноразово обмінює токен на email. */
export function consumeToken(token: string): string | null {
  cleanup();
  const key = sha(token);
  const entry = tokens.get(key);
  if (!entry) return null;
  tokens.delete(key);
  return entry.email;
}

/** Видає новий одноразовий токен для тієї ж пошти (коли новий пароль не пройшов перевірку складності). */
export function reissueToken(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  tokens.set(sha(token), { email, expiresAt: Date.now() + CODE_TTL_MS });
  return token;
}
