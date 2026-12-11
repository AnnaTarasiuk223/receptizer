import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { isStaffRole, optionalAuth, requireAdmin, requireAuth, type AuthRequest } from '../auth.ts';
import { estimateRecipeCost } from '../pricing.ts';
import { createLimiter } from '../rateLimit.ts';
import { canViewRecipe, sanitizeComments } from '../recipeAccess.ts';
import { parseRecipeInput } from '../recipeInput.ts';
import { looksLikeImage, removeUploadIfUnused, UPLOADS_DIR } from '../uploads.ts';
import { store } from '../store.ts';
import { ingredientsMatch } from '../../src/utils/matching.ts';
import type { EnrichedRecipe, Recipe, RecipeRating, UserProfile } from '../types.ts';

const router = Router();

/** Не більше 30 завантажень фото на годину від одного користувача. */
const uploadsPerUser = createLimiter(30, 60 * 60 * 1000);
/** Не більше 20 коментарів за 10 хвилин від одного користувача (захист від спаму). */
const commentsPerUser = createLimiter(20, 10 * 60 * 1000);
/** Не більше 20 нових рецептів на годину від одного користувача. */
const recipesPerUser = createLimiter(20, 60 * 60 * 1000);
/** Не більше 60 оцінок за 10 хвилин від одного користувача. */
const ratingsPerUser = createLimiter(60, 10 * 60 * 1000);

function enrichRecipe(
  recipe: Recipe,
  ratings: RecipeRating[],
  favorites: number[],
  pantryItems: string[],
  profile: UserProfile | null,
  userId: number | null
): EnrichedRecipe {
  const recipeRatings = ratings.filter((r) => r.recipeId === recipe.id);
  const ratingCount = recipeRatings.length;
  const averageRating =
    ratingCount > 0
      ? Number(
          (recipeRatings.reduce((acc, item) => acc + item.rating, 0) / ratingCount).toFixed(1)
        )
      : 0;
  const userRating =
    userId !== null
      ? recipeRatings.find((r) => r.userId === userId)?.rating ?? null
      : null;

  const isFavorite = userId !== null && favorites.includes(recipe.id);

  const normalizedPantry = pantryItems.map((p) => p.trim().toLowerCase()).filter(Boolean);
  const ingNames = recipe.ingredients.map((i) => i.name.trim().toLowerCase());
  const matched = recipe.ingredients.filter((ing) =>
    normalizedPantry.some((p) => ingredientsMatch(ing.name, p))
  );
  const missingIngredients = recipe.ingredients
    .filter((ing) => !normalizedPantry.some((p) => ingredientsMatch(ing.name, p)))
    .map((ing) => ing.name);

  const pantryMatchCount = matched.length;
  const pantryMatchPercent =
    recipe.ingredients.length > 0
      ? Math.round((pantryMatchCount / recipe.ingredients.length) * 100)
      : 0;

  // Check allergies and dietary fit
  let allergyConflicts: string[] = [];
  let matchesUserDiet = true;
  let personalScore = 50;

  if (profile) {
    const userAllergies = profile.allergies.map((a) => a.trim().toLowerCase()).filter(Boolean);
    allergyConflicts = recipe.allergens.filter((allergen) =>
      userAllergies.some((ua) => ingredientsMatch(allergen, ua))
    );

    const targetDiet = profile.plan.recommendedDiet;
    if (targetDiet !== 'standard') {
      matchesUserDiet = recipe.diets.includes(targetDiet);
    }

    if (allergyConflicts.length > 0) {
      personalScore -= 100;
    } else {
      personalScore += 20;
    }

    if (matchesUserDiet) {
      personalScore += 25;
    } else {
      personalScore -= 25;
    }

    // Calorie alignment per meal
    const targetMealKcal =
      profile.plan.recommendedCalories / Math.max(1, profile.plan.recommendedMealsPerDay);
    const kcalPerServing = recipe.calories;
    const diffRatio = Math.abs(kcalPerServing - targetMealKcal) / Math.max(200, targetMealKcal);
    if (diffRatio <= 0.25) personalScore += 15;
    else if (diffRatio <= 0.45) personalScore += 5;

    // Food preferences boost
    const prefs = profile.foodPreferences.map((p) => p.toLowerCase());
    const textBlob = `${recipe.title} ${recipe.description} ${ingNames.join(' ')}`.toLowerCase();
    for (const pref of prefs) {
      if (textBlob.includes(pref)) {
        personalScore += 12;
      }
    }
  }

  if (pantryItems.length > 0) {
    personalScore += Math.round(pantryMatchPercent * 0.2);
  }
  personalScore += Math.round(averageRating * 2);

  return {
    ...recipe,
    averageRating,
    ratingCount,
    userRating,
    isFavorite,
    pantryMatchCount,
    pantryMatchPercent,
    missingIngredients,
    personalScore,
    allergyConflicts,
    matchesUserDiet,
  };
}

