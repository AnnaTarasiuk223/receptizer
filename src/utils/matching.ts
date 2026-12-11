const TOKEN_RE = /[\p{L}\p{N}]+/gu;

const LONG_ENDINGS = [
  'ами',
  'ями',
  'ого',
  'ому',
  'ою',
  'єю',
  'ею',
  'ом',
  'ем',
  'ам',
  'ям',
  'ах',
  'ях',
  'ів',
  'їв',
  'ий',
  'ій',
  'ої',
  'их',
  'іх',
];

const SHORT_ENDINGS = ['а', 'я', 'у', 'ю', 'е', 'є', 'и', 'і', 'ї', 'о'];

const IRREGULAR_STEMS: Record<string, string> = {
  яєць: 'яйц',
  яйце: 'яйц',
  яйця: 'яйц',
  яйцем: 'яйц',
  яйцю: 'яйц',
  руккола: 'рукол',
  рукколи: 'рукол',
};

/**
 * Спрощене зведення українського слова до основи для порівняння назв продуктів та алергенів.
 * Запобігає хибним збігам на кшталт «сир» ↔ «сироп» чи «рис» ↔ «барбарис»,
 * але зберігає збіги між формами числа й відмінків («яйце» ↔ «яйця», «огірок» ↔ «огірки»).
 */
export function stemWord(raw: string): string {
  const clean = raw.toLowerCase().replace(/[’'`ʼ]/g, '').trim();
  if (!clean) return '';
  if (IRREGULAR_STEMS[clean]) return IRREGULAR_STEMS[clean];

  let word = clean;
  for (const ending of LONG_ENDINGS) {
    if (word.endsWith(ending) && word.length - ending.length >= 3) {
      word = word.slice(0, -ending.length);
      break;
    }
  }
  if (word === clean) {
    for (const ending of SHORT_ENDINGS) {
      if (word.endsWith(ending) && word.length - ending.length >= 3) {
        word = word.slice(0, -ending.length);
        break;
      }
    }
  }

  // Чергування «огірок / огірки», «кабачок / кабачки».
  if (word.endsWith('ок') && word.length >= 5) {
    word = `${word.slice(0, -2)}к`;
  }
  return word;
}

export function tokenizeIngredient(text: string): string[] {
  const matches = text.toLowerCase().match(TOKEN_RE);
  if (!matches) return [];
  return matches.map(stemWord).filter(Boolean);
}

/**
 * Перевіряє, чи збігається інгредієнт/алерген із позицією зі списку користувача
 * (усі слова коротшого виразу присутні серед слів іншого).
 */
export function ingredientsMatch(a: string, b: string): boolean {
  const tokensA = tokenizeIngredient(a);
  const tokensB = tokenizeIngredient(b);
  if (tokensA.length === 0 || tokensB.length === 0) return false;
  return (
    tokensB.every((tb) => tokensA.includes(tb)) ||
    tokensA.every((ta) => tokensB.includes(ta))
  );
}
