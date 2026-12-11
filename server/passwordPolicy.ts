const COMMON = new Set([
  'password', 'password1', 'qwerty123', 'qwertyuiop', '12345678', '123456789', '1234567890',
  'qwerty', 'admin123', 'letmein', 'iloveyou', 'welcome1', 'abc12345', 'password123',
  'p@ssw0rd', 'p@ssword1', 'пароль', 'пароль123', 'йцукен', 'qwerty1',
]);

export const PASSWORD_RULES_TEXT =
  'Пароль має містити щонайменше 8 символів, велику й малу літери, цифру та спеціальний символ.';

/** Повертає текст помилки або null, якщо пароль достатньо складний. */
export function validatePasswordStrength(password: string, email?: string): string | null {
  if (typeof password !== 'string' || password.length < 8) return 'Пароль закороткий: мінімум 8 символів.';
  if (password.length > 72) return 'Пароль задовгий: максимум 72 символи.';
  if (!/\p{Ll}/u.test(password)) return 'Додайте до пароля малу літеру.';
  if (!/\p{Lu}/u.test(password)) return 'Додайте до пароля велику літеру.';
  if (!/\d/.test(password)) return 'Додайте до пароля цифру.';
  if (!/[^\p{L}\d]/u.test(password)) return 'Додайте до пароля спеціальний символ (наприклад ! ? # $ % &).';
  if (COMMON.has(password.toLowerCase())) return 'Цей пароль надто поширений. Придумайте складніший.';
  const local = email?.split('@')[0]?.toLowerCase();
  if (local && local.length >= 4 && password.toLowerCase().includes(local)) {
    return 'Пароль не повинен містити частину вашої пошти.';
  }
  return null;
}
