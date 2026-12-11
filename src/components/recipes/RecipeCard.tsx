import { useEffect, useState } from 'react';
import { CalendarPlus, Heart, Star } from 'lucide-react';
import { RecipePlaceholder } from './RecipePlaceholder';
import type { Recipe } from '../../types';
import { DIET_LABELS, MEAL_TYPE_LABELS, formatCurrencyUah } from '../../utils/nutrition';

interface RecipeCardProps {
  recipe: Recipe;
  onSelect: (recipeId: number) => void;
  onToggleFavorite: (recipeId: number) => void;
  onAddToMealPlan: (recipe: Recipe) => void;
  index?: number;
}

export function RecipeCard({
  recipe,
  onSelect,
  onToggleFavorite,
  onAddToMealPlan,
  index = 0,
}: RecipeCardProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [recipe.imageUrl]);
  // Рецепт приховано з каталогу (лишився у вибраному/раціоні): відкрити не можна, прибрати — можна.
  const unavailable = Boolean(recipe.unavailable);
  const select = () => {
    if (!unavailable) onSelect(recipe.id);
  };

  return (
    <article
      className="surface animate-rise group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-900/10"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      {/* Image Container (4:3 ratio) */}
      <button
        type="button"
        onClick={select}
        disabled={unavailable}
        tabIndex={-1}
        aria-hidden="true"
        className="relative aspect-4/3 w-full overflow-hidden bg-zinc-100 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:cursor-default"
      >
        {unavailable && (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 shadow-sm">
            Приховано з каталогу
          </span>
        )}
        {!imgError && recipe.imageUrl ? (
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <RecipePlaceholder mealType={recipe.mealType} />
        )}
      </button>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Clean unboxed metadata kicker */}
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <div className="flex items-center gap-1.5 truncate">
            <span>{MEAL_TYPE_LABELS[recipe.mealType]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{recipe.prepTimeMinutes} хв</span>
            {recipe.diets[0] && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{DIET_LABELS[recipe.diets[0]]}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums text-zinc-800">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
            <span>{recipe.ratingCount > 0 ? recipe.averageRating.toFixed(1) : 'Новий'}</span>
            {recipe.ratingCount > 0 && (
              <span className="text-zinc-400">({recipe.ratingCount})</span>
            )}
          </div>
        </div>

        {/* Title */}
        <button
          type="button"
          onClick={select}
          disabled={unavailable}
          className="mt-2 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:cursor-default disabled:opacity-60"
        >
          <h3 className="font-editorial text-lg font-semibold leading-snug text-zinc-900 group-hover:text-emerald-800 transition-colors">
            {recipe.title}
          </h3>
        </button>

        {/* Allergy conflict or pantry match inline text */}
        {recipe.allergyConflicts.length > 0 && (
          <p className="mt-1.5 text-xs font-medium text-amber-800">
            Увага: містить алерген ({recipe.allergyConflicts.join(', ')})
          </p>
        )}
        {recipe.allergyConflicts.length === 0 && recipe.pantryMatchCount > 0 && (
          <p className="mt-1.5 text-xs font-medium text-emerald-700">
            Збіг із вашими продуктами: {recipe.pantryMatchCount} із {recipe.ingredients.length} (
            {recipe.pantryMatchPercent}%)
          </p>
        )}

        {/* Nutrition & Price Grid */}
        <div className="mt-auto pt-4">
          <div className="grid grid-cols-4 gap-2 border-t border-zinc-100 pt-3 text-center">
            <div>
              <p className="text-[11px] text-zinc-500">Калорії</p>
              <p className="font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                {recipe.calories} ккал
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Білки</p>
              <p className="font-mono text-xs font-medium text-zinc-800 tabular-nums">
                {recipe.proteinG} г
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Жири</p>
              <p className="font-mono text-xs font-medium text-zinc-800 tabular-nums">
                {recipe.fatG} г
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Вугл.</p>
              <p className="font-mono text-xs font-medium text-zinc-800 tabular-nums">
                {recipe.carbsG} г
              </p>
            </div>
          </div>

          {/* Footer Row: Price + Actions */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
            <div>
              <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                {formatCurrencyUah(recipe.estimatedTotalCostUah ?? recipe.estimatedCostUah * recipe.servings)}
              </span>
              <span className="text-xs text-zinc-500"> · {formatCurrencyUah(recipe.estimatedCostUah)}/порція</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleFavorite(recipe.id)}
                aria-label={recipe.isFavorite ? 'Прибрати з вибраного' : 'Додати у вибране'}
                title={recipe.isFavorite ? 'У вибраному' : 'У вибране'}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 active:scale-90 ${
                  recipe.isFavorite
                    ? 'heart-pop border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-zinc-300 bg-paper text-zinc-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                <Heart className={`h-4 w-4 ${recipe.isFavorite ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onAddToMealPlan(recipe)}
                disabled={unavailable}
                className="disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 btn btn-dark btn-sm"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>У раціон</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
