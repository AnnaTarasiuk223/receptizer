export interface PasswordCheck {
  id: string;
  label: string;
  ok: boolean;
}

export function checkPassword(password: string, email = ''): PasswordCheck[] {
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  return [
    { id: 'len', label: 'Щонайменше 8 символів', ok: password.length >= 8 },
    { id: 'lower', label: 'Мала літера', ok: /\p{Ll}/u.test(password) },
    { id: 'upper', label: 'Велика літера', ok: /\p{Lu}/u.test(password) },
    { id: 'digit', label: 'Цифра', ok: /\d/.test(password) },
    { id: 'special', label: 'Спеціальний символ (! ? # $ % &)', ok: /[^\p{L}\d]/u.test(password) },
    {
      id: 'email',
      label: 'Без частини вашої пошти',
      ok: !(local.length >= 4 && password.toLowerCase().includes(local)),
    },
  ];
}

export function isPasswordStrong(password: string, email = ''): boolean {
  return checkPassword(password, email).every((c) => c.ok);
}
