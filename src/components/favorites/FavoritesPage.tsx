import { useEffect, useState } from 'react';
import { ChefHat, Globe, Lock, Pencil, Trash2 } from 'lucide-react';
import type { Recipe } from '../../types';
import { RecipeCard } from '../recipes/RecipeCard';
import { RecipeGrid } from '../recipes/RecipeGrid';

interface FavoritesPageProps {
  recipes: Recipe[];
  myRecipes: Recipe[];
  loading: boolean;
  initialFolder?: 'favorites' | 'my_recipes';
  /** Перемикання папки (застосунок записує його в адресу сторінки). */
  onFolderChange?: (folder: 'favorites' | 'my_recipes') => void;
  onSelectRecipe: (recipeId: number) => void;
  onToggleFavorite: (recipeId: number) => void;
  onAddToMealPlan: (recipe: Recipe) => void;
  onPublishRecipe: (recipeId: number, isPublished: boolean) => Promise<void>;
  onEditRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: number) => Promise<void>;
  onOpenCreateRecipe: () => void;
}

export function FavoritesPage({
  recipes,
  myRecipes,
  loading,
  initialFolder = 'favorites',
  onFolderChange,
  onSelectRecipe,
  onToggleFavorite,
  onAddToMealPlan,
  onPublishRecipe,
  onEditRecipe,
  onDeleteRecipe,
  onOpenCreateRecipe,
}: FavoritesPageProps) {
  const [activeFolder, setActiveFolder] = useState<'favorites' | 'my_recipes'>(initialFolder);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    setActiveFolder(initialFolder);
  }, [initialFolder]);

  const favoriteRecipes = recipes.filter((r) => r.isFavorite);

  function selectFolder(folder: 'favorites' | 'my_recipes') {
    if (folder === activeFolder) return;
    setActiveFolder(folder);
    onFolderChange?.(folder);
  }

  async function handlePublish(recipeId: number, nextState: boolean) {
    setPublishingId(recipeId);
    try {
      await onPublishRecipe(recipeId, nextState);
    } finally {
      setPublishingId(null);
    }
  }

  async function handleDelete(recipe: Recipe) {
    if (!window.confirm(`Видалити ваш рецепт «${recipe.title}» назавжди?`)) return;
    setDeletingId(recipe.id);
    try {
      await onDeleteRecipe(recipe.id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-zinc-900">Збережені</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Ваші вибрані страви з каталогу та власні створені рецепти.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => selectFolder('favorites')}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                activeFolder === 'favorites'
                  ? 'bg-paper text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Вибрані ({favoriteRecipes.length})
            </button>
            <button
              type="button"
              onClick={() => selectFolder('my_recipes')}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                activeFolder === 'my_recipes'
                  ? 'bg-paper text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Мої рецепти ({myRecipes.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreateRecipe}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 btn btn-primary"
          >
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            <span>Створити власний рецепт</span>
          </button>
        </div>
      </div>

      {activeFolder === 'favorites' ? (
        <RecipeGrid
          title="Вибрані рецепти"
          subtitle="Страви, які ви зберегли з каталогу для швидкого доступу."
          recipes={favoriteRecipes}
          loading={loading}
          emptyMessage="Ви ще не додали жодного рецепта у вибране. Натисніть значок серця на будь-якій картці страви."
          onSelectRecipe={onSelectRecipe}
          onToggleFavorite={onToggleFavorite}
          onAddToMealPlan={onAddToMealPlan}
        />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-zinc-900">Мої рецепти</h2>
              <p className="mt-1 text-sm text-zinc-600">
                Створені вами рецепти зберігаються приватно, доки ви не натиснете «Опублікувати
                рецепт».
              </p>
            </div>
            <p className="font-mono text-xs text-zinc-500 tabular-nums">
              Усього: {myRecipes.length}
            </p>
          </div>

          {myRecipes.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-paper px-6 py-12 text-center">
              <p className="text-sm text-zinc-600">
                У вас ще немає власних рецептів. Натисніть «Створити власний рецепт», додайте
                фото та опис і збережіть його сюди.
              </p>
              <button
                type="button"
                onClick={onOpenCreateRecipe}
                className="mt-4 inline-flex items-center gap-2 btn btn-primary"
              >
                <ChefHat className="h-4 w-4" aria-hidden="true" />
                <span>Створити власний рецепт</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {myRecipes.map((recipe) => (
                <div key={recipe.id} className="flex flex-col gap-3">
                  <RecipeCard
                    recipe={recipe}
                    onSelect={onSelectRecipe}
                    onToggleFavorite={onToggleFavorite}
                    onAddToMealPlan={onAddToMealPlan}
                  />

                  <div className="space-y-2.5 rounded-2xl border border-zinc-200 bg-paper px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-medium">
                        {recipe.isPublished ? (
                          <>
                            <Globe className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                            <span className="text-emerald-800">Опубліковано для всіх</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                            <span className="text-zinc-600">Видно лише вам</span>
                          </>
                        )}
                      </div>

                      {!recipe.isPublished ? (
                        <button
                          type="button"
                          disabled={publishingId === recipe.id || deletingId === recipe.id}
                          onClick={() => handlePublish(recipe.id, true)}
                          className="whitespace-nowrap shrink-0 btn btn-primary btn-sm"
                        >
                          {publishingId === recipe.id ? 'Публікація...' : 'Опублікувати'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={publishingId === recipe.id || deletingId === recipe.id}
                          onClick={() => handlePublish(recipe.id, false)}
                          className="whitespace-nowrap shrink-0 btn btn-secondary btn-sm"
                        >
                          {publishingId === recipe.id ? 'Оновлення...' : 'Приховати'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-2">
                      <button
                        type="button"
                        disabled={deletingId === recipe.id}
                        onClick={() => onEditRecipe(recipe)}
                        className="btn btn-secondary btn-sm flex-1"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Редагувати</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === recipe.id}
                        onClick={() => handleDelete(recipe)}
                        className="btn btn-secondary btn-sm text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{deletingId === recipe.id ? 'Видалення...' : 'Видалити'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
