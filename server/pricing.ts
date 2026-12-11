/**
 * Орієнтовні роздрібні ціни в Україні (грн за кг або л; для штучних продуктів задано вагу штуки).
 *
 * Позначені «Держстат» — середні ціни за жовтень 2026 року (дані Держстату, які публікує
 * index.minfin.com.ua/ua/markets/product-prices/2026-10/). Решта — оцінка рівня цін у мережевих
 * супермаркетах наприкінці 2026 року. Це орієнтир для планування бюджету, а не точний прайс:
 * реальні ціни залежать від міста, магазину, бренду та сезону.
 */
interface PriceEntry {
  key: string; // фрагмент назви (нижній регістр)
  perKg: number;
  pieceGrams?: number;
  /** Власне правило збігу, якщо простого «містить фрагмент» недостатньо. */
  match?: (name: string) => boolean;
}

const PRICES: PriceEntry[] = [
  // М'ясо, риба, яйця
  { key: 'куряче філе', perKg: 220 }, // Держстат: 220,41
  { key: 'філе куряче', perKg: 220 },
  { key: 'курячі стегна', perKg: 165 },
  { key: 'фарш індички', perKg: 300 },
  { key: 'філе індички', perKg: 330 },
  { key: 'індичк', perKg: 310 },
  { key: 'курк', perKg: 165, match: (n) => n.includes('курк') && !n.includes('куркум') },
  { key: 'куркум', perKg: 650 },
  { key: 'курят', perKg: 165 },
  { key: 'яловичин', perKg: 392 }, // Держстат: 392,45
  { key: 'свинин', perKg: 234 }, // Держстат: 233,79
  { key: 'фарш', perKg: 210 },
  { key: 'лосось слабосолений', perKg: 1400 },
  { key: 'лосось', perKg: 1150 },
  { key: 'тунець', perKg: 520 },
  { key: 'хек', perKg: 260 },
  { key: 'риб', perKg: 279 }, // Держстат (риба морожена): 278,65
  { key: 'яйц', perKg: 100, pieceGrams: 58 }, // Держстат: 58,22 грн за десяток
  // Крупи, борошно, хліб
  { key: 'гречк', perKg: 88 }, // Держстат: 88,06
  { key: 'вівсян', perKg: 60 },
  { key: 'пластівці', perKg: 60 },
  { key: 'гранол', perKg: 320 },
  { key: 'рис басматі', perKg: 150 },
  { key: 'рис', perKg: 61 }, // Держстат: 60,60
  { key: 'кіноа', perKg: 350 },
  { key: 'булгур', perKg: 80 },
  { key: 'манн', perKg: 32 }, // Держстат: 32,32
  { key: 'пшон', perKg: 62 }, // Держстат: 61,57
  { key: 'спагеті', perKg: 80 },
  { key: 'макарон', perKg: 43 }, // Держстат: 42,81
  // «Паста» як макарони — лише коли це перше слово («паста», «паста фузилі») або «італійська паста»;
  // томатна, арахісова, каррі-паста тощо мають власні ціни або йдуть за типовою.
  { key: 'паста', perKg: 80, match: (n) => /^паста(\s|$)/.test(n) || n.includes('італійська паста') },
  { key: 'борошн', perKg: 24 }, // Держстат: 23,65
  { key: 'хлібці', perKg: 300, pieceGrams: 10 },
  { key: 'грінки', perKg: 220 },
  { key: 'цільнозерновий хліб', perKg: 110, pieceGrams: 40 },
  { key: 'хліб', perKg: 68, pieceGrams: 40 }, // Держстат: 68,47
  { key: 'лаваш', perKg: 120 },
  // Бобові
  { key: 'сочевиц', perKg: 90 },
  { key: 'нут', perKg: 100 },
  { key: 'квасол', perKg: 90 },
  { key: 'горох', perKg: 40 },
  // Овочі та зелень
  { key: 'картопл', perKg: 17, pieceGrams: 130 }, // Держстат: 17,15
  { key: 'морк', perKg: 18, pieceGrams: 110 }, // Держстат: 18,29
  { key: 'буряк', perKg: 17, pieceGrams: 200 }, // Держстат: 17,04
  { key: 'капуст', perKg: 21 }, // Держстат (білокачанна): 21,06
  { key: 'цибул', perKg: 20, pieceGrams: 100 }, // Держстат: 19,90
  { key: 'часник', perKg: 160, pieceGrams: 6 },
  { key: 'гарбуз', perKg: 25 },
  { key: 'кабач', perKg: 70, pieceGrams: 300 },
  { key: 'баклажан', perKg: 110, pieceGrams: 250 },
  { key: 'болгарський перець', perKg: 160, pieceGrams: 160 },
  { key: 'перець', perKg: 160, pieceGrams: 160 },
  { key: 'томати чері', perKg: 220, pieceGrams: 20 },
  { key: 'томат', perKg: 120, pieceGrams: 130 },
  { key: 'помідор', perKg: 120, pieceGrams: 130 },
  { key: 'огір', perKg: 110, pieceGrams: 120 },
  { key: 'броколі', perKg: 180 },
  { key: 'шпинат', perKg: 400 },
  { key: 'рукол', perKg: 500, match: (n) => n.includes('рукол') || n.includes('руккол') },
  { key: 'салат', perKg: 350 },
  { key: 'печериц', perKg: 120 },
  { key: 'гриб', perKg: 180 },
  { key: 'авокадо', perKg: 400, pieceGrams: 200 },
  { key: 'оливк', perKg: 420 },
  { key: 'кріп', perKg: 450 },
  { key: 'петрушк', perKg: 450 },
  { key: 'базилік', perKg: 800 },
  { key: 'м’ят', perKg: 800 },
  { key: "м'ят", perKg: 800 },
  { key: 'розмарин', perKg: 800 },
  { key: 'чебрець', perKg: 800 },
  { key: 'зелень', perKg: 450 },
  // Фрукти та ягоди
  { key: 'лимон', perKg: 110, pieceGrams: 120 },
  { key: 'яблук', perKg: 36, pieceGrams: 180 }, // Держстат: 35,61
  { key: 'банан', perKg: 70, pieceGrams: 140 },
  { key: 'апельсин', perKg: 75, pieceGrams: 220 },
  { key: 'ківі', perKg: 140, pieceGrams: 90 },
  { key: 'манго', perKg: 300, pieceGrams: 320 },
  { key: 'лохин', perKg: 700 },
  { key: 'чорниц', perKg: 650 },
  { key: 'малин', perKg: 700 },
  { key: 'полуниц', perKg: 400 },
  { key: 'ягод', perKg: 450 },
  { key: 'фінік', perKg: 250 },
  { key: 'родзинк', perKg: 230 },
  { key: 'ізюм', perKg: 230 },
  // Молочні продукти
  { key: 'грецький йогурт', perKg: 220 },
  { key: 'йогурт', perKg: 110 },
  { key: 'кефір', perKg: 55 },
  { key: 'кокосове молоко', perKg: 260 },
  { key: 'рослинне молоко', perKg: 120 },
  { key: 'молоко', perKg: 54 }, // Держстат: 53,99
  { key: 'вершки', perKg: 220 },
  { key: 'сметан', perKg: 154 }, // Держстат: 153,92
  { key: 'кисломолочний сир', perKg: 258 }, // Держстат (сири м'які жирні): 257,87
  { key: 'сир кисломолочний', perKg: 258 },
  { key: 'сир фета', perKg: 420 },
  { key: 'фета', perKg: 420 },
  { key: 'пармезан', perKg: 1100 },
  { key: 'моцарел', perKg: 450 },
  {
    key: 'сир',
    perKg: 420,
    match: (n) => /(?:^|[\s,()])сир(?:[ауі]|ом)?(?:$|[\s,()])/.test(n),
  },
  // Олії, солодке, бакалія
  { key: 'вершкове масло', perKg: 551 }, // Держстат: 110,26 грн за 200 г
  { key: 'масло вершкове', perKg: 551 },
  { key: 'оливкова олія', perKg: 600 },
  { key: 'кокосова олія', perKg: 500 },
  { key: 'олія', perKg: 102 }, // Держстат (соняшникова): 102,48 за л
  { key: 'арахісова паста', perKg: 300 },
  { key: 'тахіні', perKg: 600 },
  { key: 'волоські горіхи', perKg: 450 },
  { key: 'горіх', perKg: 450 },
  { key: 'мигдал', perKg: 600 },
  { key: 'гарбузове насіння', perKg: 350 },
  { key: 'кунжут', perKg: 250 },
  { key: 'чіа', perKg: 350 },
  { key: 'какао', perKg: 700 },
  { key: 'шоколад', perKg: 600 },
  { key: 'кленовий сироп', perKg: 1000 },
  {
    key: 'мед',
    perKg: 300,
    match: (n) => /(?:^|[\s,()])мед(?:[уі]|ом)?(?:$|[\s,()])/.test(n),
  },
  { key: 'цукор', perKg: 36 }, // Держстат: 35,68
  { key: 'тофу', perKg: 400 },
  { key: 'желатин', perKg: 700 },
  { key: 'томатна паста', perKg: 150 },
  { key: 'соєвий соус', perKg: 250 },
  { key: 'копчена паприка', perKg: 650 },
  { key: 'паприка', perKg: 650 },
  { key: 'кориця', perKg: 650 },
  { key: 'сіль', perKg: 15 },
  { key: 'вода', perKg: 0 },
];

