import type { Recipe } from '../../types';
import { RecipeCard } from './RecipeCard';

interface RecipeGridProps {
  title: string;
  subtitle?: string;
  recipes: Recipe[];
  loading: boolean;
  emptyMessage: string;
  onSelectRecipe: (recipeId: number) => void;
  onToggleFavorite: (recipeId: number) => void;
  onAddToMealPlan: (recipe: Recipe) => void;
}

export function RecipeGrid({
  title,
  subtitle,
  recipes,
  loading,
  emptyMessage,
  onSelectRecipe,
  onToggleFavorite,
  onAddToMealPlan,
}: RecipeGridProps) {
  return (
    <section className="animate-fade space-y-5">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-zinc-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>}
        </div>
        {!loading && (
          <p className="font-mono text-xs text-zinc-500 tabular-nums">
            Знайдено: {recipes.length}
          </p>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-2xl border border-zinc-200 bg-paper p-5"
            >
              <div className="h-44 rounded-xl bg-zinc-100" />
              <div className="mt-4 h-5 w-3/4 rounded bg-zinc-100" />
              <div className="mt-2 h-4 w-1/2 rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="surface px-6 py-12 text-center">
          <p className="text-sm text-zinc-600">{emptyMessage}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe, index) => (
            <RecipeCard
              key={recipe.id}
              index={index}
              recipe={recipe}
              onSelect={onSelectRecipe}
              onToggleFavorite={onToggleFavorite}
              onAddToMealPlan={onAddToMealPlan}
            />
          ))}
        </div>
      )}
    </section>
  );
}
