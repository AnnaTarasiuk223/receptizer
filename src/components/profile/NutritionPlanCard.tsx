import type { NutritionPlan } from '../../types';
import { pluralUk } from '../../utils/plural';

interface NutritionPlanCardProps {
  plan: NutritionPlan;
}

export function NutritionPlanCard({ plan }: NutritionPlanCardProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
      <p className="text-xs font-medium text-emerald-700">Автоматичний розрахунок плану</p>
      <h2 className="mt-1 font-editorial text-2xl font-semibold text-zinc-900">
        {plan.recommendedDietLabel}
      </h2>
      <p className="mt-1.5 text-sm text-zinc-600">{plan.mealPortionNote}</p>

      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-200 pt-5 sm:grid-cols-5">
        <div>
          <p className="text-xs text-zinc-500">Калорійність / день</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {plan.recommendedCalories}
          </p>
          <p className="text-xs text-zinc-400">ккал</p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Порційність</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {plan.recommendedMealsPerDay}
          </p>
          <p className="text-xs text-zinc-400">
            {pluralUk(plan.recommendedMealsPerDay, ['прийом', 'прийоми', 'прийомів'])} / день
          </p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Білки</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {plan.recommendedProteinG}
          </p>
          <p className="text-xs text-zinc-400">грамів / день</p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Жири</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {plan.recommendedFatG}
          </p>
          <p className="text-xs text-zinc-400">грамів / день</p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Вуглеводи</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {plan.recommendedCarbsG}
          </p>
          <p className="text-xs text-zinc-400">грамів / день</p>
        </div>
      </div>
    </section>
  );
}
