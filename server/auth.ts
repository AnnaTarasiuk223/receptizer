import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { store } from './store.ts';
import type { PublicUser, UserRole } from './types.ts';

// Use SESSION_SECRET from environment or an ephemeral random key in memory.
const SESSION_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

/**
 * Вміст токена сесії. Він підписаний, але не зашифрований (base64url), тому сюди
 * свідомо не кладемо ні пошту, ні ім'я, ні роль: лише id, строк дії та службові поля.
 * Актуальні дані користувача щоразу беруться з бази (resolveFreshUser).
 */
export interface TokenPayload {
  sub: number;
  exp: number;
  /** Версія сесій користувача: після зміни пароля всі старі токени стають недійсними. */
  ver: number;
  /** Унікальний ідентифікатор токена — для відкликання при виході. */
  jti: string;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthRequest extends Request {
  authUser?: PublicUser;
}

export function hashPassword(password: string, existingSalt?: string): {
  hash: string;
  salt: string;
} {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const { hash } = hashPassword(password, salt);
  const hashBuffer = Buffer.from(hash, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');
  if (hashBuffer.length !== storedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(hashBuffer, storedBuffer);
}

export function signAuthToken(user: PublicUser, sessionVersion = 0): string {
  const payload: TokenPayload = {
    sub: user.id,
    exp: Date.now() + SESSION_TTL_MS,
    ver: sessionVersion,
    jti: crypto.randomBytes(12).toString('base64url'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function decodeToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_KEY)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!parsed || typeof parsed.sub !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.jti && store.isTokenRevoked(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Відкликає токен (вихід з акаунта): навіть скопійована cookie більше не працює (зокрема після перезапуску сервера). */
export async function revokeAuthToken(token: string): Promise<void> {
  const parsed = decodeToken(token);
  if (parsed?.jti) await store.revokeToken(parsed.jti, parsed.exp);
}

export const SESSION_COOKIE = 'reciptizer_session';
const SESSION_MAX_AGE_MS = SESSION_TTL_MS;

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Сесія зберігається в httpOnly-cookie: сторінка перезавантажується, а користувач лишається в акаунті. */
export function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: SESSION_MAX_AGE_MS,
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

/** Сесія передається лише через httpOnly-cookie (токен не віддається в JavaScript сторінки). */
export function extractSessionToken(req: Request): string | null {
  return readCookie(req, SESSION_COOKIE);
}

/** Підтягує актуальні роль і статус блокування з бази — зміни діють одразу, без повторного входу. */
async function resolveFreshUser(
  token: string
): Promise<{ user: PublicUser; blocked: boolean; blockReason?: string } | null> {
  const verified = decodeToken(token);
  if (!verified) return null;
  const record = await store.findUserById(verified.sub);
  if (!record) return null;
  // Пароль змінено (або сесії скинуто) після видачі токена — сесія недійсна.
  if ((verified.ver ?? 0) !== (record.sessionVersion ?? 0)) return null;
  return {
    user: { id: record.id, email: record.email, name: record.name, role: record.role },
    blocked: Boolean(record.blocked),
    blockReason: record.blockReason,
  };
}

export function blockedMessage(reason?: string): string {
  return reason
    ? `Ваш акаунт заблоковано адміністратором. Причина: ${reason}`
    : 'Ваш акаунт заблоковано адміністратором.';
}

export function isStaffRole(role: UserRole | undefined): boolean {
  return role === 'admin' || role === 'superadmin';
}

export async function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractSessionToken(req);
  if (token) {
    try {
      const fresh = await resolveFreshUser(token);
      if (fresh && !fresh.blocked) req.authUser = fresh.user;
    } catch (err) {
      console.error('optionalAuth error:', err);
    }
  }
  next();
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Потрібна авторизація для виконання цієї дії.' });
    return;
  }
  try {
    const fresh = await resolveFreshUser(token);
    if (!fresh) {
      res.status(401).json({ error: 'Сесія недійсна або завершена. Увійдіть повторно.' });
      return;
    }
    if (fresh.blocked) {
      res.status(403).json({ error: blockedMessage(fresh.blockReason), blocked: true });
      return;
    }
    req.authUser = fresh.user;
    next();
  } catch (err) {
    console.error('requireAuth error:', err);
    res.status(500).json({ error: 'Не вдалося перевірити сесію.' });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Потрібна авторизація.' });
    return;
  }
  if (!isStaffRole(req.authUser.role)) {
    res.status(403).json({ error: 'Доступ дозволено лише адміністратору.' });
    return;
  }
  next();
}

/**
 * Лише головний адміністратор. Для всіх інших відповідаємо як для неіснуючого маршруту (404),
 * щоб звичайні користувачі й адміністратори не знали про існування цієї ролі.
 */
export function requireSuperadmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Потрібна авторизація.' });
    return;
  }
  if (req.authUser.role !== 'superadmin') {
    res.status(404).json({ error: 'Не знайдено.' });
    return;
  }
  next();
}
