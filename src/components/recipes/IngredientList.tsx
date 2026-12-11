import { Check } from 'lucide-react';
import type { RecipeIngredient } from '../../types';
import { ingredientsMatch } from '../../utils/matching';
import { formatCurrencyUah } from '../../utils/nutrition';
import { pluralUk } from '../../utils/plural';

interface IngredientListProps {
  ingredients: RecipeIngredient[];
  pantryItems: string[];
  servings: number;
}

export function IngredientList({ ingredients, pantryItems, servings }: IngredientListProps) {
  const normalizedPantry = pantryItems.map((p) => p.trim().toLowerCase()).filter(Boolean);
  const hasCosts = ingredients.some((ing) => typeof ing.costUah === 'number');
  const totalCost = ingredients.reduce((sum, ing) => sum + (ing.costUah ?? 0), 0);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
      <div className="flex items-baseline justify-between gap-4 border-b border-zinc-200 pb-3">
        <h2 className="font-editorial text-xl font-semibold text-zinc-900">Інгредієнти</h2>
        <span className="font-mono text-xs text-zinc-500 tabular-nums">
          На {servings} {pluralUk(servings, ['порцію', 'порції', 'порцій'])}
        </span>
      </div>

      <ul className="mt-4 divide-y divide-zinc-100">
        {ingredients.map((ing, idx) => {
          const inPantry = normalizedPantry.some((p) => ingredientsMatch(ing.name, p));

          return (
            <li
              key={`${ing.name}-${idx}`}
              className="flex items-center justify-between gap-4 py-2.5 text-sm"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    inPantry
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-zinc-300 bg-paper text-transparent'
                  }`}
                  title={inPantry ? 'Є у вас вдома' : 'Потрібно придбати'}
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                <span className="text-zinc-800">{ing.name}</span>
                {inPantry && (
                  <span className="text-xs font-medium text-emerald-700">є вдома</span>
                )}
              </div>

              <span className="flex shrink-0 items-baseline gap-3">
                <span className="font-mono text-sm font-medium text-zinc-900 tabular-nums">
                  {ing.quantity} {ing.unit}
                </span>
                {typeof ing.costUah === 'number' && (
                  <span
                    className="w-14 text-right font-mono text-xs text-zinc-500 tabular-nums"
                    title="Орієнтовна вартість цієї кількості"
                  >
                    {ing.costUah < 1 ? '<1 ₴' : formatCurrencyUah(ing.costUah)}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {hasCosts && (
        <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-zinc-200 pt-3 text-sm">
          <span className="text-zinc-500">Разом за продукти (орієнтовно)</span>
          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
            {formatCurrencyUah(totalCost)}
          </span>
        </div>
      )}
    </section>
  );
}
