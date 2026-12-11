import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, CalendarPlus, Heart } from 'lucide-react';
import { RecipePlaceholder } from './RecipePlaceholder';
import type { DayOfWeek, MealType, Recipe, RecipeComment, User } from '../../types';
import { DAY_LABELS, DIET_LABELS, MEAL_TYPE_LABELS } from '../../utils/nutrition';
import { CommentSection } from './CommentSection';
import { CookingSteps } from './CookingSteps';
import { IngredientList } from './IngredientList';
import { NutritionSummary } from './NutritionSummary';
import { RatingWidget } from './RatingWidget';

interface RecipeDetailViewProps {
  recipe: Recipe;
  comments: RecipeComment[];
  pantryItems: string[];
  currentUser: User | null;
  onBack: () => void;
  onToggleFavorite: (recipeId: number) => Promise<void>;
  onAddToMealPlan: (
    recipeId: number,
    dayOfWeek: DayOfWeek,
    mealSlot: MealType,
    servings: number
  ) => Promise<void>;
  onRate: (recipeId: number, rating: number) => Promise<void>;
  onAddComment: (recipeId: number, content: string) => Promise<void>;
  onUpdateComment: (
    commentId: number,
    updates: { content?: string; isModerated?: boolean; moderationNote?: string }
  ) => Promise<void>;
  onDeleteComment: (commentId: number) => Promise<void>;
  onRequireAuth: () => void;
}

export function RecipeDetailView({
  recipe,
  comments,
  pantryItems,
  currentUser,
  onBack,
  onToggleFavorite,
  onAddToMealPlan,
  onRate,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
  onRequireAuth,
}: RecipeDetailViewProps) {
  const [imgError, setImgError] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('monday');
  const [mealSlot, setMealSlot] = useState<MealType>(recipe.mealType);
  const [servings, setServings] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [recipe.imageUrl]);

  async function handlePlanAdd() {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setPlanError(null);
    try {
      await onAddToMealPlan(recipe.id, dayOfWeek, mealSlot, servings);
      setAddedNotice(true);
      setTimeout(() => setAddedNotice(false), 2500);
    } catch (err: any) {
      setPlanError(err.message || 'Не вдалося додати страву до раціону.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Повернутися до рецептів</span>
        </button>
      </div>

      {/* Header Split Layout */}
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 lg:col-span-6">
          {!imgError && recipe.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-72 w-full object-cover sm:h-96 lg:h-full"
            />
          ) : (
            <div className="h-72 w-full lg:h-full lg:min-h-[320px]">
              <RecipePlaceholder mealType={recipe.mealType} size="lg" className="min-h-72" />
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-paper p-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span>{MEAL_TYPE_LABELS[recipe.mealType]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{recipe.prepTimeMinutes} хв</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{recipe.servings} порц.</span>
              {recipe.authorName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Автор: {recipe.authorName}</span>
                </>
              )}
            </div>

            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight text-zinc-900">
              {recipe.title}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-zinc-600">{recipe.description}</p>

            {/* Diet and Allergen Information */}
            <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 text-sm">
              <p className="text-zinc-700">
                <span className="font-medium text-zinc-900">Підходить для дієт: </span>
                {recipe.diets.map((d) => DIET_LABELS[d]).join(', ')}
              </p>
              <p className="text-zinc-700">
                <span className="font-medium text-zinc-900">Алергени: </span>
                {recipe.allergens.length > 0 ? recipe.allergens.join(', ') : 'не виявлено'}
              </p>
            </div>

            {recipe.allergyConflicts.length > 0 && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Попередження: рецепт містить компоненти з вашого списку алергій (
                  {recipe.allergyConflicts.join(', ')}).
                </span>
              </div>
            )}
          </div>

          {/* Actions: Favorite + Add to Meal Plan */}
          <div className="mt-6 space-y-3 border-t border-zinc-200 pt-5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label="День тижня"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                className="rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm text-zinc-900 focus:border-emerald-700 focus:outline-none"
              >
                {Object.entries(DAY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Прийом їжі"
                value={mealSlot}
                onChange={(e) => setMealSlot(e.target.value as MealType)}
                className="rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm text-zinc-900 focus:border-emerald-700 focus:outline-none"
              >
                {Object.entries(MEAL_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Кількість порцій"
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm text-zinc-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value={0.5}>0.5 порції</option>
                <option value={1}>1 порція</option>
                <option value={2}>2 порції</option>
                <option value={3}>3 порції</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handlePlanAdd}
                className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap btn btn-primary"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                <span>{addedNotice ? 'Додано до раціону!' : 'Додати до раціону'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(recipe.id)}
                className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  recipe.isFavorite
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-zinc-300 bg-paper text-zinc-800 hover:bg-zinc-50'
                }`}
              >
                <Heart className={`h-4 w-4 ${recipe.isFavorite ? 'fill-current' : ''}`} />
                <span>{recipe.isFavorite ? 'У вибраному' : 'У вибране'}</span>
              </button>
            </div>
            {planError && (
              <p className="text-sm text-red-700" role="alert">
                {planError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Nutrition Summary */}
      <NutritionSummary
        calories={recipe.calories}
        proteinG={recipe.proteinG}
        fatG={recipe.fatG}
        carbsG={recipe.carbsG}
        estimatedCostUah={recipe.estimatedCostUah}
        estimatedTotalCostUah={recipe.estimatedTotalCostUah}
        prepTimeMinutes={recipe.prepTimeMinutes}
        servings={recipe.servings}
      />

      {/* Ingredients + Cooking Steps */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <IngredientList
            ingredients={recipe.ingredients}
            pantryItems={pantryItems}
            servings={recipe.servings}
          />
        </div>
        <div className="lg:col-span-7">
          <CookingSteps steps={recipe.steps} />
        </div>
      </div>

      {/* Rating Widget */}
      <RatingWidget
        averageRating={recipe.averageRating}
        ratingCount={recipe.ratingCount}
        userRating={recipe.userRating}
        isAuthenticated={Boolean(currentUser)}
        isOwnRecipe={currentUser !== null && recipe.authorId === currentUser.id}
        onRate={(rating) => onRate(recipe.id, rating)}
        onRequireAuth={onRequireAuth}
      />

      {/* Comments & Moderation */}
      <CommentSection
        comments={comments}
        currentUser={currentUser}
        onAddComment={(content) => onAddComment(recipe.id, content)}
        onUpdateComment={onUpdateComment}
        onDeleteComment={onDeleteComment}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
}
