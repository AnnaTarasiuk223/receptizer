import { estimateCostPerServing } from './pricing.ts';
import type { DietType, MealType, Recipe } from './types.ts';

export type RecipeInput = Omit<Recipe, 'id' | 'createdAt' | 'authorId' | 'authorName'>;

const VALID_DIETS: DietType[] = [
  'standard',
  'vegetarian',
  'vegan',
  'keto',
  'gluten_free',
  'lactose_free',
  'mediterranean',
];

const VALID_MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'];

/** Межі полів (узгоджені з типами колонок у database/schema.sql). */
export const RECIPE_LIMITS = {
  descriptionMax: 2000,
  ingredientsMax: 40,
  ingredientNameMax: 100,
  unitMax: 20,
  quantityMax: 100000, // NUMERIC(8,2)
  stepsMax: 30,
  stepMax: 1000,
  allergensMax: 20,
  allergenMax: 40,
  macroMax: 1000, // NUMERIC(6,1), г на порцію
  costMax: 100000, // NUMERIC(8,2), грн
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function numOr(value: unknown, fallback: number): number {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const VALID_UPLOAD_URL = /^\/uploads\/[A-Za-z0-9-]+\.(png|jpg|webp)$/;
const VALID_SEED_PHOTO_URL = /^\/recipe-photos\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;

/**
 * Спільна перевірка даних рецепта для створення (POST /api/recipes),
 * редагування автором (PUT /api/recipes/:id) та редагування адміністратором (PUT /api/admin/recipes/:id).
 */
export function parseRecipeInput(body: any): { error: string } | { data: RecipeInput } {
  body = body ?? {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';

  if (body.mealType !== undefined && !VALID_MEAL_TYPES.includes(body.mealType)) {
    return { error: 'Некоректний тип прийому їжі.' };
  }
  const mealType: MealType = VALID_MEAL_TYPES.includes(body.mealType) ? body.mealType : 'lunch';

  if (title.length < 3 || title.length > 160) {
    return { error: 'Назва рецепта має містити від 3 до 160 символів.' };
  }
  if (description.length < 10) {
    return { error: 'Додайте короткий опис страви (мінімум 10 символів).' };
  }
  if (description.length > RECIPE_LIMITS.descriptionMax) {
    return { error: `Опис задовгий: максимум ${RECIPE_LIMITS.descriptionMax} символів.` };
  }
  if (Array.isArray(body.ingredients) && body.ingredients.length > RECIPE_LIMITS.ingredientsMax) {
    return { error: `Забагато інгредієнтів: максимум ${RECIPE_LIMITS.ingredientsMax}.` };
  }
  if (Array.isArray(body.steps) && body.steps.length > RECIPE_LIMITS.stepsMax) {
    return { error: `Забагато кроків: максимум ${RECIPE_LIMITS.stepsMax}.` };
  }
  if (Array.isArray(body.allergens) && body.allergens.length > RECIPE_LIMITS.allergensMax) {
    return { error: `Забагато алергенів: максимум ${RECIPE_LIMITS.allergensMax}.` };
  }

  const ingredients = Array.isArray(body.ingredients)
    ? body.ingredients
        .filter(
          (i: any) =>
            i &&
            typeof i.name === 'string' &&
            i.name.trim().length > 0 &&
            Number(i.quantity) > 0 &&
            typeof i.unit === 'string'
        )
        .map((i: any) => ({
          name: i.name.trim(),
          quantity: Math.round(Number(i.quantity) * 100) / 100,
          unit: i.unit.trim() || 'г',
        }))
    : [];
  if (ingredients.length === 0) {
    return { error: 'Додайте хоча б один інгредієнт з кількістю.' };
  }
  for (const ing of ingredients) {
    if (ing.name.length > RECIPE_LIMITS.ingredientNameMax) {
      return { error: `Назва інгредієнта задовга: максимум ${RECIPE_LIMITS.ingredientNameMax} символів.` };
    }
    if (ing.unit.length > RECIPE_LIMITS.unitMax) {
      return { error: `Одиниця виміру задовга: максимум ${RECIPE_LIMITS.unitMax} символів.` };
    }
    if (!Number.isFinite(ing.quantity) || ing.quantity <= 0 || ing.quantity > RECIPE_LIMITS.quantityMax) {
      return { error: `Кількість інгредієнта «${ing.name}» має бути від 0,01 до ${RECIPE_LIMITS.quantityMax}.` };
    }
  }

  const steps: string[] = Array.isArray(body.steps)
    ? body.steps
        .filter((s: unknown): s is string => typeof s === 'string')
        .map((s: string) => s.trim())
        .filter(Boolean)
    : [];
  if (steps.length === 0) {
    return { error: 'Додайте хоча б один крок приготування.' };
  }
  if (steps.some((st) => st.length > RECIPE_LIMITS.stepMax)) {
    return { error: `Крок приготування задовгий: максимум ${RECIPE_LIMITS.stepMax} символів.` };
  }

  const diets: DietType[] = Array.isArray(body.diets)
    ? body.diets.filter((d: any): d is DietType => VALID_DIETS.includes(d))
    : ['standard'];

  const allergens: string[] = Array.isArray(body.allergens)
    ? body.allergens
        .filter((a: unknown): a is string => typeof a === 'string')
        .map((a: string) => a.trim().toLowerCase().slice(0, RECIPE_LIMITS.allergenMax))
        .filter(Boolean)
    : [];

  const rawImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const imageUrl =
    VALID_UPLOAD_URL.test(rawImageUrl) || VALID_SEED_PHOTO_URL.test(rawImageUrl)
      ? rawImageUrl
      : '';

  const servings = Math.round(clamp(numOr(body.servings, 2), 1, 12));

  return {
    data: {
      title,
      description,
      imageUrl,
      mealType,
      prepTimeMinutes: Math.round(clamp(numOr(body.prepTimeMinutes, 20), 5, 300)),
      servings,
      calories: Math.round(clamp(numOr(body.calories, 380), 0, 2500)),
      proteinG: Math.round(clamp(numOr(body.proteinG, 20), 0, RECIPE_LIMITS.macroMax) * 10) / 10,
      fatG: Math.round(clamp(numOr(body.fatG, 14), 0, RECIPE_LIMITS.macroMax) * 10) / 10,
      carbsG: Math.round(clamp(numOr(body.carbsG, 35), 0, RECIPE_LIMITS.macroMax) * 10) / 10,
      // Вартість завжди рахується за продуктами (ціни — server/pricing.ts), ручне значення не приймаємо.
      estimatedCostUah: clamp(estimateCostPerServing(ingredients, servings), 1, RECIPE_LIMITS.costMax),
      diets: diets.length > 0 ? diets : ['standard'],
      allergens,
      ingredients,
      steps,
      isPublished: body.isPublished === true,
    },
  };
}