// Довші ключі перевіряємо першими: «кокосове молоко» раніше за «молоко».
const SORTED = [...PRICES].sort((a, b) => b.key.length - a.key.length);

const DEFAULT_PER_KG = 200;
const DEFAULT_PIECE_GRAMS = 100;

export function estimateIngredientCost(name: string, quantity: number, unit: string): number {
  const lower = name.toLowerCase();
  const entry = SORTED.find((e) => (e.match ? e.match(lower) : lower.includes(e.key)));
  const perKg = entry ? entry.perKg : DEFAULT_PER_KG;
  const u = unit.toLowerCase().trim();

  let grams: number;
  if (u === 'кг' || u === 'л') grams = quantity * 1000;
  else if (u === 'г' || u === 'мл') grams = quantity;
  else if (u.startsWith('зубч')) grams = quantity * 5;
  else if (u.startsWith('ч.л') || u === 'ч. л.') grams = quantity * 5;
  else if (u.startsWith('ст.л') || u === 'ст. л.') grams = quantity * 15;
  else if (u.startsWith('дрібк') || u.startsWith('щіпк') || u === 'за смаком') grams = quantity * 1;
  else grams = quantity * (entry?.pieceGrams ?? DEFAULT_PIECE_GRAMS);

  return (grams / 1000) * perKg;
}

export interface RecipeCostBreakdown {
  /** Вартість усіх продуктів на рецепт (на всі порції), грн. */
  totalUah: number;
  /** Вартість однієї порції, грн. */
  perServingUah: number;
  /** Вартість кожного інгредієнта в тому порядку, як у рецепті, грн. */
  itemsUah: number[];
}

export function estimateRecipeCost(
  ingredients: Array<{ name: string; quantity: number; unit: string }>,
  servings: number
): RecipeCostBreakdown {
  const items = ingredients.map((ing) =>
    estimateIngredientCost(ing.name, Number(ing.quantity) || 0, ing.unit || 'г')
  );
  const total = items.reduce((sum, v) => sum + v, 0);
  const portions = Math.max(1, Number(servings) || 1);
  return {
    totalUah: Math.round(total),
    perServingUah: Math.max(1, Math.round(total / portions)),
    itemsUah: items.map((v) => Math.round(v * 10) / 10),
  };
}

/** Вартість однієї порції (у цьому форматі зберігається estimatedCostUah). */
export function estimateCostPerServing(
  ingredients: Array<{ name: string; quantity: number; unit: string }>,
  servings: number
): number {
  return estimateRecipeCost(ingredients, servings).perServingUah;
}
