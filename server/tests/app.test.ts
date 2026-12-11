import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

// Ізолюємо тести від робочих data/ та uploads/ та можливого PG з .env.
const originalCwd = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reciptizer-test-'));
delete process.env.DATABASE_URL;
delete process.env.PGHOST;
process.env.SESSION_SECRET = 'test-session-secret-key-123456';
process.chdir(tmpDir);

const { ingredientsMatch } = await import('../../src/utils/matching.ts');
const { estimateIngredientCost, estimateCostPerServing } = await import('../pricing.ts');
const { parseRecipeInput } = await import('../recipeInput.ts');
const { store } = await import('../store.ts');
const { default: authRoutes } = await import('../routes/authRoutes.ts');
const { default: profileRoutes } = await import('../routes/profileRoutes.ts');
const { default: pantryRoutes } = await import('../routes/pantryRoutes.ts');
const { default: recipeRoutes } = await import('../routes/recipeRoutes.ts');
const { default: mealPlanRoutes } = await import('../routes/mealPlanRoutes.ts');
const { default: adminRoutes } = await import('../routes/adminRoutes.ts');

let server: http.Server;
let baseUrl = '';

async function api(
  pathname: string,
  options: { method?: string; body?: unknown; cookie?: string; headers?: Record<string, string> } = {}
) {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.cookie) headers['Cookie'] = options.cookie;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, setCookie };
}

function cookiePair(setCookie: string | null): string {
  assert.ok(setCookie, 'Expected Set-Cookie header');
  return setCookie.split(';')[0];
}

describe('Unit checks: matching, pricing, recipeInput', () => {
  it('ingredientsMatch avoids false substring collisions and handles Ukrainian inflections', () => {
    assert.equal(ingredientsMatch('кленовий сироп', 'сир'), false);
    assert.equal(ingredientsMatch('барбарис', 'рис'), false);
    assert.equal(ingredientsMatch('медальйони з індички', 'мед'), false);
    assert.equal(ingredientsMatch('яйця курячі', 'яйце'), true);
    assert.equal(ingredientsMatch('огірки свіжі', 'огірок'), true);
    assert.equal(ingredientsMatch('грецький йогурт', 'йогурт'), true);
    assert.equal(ingredientsMatch('сир кисломолочний', 'сир фета'), false);
  });

  it('pricing handles plurals, butter, and avoids sir/syrop and med/medalyony', () => {
    const syropCost = estimateIngredientCost('кленовий сироп', 100, 'г');
    assert.equal(syropCost, 100); // кленовий сироп, а не сир
    const medalyonCost = estimateIngredientCost('медальйони зі свинини', 100, 'г');
    assert.ok(Math.abs(medalyonCost - 23.4) < 0.01); // свинина 234 грн/кг, а не мед
    const cucumberCost = estimateIngredientCost('огірки', 1000, 'г');
    assert.equal(cucumberCost, 110);
    const butterCost = estimateIngredientCost('вершкове масло', 1000, 'г');
    assert.equal(butterCost, 551);
    const avocadoToastCost = estimateCostPerServing(
      [
        { name: 'цільнозерновий хліб', quantity: 2, unit: 'скибки' },
        { name: 'авокадо', quantity: 1, unit: 'шт' },
        { name: 'яйце', quantity: 2, unit: 'шт' },
        { name: 'лимон', quantity: 0.25, unit: 'шт' },
        { name: 'кунжут', quantity: 5, unit: 'г' },
      ],
      1
    );
    assert.ok(avocadoToastCost >= 90, `Expected avocado toast >= 90, got ${avocadoToastCost}`);
  });

  it('parseRecipeInput preserves 0 macros, rejects invalid mealType and bad imageUrl', () => {
    const zeroMacros = parseRecipeInput({
      title: 'Ягідне желе без жиру',
      description: 'Легкий десерт із ягід та води з нульовим вмістом жиру.',
      mealType: 'dessert',
      prepTimeMinutes: 15,
      servings: 2,
      calories: 60,
      proteinG: 2,
      fatG: 0,
      carbsG: 12,
      estimatedCostUah: 30,
      ingredients: [{ name: 'малина', quantity: 100, unit: 'г' }],
      steps: ['Змішайте ягоди з водою і желатином.'],
      imageUrl: '/uploads/../secret.png',
    });
    assert.ok('data' in zeroMacros);
    assert.equal(zeroMacros.data.fatG, 0);
    assert.equal(zeroMacros.data.imageUrl, '');

    const badMeal = parseRecipeInput({
      title: 'Тестовий рецепт',
      description: 'Достатньо довгий опис страви для тесту.',
      mealType: 'brunch',
      ingredients: [{ name: 'яйце', quantity: 1, unit: 'шт' }],
      steps: ['Зварити яйце.'],
    });
    assert.ok('error' in badMeal);
  });
});

