import { Router } from 'express';
import {
  blockedMessage,
  clearSessionCookie,
  extractSessionToken,
  hashPassword,
  requireAuth,
  revokeAuthToken,
  setSessionCookie,
  signAuthToken,
  verifyPassword,
  type AuthRequest,
} from '../auth.ts';
import { validatePasswordStrength } from '../passwordPolicy.ts';
import { buildResetCodeMail, isDevMailFallback, sendMail } from '../mailer.ts';
import {
  CODE_LENGTH,
  consumeToken,
  invalidateCode,
  isForgotRateLimited,
  isVerifyRateLimited,
  issueCode,
  reissueToken,
  verifyCode,
} from '../passwordReset.ts';
import { createLimiter } from '../rateLimit.ts';
import { store } from '../store.ts';
import type { PublicUser } from '../types.ts';

const router = Router();

/** Захист від підбору пароля: невдалі входи рахуються окремо для IP та для пошти. */
const loginFailsByIp = createLimiter(30, 15 * 60 * 1000);
// Невдалі спроби для пари «пошта + IP»: зловмисник зі своєї адреси не може
// заблокувати вхід справжньому власнику пошти, який заходить з іншої мережі.
const loginFailsByEmailIp = createLimiter(8, 15 * 60 * 1000);
// Загальний, значно вищий ліміт на пошту — гальмує розподілений підбір з багатьох IP.
const loginFailsByEmail = createLimiter(100, 15 * 60 * 1000);
const registerByIp = createLimiter(10, 60 * 60 * 1000);

// Хеш для «холостої» перевірки, коли користувача не існує: відповідь приходить за той самий час.
const DUMMY = hashPassword('dummy-password-for-timing');

function toPublicUser(u: { id: number; email: string; name: string; role: 'user' | 'admin' | 'superadmin' }): PublicUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
  };
}

router.post('/register', async (req, res) => {
  try {
    const ip = req.ip || 'unknown';
    if (registerByIp.isLimited(ip)) {
      res.status(429).json({ error: 'Забагато реєстрацій з вашої мережі. Спробуйте пізніше.' });
      return;
    }
    const { email, password, name } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
      res.status(400).json({ error: 'Будь ласка, заповніть ім’я, email та пароль.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanEmail.includes('@') || cleanEmail.length < 5) {
      res.status(400).json({ error: 'Вкажіть коректну електронну пошту.' });
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Ім’я повинно містити від 2 до 80 символів.' });
      return;
    }
    const weak = validatePasswordStrength(password, cleanEmail);
    if (weak) {
      res.status(400).json({ error: weak });
      return;
    }

    if (registerByIp.hit(ip)) {
      res.status(429).json({ error: 'Забагато реєстрацій з вашої мережі. Спробуйте пізніше.' });
      return;
    }

    const existing = await store.findUserByEmail(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'Користувач з таким email вже зареєстрований.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const created = await store.createUser({
      email: cleanEmail,
      passwordHash: hash,
      passwordSalt: salt,
      name: cleanName,
      role: 'user',
    });

    const publicUser = toPublicUser(created);
    const token = signAuthToken(publicUser, created.sessionVersion ?? 0);
    const profile = await store.getProfile(created.id);

    // Токен передається лише в httpOnly-cookie — JavaScript сторінки його не бачить.
    setSessionCookie(req, res, token);
    res.status(201).json({ user: publicUser, profile });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Не вдалося завершити реєстрацію.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Вкажіть email та пароль.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const ip = req.ip || 'unknown';
    const emailIpKey = `${cleanEmail}|${ip}`;
    if (
      loginFailsByIp.isLimited(ip) ||
      loginFailsByEmailIp.isLimited(emailIpKey) ||
      loginFailsByEmail.isLimited(cleanEmail)
    ) {
      res.status(429).json({ error: 'Забагато невдалих спроб входу. Спробуйте через 15 хвилин.' });
      return;
    }

    const user = await store.findUserByEmail(cleanEmail);
    const passwordOk = user
      ? verifyPassword(password, user.passwordHash, user.passwordSalt)
      : verifyPassword(password, DUMMY.hash, DUMMY.salt) && false;
    if (!user || !passwordOk) {
      loginFailsByIp.hit(ip);
      loginFailsByEmailIp.hit(emailIpKey);
      loginFailsByEmail.hit(cleanEmail);
      res.status(401).json({ error: 'Невірний email або пароль.' });
      return;
    }
    loginFailsByEmailIp.reset(emailIpKey);
    if (user.blocked) {
      res.status(403).json({ error: blockedMessage(user.blockReason), blocked: true });
      return;
    }

    const publicUser = toPublicUser(user);
    const token = signAuthToken(publicUser, user.sessionVersion ?? 0);
    const profile = await store.getProfile(user.id);

    setSessionCookie(req, res, token);
    res.json({ user: publicUser, profile });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Не вдалося виконати вхід.' });
  }
});

