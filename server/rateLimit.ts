/**
 * Простий ліміт запитів у пам'яті сервера («ковзне вікно»).
 * Старі записи регулярно прибираються, тож мапа не росте безкінечно.
 */
export interface Limiter {
  /** Чи вичерпано ліміт (без реєстрації нової спроби). */
  isLimited(key: string): boolean;
  /** Зареєструвати спробу. Повертає true, якщо після неї ліміт перевищено. */
  hit(key: string): boolean;
  /** Скинути лічильник (наприклад, після успішного входу). */
  reset(key: string): void;
}

const allLimiters: Array<() => void> = [];

export function createLimiter(max: number, windowMs: number): Limiter {
  const hits = new Map<string, number[]>();

  function fresh(key: string): number[] {
    const now = Date.now();
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length === 0) hits.delete(key);
    else hits.set(key, list);
    return list;
  }

  allLimiters.push(() => {
    for (const key of [...hits.keys()]) fresh(key);
  });

  return {
    isLimited(key) {
      return fresh(key).length >= max;
    },
    hit(key) {
      const list = fresh(key);
      list.push(Date.now());
      hits.set(key, list);
      return list.length > max;
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

// Раз на 5 хвилин прибираємо прострочені записи в усіх лімітах.
setInterval(() => {
  for (const sweep of allLimiters) sweep();
}, 5 * 60 * 1000).unref();
