/**
 * Українська форма слова після числа: 1 оцінка, 2 оцінки, 5 оцінок, 21 оцінка, 0 оцінок.
 * Дробові числа (0,5 порції) — завжди друга форма.
 */
export function pluralUk(n: number, forms: [one: string, few: string, many: string]): string {
  if (!Number.isInteger(n)) return forms[1];
  const abs = Math.abs(n);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}