router.post('/logout', async (req, res) => {
  // Відкликаємо токен на сервері: скопійована cookie після виходу вже не спрацює.
  const token = extractSessionToken(req);
  if (token) await revokeAuthToken(token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.post('/logout-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    await store.invalidateUserSessions(req.authUser!.id);
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    console.error('Logout all error:', err);
    res.status(500).json({ error: 'Не вдалося завершити всі сесії.' });
  }
});

router.post('/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.authUser!.role === 'superadmin') {
      res.status(403).json({ error: 'Пароль головного адміністратора змінюється лише в .env.' });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Вкажіть поточний і новий пароль.' });
      return;
    }
    const user = await store.findUserById(req.authUser!.id);
    if (!user) {
      res.status(401).json({ error: 'Користувача не знайдено.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Невірний поточний пароль.' });
      return;
    }
    const weak = validatePasswordStrength(newPassword, user.email);
    if (weak) {
      res.status(400).json({ error: weak });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: 'Новий пароль має відрізнятися від поточного.' });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    await store.updateUserPassword(user.id, hash, salt);
    const updated = await store.findUserById(user.id);
    const publicUser = toPublicUser(updated ?? user);
    const token = signAuthToken(publicUser, updated?.sessionVersion ?? (user.sessionVersion ?? 0) + 1);
    setSessionCookie(req, res, token);
    res.json({ ok: true });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Не вдалося змінити пароль.' });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const publicUser = req.authUser!;
    const profile = await store.getProfile(publicUser.id);
    res.json({ user: publicUser, profile });
  } catch (err) {
    console.error('Fetch me error:', err);
    res.status(500).json({ error: 'Помилка завантаження профілю.' });
  }
});

/* ---------- Відновлення пароля (6-значний код на пошту) ---------- */

/**
 * Відповідь однакова для будь-якої пошти: сторонній не дізнається, чи зареєстрована вона,
 * чи заблоковано акаунт і з якої причини.
 */
function forgotReply() {
  return {
    ok: true,
    message: `Якщо акаунт із цією поштою існує, ми надіслали на неї ${CODE_LENGTH}-значний код.`,
    // 'console' лише в режимі розробки без SMTP; у робочому режимі завжди 'email'.
    delivery: isDevMailFallback() ? 'console' : 'email',
  };
}

router.post('/forgot-password', async (req, res) => {
  try {
    if (isForgotRateLimited(req.ip || 'unknown')) {
      res.status(429).json({ error: 'Забагато спроб. Спробуйте за кілька хвилин.' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Вкажіть коректну електронну пошту.' });
      return;
    }

    // Не надсилаємо код на незареєстровану пошту, головному адміністратору або заблокованим
    // користувачам — але відповідаємо так само, як і при успіху.
    const user = await store.findUserByEmail(email);
    if (!user || user.role === 'superadmin' || user.blocked) {
      res.json(forgotReply());
      return;
    }

    // null — ще діє хвилинна перерва або вичерпано ліміт кодів на годину.
    const code = issueCode(email);
    if (!code) {
      res.json(forgotReply());
      return;
    }

    // Надсилання у фоні, щоб час відповіді не відрізнявся для існуючих і неіснуючих адрес.
    void sendMail({ to: email, ...buildResetCodeMail(code) }).catch((mailErr) => {
      invalidateCode(email);
      console.error('Не вдалося надіслати лист із кодом:', mailErr);
    });

    res.json(forgotReply());
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Не вдалося обробити запит.' });
  }
});

router.post('/verify-reset-code', async (req, res) => {
  try {
    if (isVerifyRateLimited(req.ip || 'unknown')) {
      res.status(429).json({ error: 'Забагато спроб. Спробуйте за кілька хвилин.' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!email || !new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code)) {
      res.status(400).json({ error: `Введіть ${CODE_LENGTH}-значний код.` });
      return;
    }
    const resetToken = verifyCode(email, code);
    if (!resetToken) {
      res.status(400).json({ error: 'Невірний або прострочений код.' });
      return;
    }
    res.json({ resetToken });
  } catch (err) {
    console.error('Verify code error:', err);
    res.status(500).json({ error: 'Не вдалося перевірити код.' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body ?? {};
    if (typeof resetToken !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }
    const email = consumeToken(resetToken);
    if (!email) {
      res.status(400).json({ error: 'Сесія відновлення завершилась. Запросіть новий код.' });
      return;
    }
    const user = await store.findUserByEmail(email);
    if (!user || user.role === 'superadmin' || user.blocked) {
      res.status(400).json({ error: 'Не вдалося змінити пароль.' });
      return;
    }
    const weak = validatePasswordStrength(newPassword, email);
    if (weak) {
      // Токен уже витрачено — видаємо новий, щоб користувач міг виправити пароль без повторного коду.
      res.status(400).json({ error: weak, resetToken: reissueToken(email) });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    // Зміна пароля збільшує версію сесій: усі раніше видані сесії (зокрема вкрадені) стають недійсними.
    await store.updateUserPassword(user.id, hash, salt);
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Не вдалося змінити пароль.' });
  }
});

export default router;
