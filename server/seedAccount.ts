import { hashPassword, verifyPassword } from './auth.ts';
import { store } from './store.ts';

/**
 * Головний адміністратор («сід»).
 * Дані для входу беруться ТІЛЬКИ з .env (SEED_EMAIL, SEED_PASSWORD, необов'язково SEED_NAME).
 * Цього акаунта неможливо створити через реєстрацію, його не видно в жодних списках,
 * а пароль неможливо скинути через пошту — змінити його можна лише в .env.
 */
export async function ensureSeedAccount(): Promise<string | null> {
  const email = process.env.SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_PASSWORD?.trim();
  const name = process.env.SEED_NAME?.trim() || 'Адміністратор';

  // Прибираємо «зайвих» суперадмінів (на випадок зміни SEED_EMAIL).
  for (const u of await store.listUsers()) {
    if (u.role === 'superadmin' && u.email !== email) {
      await store.setUserRole(u.id, 'user');
    }
  }

  if (!email || !password) {
    console.warn(
      '[seed] SEED_EMAIL / SEED_PASSWORD не задано в .env — головного адміністратора не створено.'
    );
    return null;
  }
  if (password.length < 8) {
    console.warn('[seed] SEED_PASSWORD закороткий (мінімум 8 символів) — головного адміністратора не створено.');
    return null;
  }

  const existing = await store.findUserByEmail(email);
  if (!existing) {
    const { hash, salt } = hashPassword(password);
    await store.createUser({
      email,
      passwordHash: hash,
      passwordSalt: salt,
      name,
      role: 'superadmin',
    });
    console.log('[seed] Головного адміністратора створено.');
    return email;
  }

  if (existing.role !== 'superadmin') await store.setUserRole(existing.id, 'superadmin');
  if (existing.blocked) await store.setUserBlocked(existing.id, false);
  if (!verifyPassword(password, existing.passwordHash, existing.passwordSalt)) {
    const { hash, salt } = hashPassword(password);
    await store.updateUserPassword(existing.id, hash, salt);
    console.log('[seed] Пароль головного адміністратора оновлено з .env.');
  }
  return email;
}