router.get('/', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser?.id ?? null;
    const [recipes, ratings, favorites, userPantry, profile] = await Promise.all([
      store.listRecipes(),
      store.getAllRatings(),
      userId ? store.getFavorites(userId) : Promise.resolve([]),
      userId ? store.getPantry(userId) : Promise.resolve([]),
      userId ? store.getProfile(userId) : Promise.resolve(null),
    ]);

    const queryIngredients =
      typeof req.query.ingredients === 'string' && req.query.ingredients.trim().length > 0
        ? req.query.ingredients
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        : userPantry;

    const publicRecipes = recipes.filter((r) => r.isPublished !== false);

    let enriched = publicRecipes.map((r) =>
      enrichRecipe(r, ratings, favorites, queryIngredients, profile, userId)
    );

    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    if (search) {
      enriched = enriched.filter(
        (r) =>
          r.title.toLowerCase().includes(search) ||
          r.description.toLowerCase().includes(search) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(search))
      );
    }

    const mealType = typeof req.query.mealType === 'string' ? req.query.mealType : 'all';
    if (mealType !== 'all') {
      enriched = enriched.filter((r) => r.mealType === mealType);
    }

    const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : null;
    if (maxBudget !== null && Number.isFinite(maxBudget) && maxBudget > 0) {
      enriched = enriched.filter((r) => r.estimatedCostUah <= maxBudget);
    }

    if (req.query.onlyPantryMatch === 'true' && queryIngredients.length > 0) {
      enriched = enriched.filter((r) => r.pantryMatchCount > 0);
    }

    if (req.query.personalized === 'true' && profile) {
      enriched = enriched
        .filter((r) => r.allergyConflicts.length === 0)
        .sort((a, b) => b.personalScore - a.personalScore);
    } else if (queryIngredients.length > 0) {
      enriched.sort((a, b) => b.pantryMatchPercent - a.pantryMatchPercent || b.personalScore - a.personalScore);
    } else {
      enriched.sort((a, b) => b.personalScore - a.personalScore);
    }

    res.json({ recipes: enriched });
  } catch (err) {
    console.error('List recipes error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити список рецептів.' });
  }
});

router.get('/my', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const [myRecipes, ratings, favorites, pantry, profile] = await Promise.all([
      store.listMyRecipes(userId),
      store.getAllRatings(),
      store.getFavorites(userId),
      store.getPantry(userId),
      store.getProfile(userId),
    ]);

    const enriched = myRecipes.map((r) =>
      enrichRecipe(r, ratings, favorites, pantry, profile, userId)
    );
    res.json({ recipes: enriched });
  } catch (err) {
    console.error('List my recipes error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити ваші рецепти.' });
  }
});

/**
 * Рецепти з вибраного та раціону користувача — навіть якщо їх уже приховано з каталогу.
 * Рецепт, який користувач більше не має права відкривати, позначається unavailable: true —
 * так його можна прибрати з вибраного/раціону, а підсумки раціону лишаються правильними.
 */
