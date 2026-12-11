import { Router } from 'express';
import { requireAdmin, requireAuth, requireSuperadmin, type AuthRequest } from '../auth.ts';
import { parseRecipeInput } from '../recipeInput.ts';
import { store } from '../store.ts';
import type { UserRecord, UserRole } from '../types.ts';
import { removeUploadIfUnused } from '../uploads.ts';

const router = Router();

/*
 * Права доступу:
 *  - адміністратор (admin): модерація коментарів, блокування звичайних користувачів,
 *    додавання / редагування / приховування / видалення будь-яких рецептів;
 *  - головний адміністратор (superadmin, «сід» з .env): усе те саме, а також призначає
 *    та знімає адміністраторів і може блокувати адміністраторів.
 */
router.use(requireAuth, requireAdmin);

function toRow(u: UserRecord) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    blocked: Boolean(u.blocked),
    blockReason: u.blockReason ?? null,
    createdAt: u.createdAt,
  };
}

/** Чи може користувач з роллю actor блокувати / розблоковувати користувача з роллю target. */
function canBlock(actor: UserRole, target: UserRole): boolean {
  if (target === 'superadmin') return false;
  if (actor === 'superadmin') return true;
  return target === 'user';
}

/* ---------- Користувачі ---------- */

router.get('/users', async (req: AuthRequest, res) => {
  try {
    const isSuper = req.authUser!.role === 'superadmin';
    const users = await store.listUsers();
    // Головного адміністратора бачить лише він сам.
    const visible = isSuper ? users : users.filter((u) => u.role !== 'superadmin');
    res.json({ users: visible.map(toRow) });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити користувачів.' });
  }
});

// Призначати й знімати адміністраторів може ЛИШЕ головний адміністратор.
router.post('/users/:id/role', requireSuperadmin, async (req: AuthRequest, res) => {
  try {
    const userId = Number(req.params.id);
    const role = req.body?.role;
    if (!Number.isInteger(userId) || userId <= 0 || (role !== 'admin' && role !== 'user')) {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }
    if (userId === req.authUser!.id) {
      res.status(400).json({ error: 'Не можна змінити власну роль.' });
      return;
    }
    const target = await store.findUserById(userId);
    if (!target || target.role === 'superadmin') {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }
    if (role === 'admin' && target.blocked) {
      res.status(400).json({ error: 'Спочатку розблокуйте користувача.' });
      return;
    }
    const updated = await store.setUserRole(userId, role);
    if (!updated) {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }
    res.json({ user: toRow(updated) });
  } catch (err) {
    console.error('Set role error:', err);
    res.status(500).json({ error: 'Не вдалося змінити роль.' });
  }
});

router.post('/users/:id/blocked', async (req: AuthRequest, res) => {
  try {
    const userId = Number(req.params.id);
    const blocked = req.body?.blocked;
    if (!Number.isInteger(userId) || userId <= 0 || typeof blocked !== 'boolean') {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }
    if (userId === req.authUser!.id) {
      res.status(400).json({ error: 'Не можна заблокувати власний акаунт.' });
      return;
    }
    const target = await store.findUserById(userId);
    if (!target || (target.role === 'superadmin' && req.authUser!.role !== 'superadmin')) {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }
    if (!canBlock(req.authUser!.role, target.role)) {
      res.status(403).json({
        error: 'Блокувати адміністраторів може лише головний адміністратор.',
      });
      return;
    }
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : '';
    if (blocked && reason.length < 3) {
      res.status(400).json({ error: 'Вкажіть причину блокування (щонайменше 3 символи).' });
      return;
    }
    const updated = await store.setUserBlocked(userId, blocked, blocked ? reason : undefined);
    if (!updated) {
      res.status(404).json({ error: 'Користувача не знайдено.' });
      return;
    }
    res.json({ user: toRow(updated) });
  } catch (err) {
    console.error('Block user error:', err);
    res.status(500).json({ error: 'Не вдалося змінити статус блокування.' });
  }
});

/* ---------- Рецепти ---------- */

router.get('/recipes', async (_req, res) => {
  try {
    const recipes = await store.listRecipes();
    res.json({
      recipes: recipes.map((r) => ({
        id: r.id,
        title: r.title,
        mealType: r.mealType,
        authorName: r.authorName,
        isPublished: r.isPublished,
        imageUrl: r.imageUrl,
      })),
    });
  } catch (err) {
    console.error('Admin list recipes error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити рецепти.' });
  }
});

// Повні дані рецепта для форми редагування (у тому числі неопублікованого).
router.get('/recipes/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    const recipe = await store.getRecipeById(id);
    if (!recipe) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    res.json({ recipe });
  } catch (err) {
    console.error('Admin get recipe error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити рецепт.' });
  }
});

// Додати рецепт від імені адміністратора (одразу можна опублікувати).
router.post('/recipes', async (req: AuthRequest, res) => {
  try {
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
    console.error('Admin create recipe error:', err);
    res.status(500).json({ error: 'Не вдалося створити рецепт.' });
  }
});

// Редагувати будь-який рецепт (автор рецепта не змінюється).
router.put('/recipes/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    const parsed = parseRecipeInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const before = await store.getRecipeById(id);
    const updated = await store.updateRecipe(id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    // Фото замінили або прибрали — старий файл більше не потрібен.
    if (before && before.imageUrl !== updated.imageUrl) await removeUploadIfUnused(before.imageUrl);
    res.json({ recipe: updated });
  } catch (err) {
    console.error('Admin update recipe error:', err);
    res.status(500).json({ error: 'Не вдалося зберегти зміни рецепта.' });
  }
});

router.post('/recipes/:id/publish', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0 || typeof req.body?.isPublished !== 'boolean') {
      res.status(400).json({ error: 'Некоректні дані запиту.' });
      return;
    }
    const updated = await store.setRecipePublishedByStaff(id, req.body.isPublished);
    if (!updated) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    res.json({ recipe: { id: updated.id, isPublished: updated.isPublished } });
  } catch (err) {
    console.error('Admin publish error:', err);
    res.status(500).json({ error: 'Не вдалося змінити видимість рецепта.' });
  }
});

router.delete('/recipes/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Некоректний рецепт.' });
      return;
    }
    const before = await store.getRecipeById(id);
    const ok = await store.deleteRecipe(id);
    if (!ok) {
      res.status(404).json({ error: 'Рецепт не знайдено.' });
      return;
    }
    await removeUploadIfUnused(before?.imageUrl);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Admin delete recipe error:', err);
    res.status(500).json({ error: 'Не вдалося видалити рецепт.' });
  }
});

export default router;
