import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../auth.ts';
import { canViewRecipe } from '../recipeAccess.ts';
import { store } from '../store.ts';
import type { DayOfWeek, MealType } from '../types.ts';

const router = Router();

const VALID_DAYS: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const VALID_SLOTS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'];

router.get('/favorites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const favoriteIds = await store.getFavorites(req.authUser!.id);
    res.json({ favoriteIds });
  } catch (err) {
    console.error('Get favorites error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити вибране.' });
  }
});

router.post('/favorites/:recipeId/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.recipeId);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    const recipe = await store.getRecipeById(recipeId);
    // Прибрати з вибраного можна завжди; додати — лише рецепт, який користувач бачить.
    const alreadyFavorite = (await store.getFavorites(req.authUser!.id)).includes(recipeId);
    if (!recipe || (!alreadyFavorite && !canViewRecipe(recipe, req.authUser))) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    const result = await store.toggleFavorite(req.authUser!.id, recipeId);
    res.json(result);
  } catch (err) {
    console.error('Toggle favorite error:', err);
    res.status(500).json({ error: 'Не вдалося оновити вибране.' });
  }
});

router.get('/meal-plan', requireAuth, async (req: AuthRequest, res) => {
  try {
    const entries = await store.getMealPlan(req.authUser!.id);
    res.json({ entries });
  } catch (err) {
    console.error('Get meal plan error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити раціон.' });
  }
});

router.post('/meal-plan', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.body?.recipeId);
    const dayOfWeek: DayOfWeek = VALID_DAYS.includes(req.body?.dayOfWeek)
      ? req.body.dayOfWeek
      : 'monday';
    const mealSlot: MealType = VALID_SLOTS.includes(req.body?.mealSlot)
      ? req.body.mealSlot
      : 'lunch';
    const servings = Math.max(0.5, Math.min(6, Number(req.body?.servings) || 1));

    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Оберіть коректний рецепт.' });
      return;
    }

    const recipe = await store.getRecipeById(recipeId);
    if (!recipe || !canViewRecipe(recipe, req.authUser)) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }

    const entry = await store.addMealPlanEntry({
      userId: req.authUser!.id,
      recipeId,
      dayOfWeek,
      mealSlot,
      servings,
    });
    res.status(201).json({ entry });
  } catch (err) {
    console.error('Add meal plan error:', err);
    res.status(500).json({ error: 'Не вдалося додати страву до раціону.' });
  }
});

router.delete('/meal-plan/:entryId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const entryId = Number(req.params.entryId);
    if (!Number.isInteger(entryId) || entryId <= 0) {
      res.status(400).json({ error: 'Некоректний запис раціону.' });
      return;
    }
    const removed = await store.removeMealPlanEntry(req.authUser!.id, entryId);
    if (!removed) {
      res.status(404).json({ error: 'Запис не знайдено.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error('Remove meal plan error:', err);
    res.status(500).json({ error: 'Не вдалося видалити запис із раціону.' });
  }
});

export default router;