router.get('/library', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const [all, ratings, favorites, pantry, profile, plan] = await Promise.all([
      store.listRecipes(),
      store.getAllRatings(),
      store.getFavorites(userId),
      store.getPantry(userId),
      store.getProfile(userId),
      store.getMealPlan(userId),
    ]);
    const favoriteIds = new Set(favorites);
    const planIds = new Set(plan.map((e) => e.recipeId));
    const toLibraryItem = (r: Recipe) => {
      if (!canViewRecipe(r, req.authUser)) {
        // Не розкриваємо вміст прихованого рецепта — лишаємо лише зведення для раціону/видалення.
        return {
          id: r.id,
          authorId: null,
          title: r.title,
          description: '',
          imageUrl: '',
          mealType: r.mealType,
          prepTimeMinutes: r.prepTimeMinutes,
          servings: r.servings,
          calories: r.calories,
          proteinG: r.proteinG,
          fatG: r.fatG,
          carbsG: r.carbsG,
          estimatedCostUah: r.estimatedCostUah,
          diets: [],
          allergens: [],
          ingredients: [],
          steps: [],
          isPublished: false,
          createdAt: r.createdAt,
          averageRating: 0,
          ratingCount: 0,
          userRating: null,
          isFavorite: favoriteIds.has(r.id),
          pantryMatchCount: 0,
          pantryMatchPercent: 0,
          missingIngredients: [],
          personalScore: 0,
          allergyConflicts: [],
          matchesUserDiet: true,
          unavailable: true,
        };
      }
      return {
        ...enrichRecipe(r, ratings, favorites, pantry, profile, userId),
        unavailable: false,
      };
    };
    res.json({
      favorites: all.filter((r) => favoriteIds.has(r.id)).map(toLibraryItem),
      mealPlan: all.filter((r) => planIds.has(r.id)).map(toLibraryItem),
    });
  } catch (err) {
    console.error('Library error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити збережені рецепти.' });
  }
});

router.post('/upload-photo', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (uploadsPerUser.hit(String(req.authUser!.id))) {
      res.status(429).json({ error: 'Забагато завантажень фото. Спробуйте пізніше.' });
      return;
    }
    const dataUrl = req.body?.dataUrl;
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Очікується файл зображення.' });
      return;
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Підтримуються лише зображення PNG, JPEG або WebP.' });
      return;
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Розмір фото не повинен перевищувати 4 МБ.' });
      return;
    }
    if (!looksLikeImage(buffer, ext)) {
      res.status(400).json({ error: 'Файл не є зображенням PNG, JPEG або WebP.' });
      return;
    }

    const uploadDir = UPLOADS_DIR;
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(uploadDir, filename);
    if (!targetPath.startsWith(uploadDir + path.sep)) {
      res.status(400).json({ error: 'Некоректний шлях файлу.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ imageUrl: `/uploads/${filename}` });
  } catch (err) {
    console.error('Upload photo error:', err);
    res.status(500).json({ error: 'Не вдалося зберегти фотографію.' });
  }
});

router.post('/estimate-cost', (req, res) => {
  const list = Array.isArray(req.body?.ingredients) ? req.body.ingredients.slice(0, 40) : [];
  const ingredients = list
    .filter((i: any) => i && typeof i.name === 'string' && i.name.trim())
    .map((i: any) => ({
      name: String(i.name).slice(0, 100),
      quantity: Math.min(100000, Math.max(0, Number(i.quantity) || 0)),
      unit: typeof i.unit === 'string' ? i.unit.slice(0, 20) : 'г',
    }));
  const cost = ingredients.length
    ? estimateRecipeCost(ingredients, Number(req.body?.servings) || 2)
    : { perServingUah: 0, totalUah: 0 };
  res.json({ estimatedCostUah: cost.perServingUah, estimatedTotalCostUah: cost.totalUah });
});

