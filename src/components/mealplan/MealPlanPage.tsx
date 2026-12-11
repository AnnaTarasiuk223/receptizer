import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { DayOfWeek, MealPlanEntry, MealType, Recipe, UserProfile } from '../../types';
import { ingredientsMatch } from '../../utils/matching';
import { DAY_LABELS, MEAL_TYPE_LABELS, formatCurrencyUah } from '../../utils/nutrition';
import { pluralUk } from '../../utils/plural';

/** Кількість для списку покупок: ціле для великих значень, до десятих — для малих. */
function formatQuantity(q: number): string {
  const rounded = q >= 10 ? Math.round(q) : Math.round(q * 10) / 10;
  return String(rounded).replace('.', ',');
}

interface MealPlanPageProps {
  entries: MealPlanEntry[];
  recipes: Recipe[];
  profile: UserProfile | null;
  pantryItems: string[];
  onRemoveEntry: (entryId: number) => Promise<void>;
  onSelectRecipe: (recipeId: number) => void;
  onBrowseRecipes: () => void;
}

const ORDERED_DAYS: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const ORDERED_SLOTS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'];

/** «Ще не додано страв на …» — знахідний відмінок. */
const SLOT_ACCUSATIVE: Record<MealType, string> = {
  breakfast: 'сніданок',
  lunch: 'обід',
  dinner: 'вечерю',
  snack: 'перекус',
  dessert: 'десерт',
};

