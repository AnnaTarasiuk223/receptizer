import { formatCurrencyUah } from '../../utils/nutrition';

interface NutritionSummaryProps {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  estimatedCostUah: number;
  /** Вартість усіх продуктів на рецепт. */
  estimatedTotalCostUah?: number;
  prepTimeMinutes: number;
  servings: number;
}

export function NutritionSummary({
  calories,
  proteinG,
  fatG,
  carbsG,
  estimatedCostUah,
  estimatedTotalCostUah,
  prepTimeMinutes,
  servings,
}: NutritionSummaryProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
      <h2 className="font-editorial text-xl font-semibold text-zinc-900">
        Поживна цінність та бюджет
      </h2>
      <p className="mt-1 text-xs text-zinc-500">Калорійність і БЖВ — на одну порцію</p>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="border-r border-zinc-100 pr-3">
          <p className="text-xs text-zinc-500">Калорійність</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-900 tabular-nums">
            {calories} <span className="text-xs font-normal text-zinc-500">ккал</span>
          </p>
        </div>
        <div className="border-r border-zinc-100 pr-3">
          <p className="text-xs text-zinc-500">Білки</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-900 tabular-nums">
            {proteinG} <span className="text-xs font-normal text-zinc-500">г</span>
          </p>
        </div>
        <div className="border-r border-zinc-100 pr-3">
          <p className="text-xs text-zinc-500">Жири</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-900 tabular-nums">
            {fatG} <span className="text-xs font-normal text-zinc-500">г</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Вуглеводи</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-900 tabular-nums">
            {carbsG} <span className="text-xs font-normal text-zinc-500">г</span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-4 text-sm">
        <div>
          <span className="text-zinc-500">Вартість продуктів: </span>
          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
            {formatCurrencyUah(estimatedTotalCostUah ?? estimatedCostUah * servings)}
          </span>
          <span className="text-zinc-500"> · {formatCurrencyUah(estimatedCostUah)} за порцію</span>
        </div>
        <div>
          <span className="text-zinc-500">Час приготування: </span>
          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
            {prepTimeMinutes} хв
          </span>
        </div>
        <div>
          <span className="text-zinc-500">Порцій: </span>
          <span className="font-mono font-semibold text-zinc-900 tabular-nums">{servings}</span>
        </div>
      </div>
    </section>
  );
}