router.get('/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.id);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний ідентифікатор рецепта.' });
      return;
    }

    const recipe = await store.getRecipeById(recipeId);
    const userId = req.authUser?.id ?? null;
    if (!recipe || !canViewRecipe(recipe, req.authUser)) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }

    const [ratings, favorites, pantry, profile, comments] = await Promise.all([
      store.getRatingsForRecipe(recipeId),
      userId ? store.getFavorites(userId) : Promise.resolve([]),
      userId ? store.getPantry(userId) : Promise.resolve([]),
      userId ? store.getProfile(userId) : Promise.resolve(null),
      store.getCommentsForRecipe(recipeId),
    ]);

    const enriched = enrichRecipe(recipe, ratings, favorites, pantry, profile, userId);
    res.json({ recipe: enriched, comments: sanitizeComments(comments, req.authUser) });
  } catch (err) {
    console.error('Get recipe detail error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити деталі рецепта.' });
  }
});

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (recipesPerUser.hit(String(req.authUser!.id))) {
      res.status(429).json({ error: 'Ви створили забагато рецептів за годину. Спробуйте пізніше.' });
      return;
    }
    const parsed = parseRecipeInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const created = await store.createRecipe({
      ...parsed.data,
      authorId: req.authUser!.id,
      authorName: req.authUser!.name,
    });

    res.status(201).json({ recipe: created });
  } catch (err) {
    console.error('Create recipe error:', err);
    res.status(500).json({ error: 'Не вдалося створити рецепт.' });
  }
});

router.put('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.id);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    const existing = await store.getRecipeById(recipeId);
    if (!existing) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    if (existing.authorId !== req.authUser!.id) {
      res.status(403).json({ error: 'Редагувати можна лише власні рецепти.' });
      return;
    }
    const parsed = parseRecipeInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const updated = await store.updateRecipe(recipeId, {
      ...parsed.data,
      // Статус публікації не змінюється випадково, якщо не передано явно.
      isPublished: typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : existing.isPublished,
    });
    if (!updated) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    if (existing.imageUrl && existing.imageUrl !== updated.imageUrl) {
      await removeUploadIfUnused(existing.imageUrl);
    }
    res.json({ recipe: updated });
  } catch (err) {
    console.error('Update own recipe error:', err);
    res.status(500).json({ error: 'Не вдалося оновити рецепт.' });
  }
});

router.delete('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.id);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    const existing = await store.getRecipeById(recipeId);
    if (!existing) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    if (existing.authorId !== req.authUser!.id) {
      res.status(403).json({ error: 'Видалити можна лише власні рецепти.' });
      return;
    }
    const ok = await store.deleteRecipe(recipeId);
    if (!ok) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    await removeUploadIfUnused(existing.imageUrl);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete own recipe error:', err);
    res.status(500).json({ error: 'Не вдалося видалити рецепт.' });
  }
});

router.post('/:id/publish', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.id);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }

    const nextPublished = req.body?.isPublished !== false;
    const updated = await store.setRecipePublished(recipeId, req.authUser!.id, nextPublished);
    if (!updated) {
      res.status(404).json({ error: 'Рецепт не знайдено або у вас немає прав на його публікацію.' });
      return;
    }

    res.json({ recipe: updated });
  } catch (err) {
    console.error('Publish recipe error:', err);
    res.status(500).json({ error: 'Не вдалося змінити статус публікації рецепта.' });
  }
});

router.post('/:id/rate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.id);
    const rating = Number(req.body?.rating);
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Оцінка повинна бути цілим числом від 1 до 5.' });
      return;
    }

    const recipe = await store.getRecipeById(recipeId);
    if (!recipe || !canViewRecipe(recipe, req.authUser)) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    if (recipe.authorId === req.authUser!.id) {
      res.status(403).json({ error: 'Не можна оцінювати власний рецепт.' });
      return;
    }
    if (ratingsPerUser.hit(String(req.authUser!.id))) {
      res.status(429).json({ error: 'Забагато оцінок. Зачекайте кілька хвилин.' });
      return;
    }

    const saved = await store.upsertRating(req.authUser!.id, recipeId, rating);
    const recipeRatings = await store.getRatingsForRecipe(recipeId);
    const averageRating =
      recipeRatings.length > 0
        ? Number(
            (recipeRatings.reduce((acc, r) => acc + r.rating, 0) / recipeRatings.length).toFixed(1)
          )
        : 0;

    res.json({
      rating: saved,
      averageRating,
      ratingCount: recipeRatings.length,
    });
  } catch (err) {
    console.error('Rate recipe error:', err);
    res.status(500).json({ error: 'Не вдалося зберегти оцінку.' });
  }
});