export function MealPlanPage({
  entries,
  recipes,
  profile,
  pantryItems,
  onRemoveEntry,
  onSelectRecipe,
  onBrowseRecipes,
}: MealPlanPageProps) {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('monday');

  const recipeMap = new Map<number, Recipe>(recipes.map((r) => [r.id, r]));
  const dayEntries = entries.filter((e) => e.dayOfWeek === selectedDay);

  const totals = dayEntries.reduce(
    (acc, entry) => {
      const r = recipeMap.get(entry.recipeId);
      if (!r) return acc;
      const mult = entry.servings;
      acc.calories += r.calories * mult;
      acc.proteinG += r.proteinG * mult;
      acc.fatG += r.fatG * mult;
      acc.carbsG += r.carbsG * mult;
      acc.costUah += r.estimatedCostUah * mult;
      return acc;
    },
    { calories: 0, proteinG: 0, fatG: 0, carbsG: 0, costUah: 0 }
  );

  // Список покупок на день. Кількості в рецепті задано на всі його порції (recipe.servings),
  // а в раціоні — скільки порцій з'їсти, тому множимо на частку entry.servings / recipe.servings.
  // Однакові продукти з різних страв (з тією ж одиницею) додаються в один рядок.
  const normalizedPantry = pantryItems.map((p) => p.trim().toLowerCase()).filter(Boolean);
  const shopping = new Map<string, { name: string; unit: string; quantity: number }>();
  for (const entry of dayEntries) {
    const r = recipeMap.get(entry.recipeId);
    if (!r) continue;
    const portionShare = entry.servings / Math.max(1, r.servings);
    for (const ing of r.ingredients) {
      const lower = ing.name.trim().toLowerCase();
      const hasHome = normalizedPantry.some((p) => ingredientsMatch(ing.name, p));
      if (hasHome) continue;
      const key = `${lower}|${ing.unit.trim().toLowerCase()}`;
      const existing = shopping.get(key);
      if (existing) existing.quantity += ing.quantity * portionShare;
      else shopping.set(key, { name: ing.name.trim(), unit: ing.unit, quantity: ing.quantity * portionShare });
    }
  }
  const shoppingList = [...shopping.values()].sort((a, b) => a.name.localeCompare(b.name, 'uk'));

  const targetCal = profile?.plan.recommendedCalories || 2000;
  const rawCalPercent = Math.round((totals.calories / targetCal) * 100);
  const calBarWidth = Math.min(100, rawCalPercent);
  const isOverCalories = rawCalPercent > 115;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-zinc-900">Мій раціон</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Плануйте меню на кожен день і контролюйте добову норму калорій, БЖВ та бюджету.
          </p>
        </div>

        <button
          type="button"
          onClick={onBrowseRecipes}
          className="self-start whitespace-nowrap btn btn-primary"
        >
          Підібрати ще страви
        </button>
      </div>

      {/* Day selector */}
      <div className="flex flex-wrap gap-1 rounded-2xl border border-zinc-200 bg-paper p-1.5">
        {ORDERED_DAYS.map((day) => {
          const count = entries.filter((e) => e.dayOfWeek === day).length;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`flex-1 min-w-[100px] whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                selectedDay === day
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              {DAY_LABELS[day]}
              {count > 0 ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      {/* Daily Totals vs Target */}
      <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-zinc-900">
              Підсумок за {DAY_LABELS[selectedDay].toLowerCase()}
            </h2>
            {profile && (
              <p className="mt-0.5 text-xs text-zinc-500">
                Рекомендована норма: {profile.plan.recommendedCalories} ккал ·{' '}
                {profile.plan.recommendedMealsPerDay}{' '}
                {pluralUk(profile.plan.recommendedMealsPerDay, ['прийом', 'прийоми', 'прийомів'])} їжі
              </p>
            )}
          </div>
          <div
            className={`font-mono text-sm font-semibold tabular-nums ${
              isOverCalories ? 'text-amber-800' : 'text-zinc-900'
            }`}
          >
            {Math.round(totals.calories)} / {targetCal} ккал ({rawCalPercent}%)
          </div>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isOverCalories ? 'bg-amber-500' : 'bg-emerald-700'
            }`}
            style={{ width: `${calBarWidth}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-zinc-500">Білки</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-zinc-900 tabular-nums">
              {Math.round(totals.proteinG)} г
              {profile && (
                <span className="text-xs font-normal text-zinc-400">
                  {' '}
                  / {profile.plan.recommendedProteinG} г
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Жири</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-zinc-900 tabular-nums">
              {Math.round(totals.fatG)} г
              {profile && (
                <span className="text-xs font-normal text-zinc-400">
                  {' '}
                  / {profile.plan.recommendedFatG} г
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Вуглеводи</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-zinc-900 tabular-nums">
              {Math.round(totals.carbsG)} г
              {profile && (
                <span className="text-xs font-normal text-zinc-400">
                  {' '}
                  / {profile.plan.recommendedCarbsG} г
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Орієнтовні витрати</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-zinc-900 tabular-nums">
              {formatCurrencyUah(totals.costUah)}
            </p>
          </div>
        </div>
      </section>

      {/* Meal Slots */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {ORDERED_SLOTS.map((slot) => {
            const slotItems = dayEntries.filter((e) => e.mealSlot === slot);
            return (
              <section
                key={slot}
                className="rounded-2xl border border-zinc-200 bg-paper p-5"
              >
                <h3 className="font-editorial text-lg font-semibold text-zinc-900">
                  {MEAL_TYPE_LABELS[slot]}
                </h3>

                {slotItems.length === 0 ? (
                  <p className="mt-2 text-sm text-zinc-500">
                    Ще не додано страв на {SLOT_ACCUSATIVE[slot]}.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-zinc-100">
                    {slotItems.map((entry) => {
                      const recipe = recipeMap.get(entry.recipeId);
                      // Рецепт видалено зовсім — запис однаково показуємо, щоб його можна було прибрати.
                      if (!recipe) {
                        return (
                          <div key={entry.id} className="flex items-center justify-between gap-4 py-3">
                            <p className="text-sm italic text-zinc-500">Рецепт більше недоступний</p>
                            <button
                              type="button"
                              onClick={() => onRemoveEntry(entry.id)}
                              aria-label="Видалити з раціону"
                              className="rounded-xl p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-4 py-3"
                        >
                          <div className="min-w-0">
                            {recipe.unavailable ? (
                              <p className="font-medium text-zinc-500">
                                {recipe.title}{' '}
                                <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  приховано з каталогу
                                </span>
                              </p>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSelectRecipe(recipe.id)}
                                className="text-left font-medium text-zinc-900 hover:text-emerald-700"
                              >
                                {recipe.title}
                              </button>
                            )}
                            <p className="mt-0.5 font-mono text-xs text-zinc-500 tabular-nums">
                              {String(entry.servings).replace('.', ',')}{' '}
                              {pluralUk(entry.servings, ['порція', 'порції', 'порцій'])} ·{' '}
                              {Math.round(recipe.calories * entry.servings)}{' '}
                              ккал · {formatCurrencyUah(recipe.estimatedCostUah * entry.servings)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveEntry(entry.id)}
                            aria-label="Видалити з раціону"
                            className="rounded-xl p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Shopping list sidebar */}
        <aside className="rounded-2xl border border-zinc-200 bg-paper p-5 lg:col-span-4 self-start">
          <h3 className="font-editorial text-lg font-semibold text-zinc-900">
            Список покупок на день
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Продукти, яких немає у вашому списку «Вдома».
          </p>

          {shoppingList.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-600">
              {dayEntries.length === 0
                ? 'Додайте рецепти у раціон, щоб сформувати список покупок.'
                : 'Усі необхідні інгредієнти вже є у вас вдома.'}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-zinc-100 text-sm text-zinc-800">
              {shoppingList.map((item) => (
                <li key={`${item.name}|${item.unit}`} className="flex justify-between gap-3 py-2">
                  <span>{item.name}</span>
                  <span className="shrink-0 font-mono text-xs text-zinc-500 tabular-nums">
                    {formatQuantity(item.quantity)} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