describe('API integration checks', () => {
  before(async () => {
    await store.init();
    const app = express();
    app.use(express.json({ limit: '200kb' }));
    app.use('/api', (req, res, next) => {
      if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
      const sourceUrl = req.headers.origin || req.headers.referer;
      if (sourceUrl) {
        let host = '';
        try {
          host = new URL(sourceUrl).host;
        } catch {
          /* ignore */
        }
        if (host !== req.headers.host) {
          res.status(403).json({ error: 'Запит з іншого сайту відхилено.' });
          return;
        }
      }
      next();
    });
    app.use('/api/auth', authRoutes);
    app.use('/api/profile', profileRoutes);
    app.use('/api/pantry', pantryRoutes);
    app.use('/api/recipes', recipeRoutes);
    app.use('/api', mealPlanRoutes);
    app.use('/api/admin', adminRoutes);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('blocks cross-site Origin and Referer on mutating requests', async () => {
    const r1 = await api('/api/auth/logout', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(r1.status, 403);

    const r2 = await api('/api/auth/logout', {
      method: 'POST',
      headers: { Referer: 'https://evil.example/attack.html' },
    });
    assert.equal(r2.status, 403);
  });

  it('supports registration, persistent logout revocation, password change, and logout-all', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Тест Користувач', email: 'user1@example.com', password: 'Strong!Password1' },
    });
    assert.equal(reg.status, 201);
    const cookie1 = cookiePair(reg.setCookie);

    const me1 = await api('/api/auth/me', { cookie: cookie1 });
    assert.equal(me1.status, 200);
    assert.equal(me1.data.user.email, 'user1@example.com');

    // Logout revokes token persistently in store
    const out = await api('/api/auth/logout', { method: 'POST', cookie: cookie1 });
    assert.equal(out.status, 200);
    const meAfterOut = await api('/api/auth/me', { cookie: cookie1 });
    assert.equal(meAfterOut.status, 401);

    // Login again and test change-password + logout-all
    const login = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'user1@example.com', password: 'Strong!Password1' },
    });
    assert.equal(login.status, 200);
    const cookie2 = cookiePair(login.setCookie);

    const chg = await api('/api/auth/change-password', {
      method: 'POST',
      cookie: cookie2,
      body: { currentPassword: 'Strong!Password1', newPassword: 'New!StrongPassword2' },
    });
    assert.equal(chg.status, 200);
    const cookie3 = cookiePair(chg.setCookie);

    // Old session cookie2 must be invalidated by sessionVersion bump
    assert.equal((await api('/api/auth/me', { cookie: cookie2 })).status, 401);
    assert.equal((await api('/api/auth/me', { cookie: cookie3 })).status, 200);

    const outAll = await api('/api/auth/logout-all', { method: 'POST', cookie: cookie3 });
    assert.equal(outAll.status, 200);
    assert.equal((await api('/api/auth/me', { cookie: cookie3 })).status, 401);
  });

  it('allows author to create, edit, and delete own recipe, and redacts hidden library recipes', async () => {
    const regA = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Автор Рецепта', email: 'author@example.com', password: 'Strong!Password1' },
    });
    const cookieA = cookiePair(regA.setCookie);

    const regB = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Читач Рецепта', email: 'reader@example.com', password: 'Strong!Password1' },
    });
    const cookieB = cookiePair(regB.setCookie);

    const created = await api('/api/recipes', {
      method: 'POST',
      cookie: cookieA,
      body: {
        title: 'Секретний авторський суп',
        description: 'Дуже смачний домашній суп із сезонних овочів.',
        mealType: 'lunch',
        prepTimeMinutes: 30,
        servings: 2,
        calories: 320,
        proteinG: 10,
        fatG: 0,
        carbsG: 50,
        estimatedCostUah: 45,
        diets: ['vegan'],
        allergens: [],
        ingredients: [{ name: 'картопля', quantity: 300, unit: 'г' }],
        steps: ['Зварити овочі до готовності.'],
        isPublished: false,
      },
    });
    assert.equal(created.status, 201);
    const recipeId = created.data.recipe.id;
    assert.equal(created.data.recipe.fatG, 0);

    // Publish so reader B can favorite it, then unpublish
    assert.equal(
      (await api(`/api/recipes/${recipeId}/publish`, { method: 'POST', cookie: cookieA, body: { isPublished: true } })).status,
      200
    );
    assert.equal(
      (await api(`/api/favorites/${recipeId}/toggle`, { method: 'POST', cookie: cookieB })).status,
      200
    );
    assert.equal(
      (await api(`/api/recipes/${recipeId}/publish`, { method: 'POST', cookie: cookieA, body: { isPublished: false } })).status,
      200
    );

    // Library for reader B must mark unavailable and redact ingredients/steps/description
    const libB = await api('/api/recipes/library', { cookie: cookieB });
    assert.equal(libB.status, 200);
    const hidden = libB.data.favorites.find((r: any) => r.id === recipeId);
    assert.ok(hidden);
    assert.equal(hidden.unavailable, true);
    assert.equal(hidden.description, '');
    assert.deepEqual(hidden.ingredients, []);
    assert.deepEqual(hidden.steps, []);

    // Reader B cannot edit or delete author A's recipe
    assert.equal(
      (await api(`/api/recipes/${recipeId}`, { method: 'DELETE', cookie: cookieB })).status,
      403
    );

    // Author A edits and deletes own recipe
    const edited = await api(`/api/recipes/${recipeId}`, {
      method: 'PUT',
      cookie: cookieA,
      body: {
        title: 'Оновлений суп автора',
        description: 'Оновлений опис чудового домашнього супу.',
        mealType: 'dinner',
        prepTimeMinutes: 35,
        servings: 2,
        calories: 350,
        proteinG: 12,
        fatG: 5,
        carbsG: 55,
        estimatedCostUah: 50,
        diets: ['vegan'],
        allergens: [],
        ingredients: [{ name: 'картопля', quantity: 400, unit: 'г' }],
        steps: ['Крок 1 оновлений.'],
      },
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.data.recipe.title, 'Оновлений суп автора');

    assert.equal(
      (await api(`/api/recipes/${recipeId}`, { method: 'DELETE', cookie: cookieA })).status,
      200
    );
  });

  it('validates commentId and clears moderationNote when un-moderating', async () => {
    const admin = await store.findUserByEmail('author@example.com');
    assert.ok(admin);
    await store.setUserRole(admin.id, 'admin');

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'author@example.com', password: 'Strong!Password1' },
    });
    const adminCookie = cookiePair(login.setCookie);

    const badPatch = await api('/api/recipes/comments/notanumber', {
      method: 'PATCH',
      cookie: adminCookie,
      body: { isModerated: true },
    });
    assert.equal(badPatch.status, 400);

    const cRes = await api('/api/recipes/1/comments', {
      method: 'POST',
      cookie: adminCookie,
      body: { content: 'Чудовий тестовий коментар!' },
    });
    assert.equal(cRes.status, 201);
    const commentId = cRes.data.comment.id;
    assert.equal(cRes.data.comment.isEdited, false);

    const hideRes = await api(`/api/recipes/comments/${commentId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { isModerated: true, moderationNote: 'Спам' },
    });
    assert.equal(hideRes.status, 200);
    assert.equal(hideRes.data.comment.isModerated, true);
    assert.equal(hideRes.data.comment.isEdited, false);

    const restoreRes = await api(`/api/recipes/comments/${commentId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { isModerated: false, moderationNote: '' },
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.data.comment.isModerated, false);
    assert.equal(restoreRes.data.comment.moderationNote, null);
    assert.equal(restoreRes.data.comment.isEdited, false);
  });
});