router.post('/:id/comments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const recipeId = Number(req.params.id);
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!Number.isInteger(recipeId) || recipeId <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    if (content.length < 2 || content.length > 1000) {
      res.status(400).json({ error: 'Коментар повинен містити від 2 до 1000 символів.' });
      return;
    }

    const recipe = await store.getRecipeById(recipeId);
    if (!recipe || !canViewRecipe(recipe, req.authUser)) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    if (commentsPerUser.hit(String(req.authUser!.id))) {
      res.status(429).json({ error: 'Ви надто часто коментуєте. Зачекайте кілька хвилин.' });
      return;
    }

    const comment = await store.createComment(
      req.authUser!.id,
      req.authUser!.name,
      recipeId,
      content
    );
    res.status(201).json({ comment });
  } catch (err) {
    console.error('Add comment error:', err);
    res.status(500).json({ error: 'Не вдалося додати коментар.' });
  }
});

router.patch('/comments/:commentId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const commentId = Number(req.params.commentId);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      res.status(400).json({ error: 'Некоректний коментар.' });
      return;
    }
    const existing = await store.getCommentById(commentId);
    if (!existing) {
      res.status(404).json({ error: 'Коментар не знайдено.' });
      return;
    }

    const isOwner = existing.userId === req.authUser!.id;
    const isAdmin = isStaffRole(req.authUser!.role);
    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'Немає прав для редагування цього коментаря.' });
      return;
    }

    const updates: { content?: string; isModerated?: boolean; moderationNote?: string | null } = {};
    if (typeof req.body?.content === 'string') {
      // Текст коментаря змінює лише його автор: модератор може приховати або видалити, але не переписати.
      if (!isOwner) {
        res.status(403).json({ error: 'Редагувати текст може лише автор коментаря.' });
        return;
      }
      const trimmed = req.body.content.trim();
      if (trimmed.length < 2 || trimmed.length > 1000) {
        res.status(400).json({ error: 'Коментар повинен містити від 2 до 1000 символів.' });
        return;
      }
      updates.content = trimmed;
    }

    if (isAdmin && typeof req.body?.isModerated === 'boolean') {
      updates.isModerated = req.body.isModerated;
      if (req.body.isModerated) {
        updates.moderationNote =
          typeof req.body?.moderationNote === 'string'
            ? req.body.moderationNote.trim().slice(0, 200) || 'Приховано модератором'
            : 'Коментар приховано адміністратором';
      } else {
        updates.moderationNote = null;
      }
    }

    const updated = await store.updateComment(commentId, updates);
    res.json({ comment: updated });
  } catch (err) {
    console.error('Update comment error:', err);
    res.status(500).json({ error: 'Не вдалося оновити коментар.' });
  }
});

router.delete('/comments/:commentId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const commentId = Number(req.params.commentId);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      res.status(400).json({ error: 'Некоректний коментар.' });
      return;
    }
    const existing = await store.getCommentById(commentId);
    if (!existing) {
      res.status(404).json({ error: 'Коментар не знайдено.' });
      return;
    }

    const isOwner = existing.userId === req.authUser!.id;
    const isAdmin = isStaffRole(req.authUser!.role);
    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'Немає прав на видалення цього коментаря.' });
      return;
    }

    await store.deleteComment(commentId);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Не вдалося видалити коментар.' });
  }
});

router.get('/admin/all-comments', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const comments = await store.getAllComments();
    res.json({ comments });
  } catch (err) {
    console.error('Admin comments error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити коментарі для модерації.' });
  }
});

export default router;
