import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { calculateNutritionPlan } from './nutrition.ts';
import { estimateCostPerServing, estimateRecipeCost } from './pricing.ts';
import { SEED_RECIPES } from './seedData.ts';
import type {
  ActivityLevel,
  DayOfWeek,
  DietType,
  EatingStyle,
  Gender,
  MealPlanEntry,
  MealType,
  NutritionGoal,
  Recipe,
  RecipeComment,
  RecipeRating,
  UserProfile,
  UserRecord,
  UserRole,
} from './types.ts';

interface LocalStoreData {
  nextIds: {
    users: number;
    recipes: number;
    ratings: number;
    comments: number;
    mealPlan: number;
  };
  users: UserRecord[];
  profiles: UserProfile[];
  pantry: Record<number, string[]>;
  recipes: Recipe[];
  ratings: RecipeRating[];
  favorites: Array<{ userId: number; recipeId: number }>;
  mealPlan: MealPlanEntry[];
  comments: RecipeComment[];
  revokedTokens?: Array<{ jti: string; exp: number }>;
  seedVersion?: number;
  /** Назви стартових рецептів, які адміністратор видалив (щоб вони не з'являлися знову). */
  deletedSeedTitles?: string[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const usePostgres = Boolean(process.env.DATABASE_URL || process.env.PGHOST);

let pgPool: Pool | null = null;
if (usePostgres) {
  pgPool = new Pool(
    process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL }
      : {
          host: process.env.PGHOST,
          port: Number(process.env.PGPORT || 5432),
          user: process.env.PGUSER,
          password: process.env.PGPASSWORD,
          database: process.env.PGDATABASE,
        }
  );
  pgPool.on('error', (err) => {
    console.error('PostgreSQL pool error:', err);
  });
}

async function getPgSetting(key: string): Promise<string | null> {
  const res = await pgPool!.query('SELECT value FROM app_settings WHERE key = $1', [key]);
  return res.rows[0]?.value ?? null;
}

async function setPgSetting(key: string, value: string): Promise<void> {
  await pgPool!.query(
    'INSERT INTO app_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
    [key, value]
  );
}

async function getPgDeletedSeedTitles(): Promise<string[]> {
  try {
    const parsed = JSON.parse((await getPgSetting('deleted_seed_titles')) || '[]');
    return Array.isArray(parsed) ? parsed.filter((t) => typeof t === 'string') : [];
  } catch {
    return [];
  }
}

function buildInitialData(): LocalStoreData {
  const now = new Date().toISOString();
  const recipes: Recipe[] = SEED_RECIPES.map((r, idx) => ({
    ...r,
    id: idx + 1,
    isPublished: true,
    seedTitle: r.title,
    createdAt: now,
  }));

  return {
    nextIds: {
      users: 1,
      recipes: recipes.length + 1,
      ratings: 1,
      comments: 1,
      mealPlan: 1,
    },
    users: [],
    profiles: [],
    pantry: {},
    recipes,
    ratings: [],
    favorites: [],
    mealPlan: [],
    comments: [],
    revokedTokens: [],
    seedVersion: SEED_VERSION,
    deletedSeedTitles: [],
  };
}

/** Підвищуйте цю цифру, коли додаєте/оновлюєте рецепти в SEED_RECIPES — зміни підтягнуться в існуючу базу. */
const SEED_VERSION = 4;

const SEED_TITLES = new Set(SEED_RECIPES.map((r) => r.title));

/** Назви зі старого database/seed.sql, що відрізняються від seedData.ts. */
const LEGACY_PG_SEED_TITLES: Array<[string, string]> = [
  ['Боул з куркою гриль, гречкою та яйцем пашот', 'Боул з куркою гриль, гречкою та яйцем'],
];

function migrateLocalData(data: LocalStoreData): boolean {
  let changed = false;

  // Позначаємо стартові рецепти їхньою початковою назвою: після перейменування адміном
  // вони не дублюватимуться при оновленні сідів.
  for (const r of data.recipes) {
    if (r.authorId === null && r.seedTitle === undefined && SEED_TITLES.has(r.title)) {
      r.seedTitle = r.title;
      changed = true;
    }
  }

  if ((data.seedVersion ?? 0) < SEED_VERSION) {
    const prevVersion = data.seedVersion ?? 0;
    const now = new Date().toISOString();
    const existing = new Set(data.recipes.map((r) => r.seedTitle).filter(Boolean));
    const deleted = new Set(data.deletedSeedTitles ?? []);
    for (const seed of SEED_RECIPES) {
      // Додаємо лише нові стартові рецепти. Наявні не перезаписуємо (адмін міг їх відредагувати),
      // а видалені адміністратором не повертаємо.
      if (existing.has(seed.title) || deleted.has(seed.title)) continue;
      data.recipes.push({
        ...seed,
        id: data.nextIds.recipes++,
        isPublished: true,
        seedTitle: seed.title,
        createdAt: now,
      });
    }
    if (prevVersion < 4) {
      for (const r of data.recipes) {
        if (r.authorId === null && r.ingredients.length > 0) {
          r.estimatedCostUah = estimateCostPerServing(r.ingredients, r.servings);
        }
      }
    }
    data.seedVersion = SEED_VERSION;
    changed = true;
  }

  return changed;
}

let cachedLocalData: LocalStoreData | null = null;

/**
 * Пошкоджений файл бази ніколи не перезаписується: робимо резервну копію і зупиняємо сервер,
 * щоб дані користувачів не зникли мовчки.
 */
function failOnCorruptStore(reason: string): never {
  const backup = path.join(DATA_DIR, `store.corrupt-${Date.now()}.json`);
  try {
    fs.copyFileSync(STORE_FILE, backup);
  } catch {
    /* копія не обов'язкова: оригінал однаково не чіпаємо */
  }
  throw new Error(
    `Файл бази ${STORE_FILE} пошкоджено (${reason}). Його копію збережено як ${backup}. ` +
      'Сервер не перезаписуватиме дані автоматично — відновіть файл або видаліть його, щоб почати з порожньої бази.'
  );
}

function loadLocalData(): LocalStoreData {
  if (cachedLocalData) return cachedLocalData;

  if (!fs.existsSync(STORE_FILE)) {
    const initial = buildInitialData();
    saveLocalData(initial);
    return initial;
  }

  let parsed: any;
  try {
    parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  } catch (err: any) {
    failOnCorruptStore(err?.message || 'некоректний JSON');
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users) || !Array.isArray(parsed.recipes)) {
    failOnCorruptStore('неочікувана структура даних');
  }

  // Доповнюємо відсутні розділи (старіші версії файлу), нічого не видаляючи.
  parsed.profiles ??= [];
  parsed.pantry ??= {};
  parsed.ratings ??= [];
  parsed.favorites ??= [];
  parsed.mealPlan ??= [];
  parsed.comments ??= [];
  parsed.revokedTokens ??= [];
  parsed.nextIds ??= {};
  const maxId = (list: Array<{ id: number }>) => list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  parsed.nextIds.users ??= maxId(parsed.users);
  parsed.nextIds.recipes ??= maxId(parsed.recipes);
  parsed.nextIds.ratings ??= maxId(parsed.ratings);
  parsed.nextIds.comments ??= maxId(parsed.comments);
  parsed.nextIds.mealPlan ??= maxId(parsed.mealPlan);

  const data = parsed as LocalStoreData;
  cachedLocalData = data;
  if (migrateLocalData(data)) saveLocalData(data);
  return data;
}

function saveLocalData(data: LocalStoreData): void {
  cachedLocalData = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.error('Failed to persist local store:', err);
  }
}

const revokedTokenCache = new Map<string, number>();

function pruneRevokedCache(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokenCache) {
    if (exp < now) revokedTokenCache.delete(jti);
  }
}

setInterval(pruneRevokedCache, 10 * 60 * 1000).unref();

export function buildDefaultProfile(userId: number, name: string): UserProfile {
  const defaults = {
    gender: 'female' as Gender,
    age: 28,
    heightCm: 168,
    weightKg: 62,
    activityLevel: 'moderate' as ActivityLevel,
    nutritionGoal: 'healthy_eating' as NutritionGoal,
    eatingStyle: 'balanced' as EatingStyle,
    diet: 'standard' as DietType,
    allergies: [] as string[],
    foodPreferences: [] as string[],
  };
  const plan = calculateNutritionPlan(defaults);
  return {
    userId,
    name,
    ...defaults,
    plan,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Вартість рецепта завжди рахується за його продуктами й актуальними цінами (server/pricing.ts):
 * загальна сума, ціна порції та вартість кожного інгредієнта.
 */
function withComputedCost(recipe: Recipe): Recipe {
  if (!recipe.ingredients || recipe.ingredients.length === 0) return recipe;
  const cost = estimateRecipeCost(recipe.ingredients, recipe.servings);
  return {
    ...recipe,
    estimatedCostUah: cost.perServingUah,
    estimatedTotalCostUah: cost.totalUah,
    ingredients: recipe.ingredients.map((ing, i) => ({ ...ing, costUah: cost.itemsUah[i] })),
  };
}

function mapPgRecipeRow(row: any, ingredients: any[]): Recipe {
  return withComputedCost(mapPgRecipeRowRaw(row, ingredients));
}

function mapPgRecipeRowRaw(row: any, ingredients: any[]): Recipe {
  return {
    id: Number(row.id),
    authorId: row.author_id ? Number(row.author_id) : null,
    authorName: row.author_name || 'Шеф Reciptizer',
    title: row.title,
    description: row.description,
    imageUrl: row.image_url,
    mealType: row.meal_type,
    prepTimeMinutes: Number(row.prep_time_minutes),
    servings: Number(row.servings),
    calories: Number(row.calories),
    proteinG: Number(row.protein_g),
    fatG: Number(row.fat_g),
    carbsG: Number(row.carbs_g),
    estimatedCostUah: Number(row.estimated_cost_uah),
    diets: Array.isArray(row.diets) ? row.diets : [],
    allergens: Array.isArray(row.allergens) ? row.allergens : [],
    steps: Array.isArray(row.steps) ? row.steps : [],
    isPublished: row.is_published !== false,
    seedTitle: row.seed_title ?? null,
    ingredients: ingredients.map((ing) => ({
      id: Number(ing.id),
      name: ing.name,
      quantity: Number(ing.quantity),
      unit: ing.unit,
    })),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

type Queryable = { query: (text: string, params?: unknown[]) => Promise<unknown> };

/** Записує профіль у PostgreSQL (через пул або всередині транзакції). */
async function writeProfilePg(db: Queryable, fullProfile: UserProfile): Promise<void> {
  const userId = fullProfile.userId;
  await db.query(
    `INSERT INTO user_profiles (
           user_id, name, gender, age, height_cm, weight_kg, activity_level,
           nutrition_goal, eating_style, diet, allergies, food_preferences,
           recommended_diet, recommended_calories, recommended_protein_g,
           recommended_fat_g, recommended_carbs_g, recommended_meals_per_day, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,$15,$16,$17,$18,NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           name = EXCLUDED.name,
           gender = EXCLUDED.gender,
           age = EXCLUDED.age,
           height_cm = EXCLUDED.height_cm,
           weight_kg = EXCLUDED.weight_kg,
           activity_level = EXCLUDED.activity_level,
           nutrition_goal = EXCLUDED.nutrition_goal,
           eating_style = EXCLUDED.eating_style,
           diet = EXCLUDED.diet,
           allergies = EXCLUDED.allergies,
           food_preferences = EXCLUDED.food_preferences,
           recommended_diet = EXCLUDED.recommended_diet,
           recommended_calories = EXCLUDED.recommended_calories,
           recommended_protein_g = EXCLUDED.recommended_protein_g,
           recommended_fat_g = EXCLUDED.recommended_fat_g,
           recommended_carbs_g = EXCLUDED.recommended_carbs_g,
           recommended_meals_per_day = EXCLUDED.recommended_meals_per_day,
           updated_at = NOW()`,
        [
          userId,
          fullProfile.name,
          fullProfile.gender,
          fullProfile.age,
          fullProfile.heightCm,
          fullProfile.weightKg,
          fullProfile.activityLevel,
          fullProfile.nutritionGoal,
          fullProfile.eatingStyle,
          fullProfile.diet,
          JSON.stringify(fullProfile.allergies),
          JSON.stringify(fullProfile.foodPreferences),
          fullProfile.plan.recommendedDiet,
          fullProfile.plan.recommendedCalories,
          fullProfile.plan.recommendedProteinG,
          fullProfile.plan.recommendedFatG,
          fullProfile.plan.recommendedCarbsG,
          fullProfile.plan.recommendedMealsPerDay,
        ]
  );
}

const USER_COLS =
  'id, email, password_hash, password_salt, name, role, is_blocked, block_reason, session_version, created_at';

function mapUserRow(r: any): UserRecord {
  return {
    id: Number(r.id),
    email: r.email,
    passwordHash: r.password_hash,
    passwordSalt: r.password_salt,
    name: r.name,
    role: r.role as UserRole,
    blocked: Boolean(r.is_blocked),
    blockReason: r.block_reason || undefined,
    sessionVersion: Number(r.session_version) || 0,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export const store = {
  /**
   * Підготовка сховища під час запуску сервера.
   * PostgreSQL: застосовує database/schema.sql (ідемпотентно) і додає стартові рецепти.
   * JSON: перевіряє та завантажує data/store.json.
   */
  async init(): Promise<void> {
    if (!pgPool) {
      const data = loadLocalData();
      const now = Date.now();
      const active = (data.revokedTokens ?? []).filter((t) => t.exp >= now);
      if (active.length !== (data.revokedTokens ?? []).length) {
        data.revokedTokens = active;
        saveLocalData(data);
      }
      for (const t of active) revokedTokenCache.set(t.jti, t.exp);
      return;
    }
    const schemaFile = path.resolve(process.cwd(), 'database', 'schema.sql');
    await pgPool.query(fs.readFileSync(schemaFile, 'utf8'));

    const now = Date.now();
    await pgPool.query('DELETE FROM revoked_tokens WHERE expires_at < $1', [now]);
    const revokedRes = await pgPool.query('SELECT jti, expires_at FROM revoked_tokens');
    for (const row of revokedRes.rows) {
      revokedTokenCache.set(String(row.jti), Number(row.expires_at));
    }

    // Старі бази: позначаємо вже наявні стартові рецепти. Колишній database/seed.sql
    // використовував іншу назву для одного з них — зіставляємо її, щоб не було дубліката.
    for (const [legacyTitle, seedTitle] of LEGACY_PG_SEED_TITLES) {
      await pgPool.query(
        'UPDATE recipes SET seed_title = $2 WHERE author_id IS NULL AND seed_title IS NULL AND title = $1',
        [legacyTitle, seedTitle]
      );
    }
    await pgPool.query(
      'UPDATE recipes SET seed_title = title WHERE author_id IS NULL AND seed_title IS NULL AND title = ANY($1)',
      [[...SEED_TITLES]]
    );

    const version = Number((await getPgSetting('seed_version')) || 0);
    if (version < SEED_VERSION) {
      const deleted = new Set(await getPgDeletedSeedTitles());
      const res = await pgPool.query('SELECT seed_title FROM recipes WHERE seed_title IS NOT NULL');
      const existing = new Set(res.rows.map((r) => r.seed_title));
      let added = 0;
      for (const seed of SEED_RECIPES) {
        if (existing.has(seed.title) || deleted.has(seed.title)) continue;
        await this.createRecipe({ ...seed, isPublished: true, seedTitle: seed.title });
        added += 1;
      }
      if (version < 4) {
        const seedRows = await pgPool.query('SELECT id, servings FROM recipes WHERE author_id IS NULL');
        const ingRows = await pgPool.query('SELECT recipe_id, name, quantity, unit FROM recipe_ingredients');
        const ingsByRecipe = new Map<number, Array<{ name: string; quantity: number; unit: string }>>();
        for (const ing of ingRows.rows) {
          const rid = Number(ing.recipe_id);
          const list = ingsByRecipe.get(rid) ?? [];
          list.push({ name: ing.name, quantity: Number(ing.quantity), unit: ing.unit });
          ingsByRecipe.set(rid, list);
        }
        for (const row of seedRows.rows) {
          const rid = Number(row.id);
          const ings = ingsByRecipe.get(rid);
          if (!ings || ings.length === 0) continue;
          const cost = estimateCostPerServing(ings, Number(row.servings) || 1);
          await pgPool.query('UPDATE recipes SET estimated_cost_uah = $1 WHERE id = $2', [cost, rid]);
        }
      }
      await setPgSetting('seed_version', String(SEED_VERSION));
      if (added > 0) console.log(`[db] Додано стартових рецептів: ${added}.`);
    }
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT ${USER_COLS} FROM users WHERE LOWER(email) = $1 LIMIT 1`,
        [normalized]
      );
      if (!res.rows[0]) return null;
      const r = res.rows[0];
      return mapUserRow(r);
    }
    const data = loadLocalData();
    return data.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: number): Promise<UserRecord | null> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT ${USER_COLS} FROM users WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (!res.rows[0]) return null;
      const r = res.rows[0];
      return mapUserRow(r);
    }
    const data = loadLocalData();
    return data.users.find((u) => u.id === id) || null;
  },

  async createUser(input: {
    email: string;
    passwordHash: string;
    passwordSalt: string;
    name: string;
    role?: UserRole;
  }): Promise<UserRecord> {
    const email = input.email.trim().toLowerCase();
    const role: UserRole = input.role || 'user';
    if (pgPool) {
      // Користувач і його профіль створюються в одній транзакції: без «осиротілих» акаунтів.
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        const res = await client.query(
          `INSERT INTO users (email, password_hash, password_salt, name, role)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING ${USER_COLS}`,
          [email, input.passwordHash, input.passwordSalt, input.name.trim(), role]
        );
        const user: UserRecord = mapUserRow(res.rows[0]);
        await writeProfilePg(client, buildDefaultProfile(user.id, user.name));
        await client.query('COMMIT');
        return user;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    const data = loadLocalData();
    const user: UserRecord = {
      id: data.nextIds.users++,
      email,
      passwordHash: input.passwordHash,
      passwordSalt: input.passwordSalt,
      name: input.name.trim(),
      role,
      sessionVersion: 0,
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    data.profiles.push(buildDefaultProfile(user.id, user.name));
    data.pantry[user.id] = [];
    saveLocalData(data);
    return user;
  },

  async listUsers(): Promise<UserRecord[]> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT ${USER_COLS} FROM users ORDER BY id ASC`
      );
      return res.rows.map((r) => (mapUserRow(r)));
    }
    return [...loadLocalData().users].sort((a, b) => a.id - b.id);
  },

  async setRecipeImage(recipeId: number, imageUrl: string): Promise<void> {
    if (pgPool) {
      await pgPool.query('UPDATE recipes SET image_url = $1 WHERE id = $2', [imageUrl, recipeId]);
      return;
    }
    const data = loadLocalData();
    const recipe = data.recipes.find((r) => r.id === recipeId);
    if (!recipe) return;
    recipe.imageUrl = imageUrl;
    saveLocalData(data);
  },

  async setUserBlocked(
    userId: number,
    blocked: boolean,
    reason?: string
  ): Promise<UserRecord | null> {
    if (pgPool) {
      await pgPool.query('UPDATE users SET is_blocked = $1, block_reason = $2 WHERE id = $3', [
        blocked,
        blocked ? reason || null : null,
        userId,
      ]);
      return this.findUserById(userId);
    }
    const data = loadLocalData();
    const user = data.users.find((u) => u.id === userId);
    if (!user) return null;
    user.blocked = blocked;
    user.blockReason = blocked ? reason : undefined;
    saveLocalData(data);
    return user;
  },

  async revokeToken(jti: string, exp: number): Promise<void> {
    revokedTokenCache.set(jti, exp);
    if (pgPool) {
      await pgPool.query(
        'INSERT INTO revoked_tokens (jti, expires_at) VALUES ($1, $2) ON CONFLICT (jti) DO UPDATE SET expires_at = EXCLUDED.expires_at',
        [jti, exp]
      );
      return;
    }
    const data = loadLocalData();
    const now = Date.now();
    data.revokedTokens = [
      ...(data.revokedTokens ?? []).filter((t) => t.exp >= now && t.jti !== jti),
      { jti, exp },
    ];
    saveLocalData(data);
  },

  isTokenRevoked(jti: string): boolean {
    const exp = revokedTokenCache.get(jti);
    if (!exp) return false;
    if (exp < Date.now()) {
      revokedTokenCache.delete(jti);
      return false;
    }
    return true;
  },

  async invalidateUserSessions(userId: number): Promise<boolean> {
    if (pgPool) {
      const res = await pgPool.query(
        'UPDATE users SET session_version = session_version + 1 WHERE id = $1',
        [userId]
      );
      return (res.rowCount ?? 0) > 0;
    }
    const data = loadLocalData();
    const user = data.users.find((u) => u.id === userId);
    if (!user) return false;
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    saveLocalData(data);
    return true;
  },

  async updateUserPassword(userId: number, hash: string, salt: string): Promise<boolean> {
    if (pgPool) {
      const res = await pgPool.query(
        'UPDATE users SET password_hash = $1, password_salt = $2, session_version = session_version + 1 WHERE id = $3',
        [hash, salt, userId]
      );
      return (res.rowCount ?? 0) > 0;
    }
    const data = loadLocalData();
    const user = data.users.find((u) => u.id === userId);
    if (!user) return false;
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    saveLocalData(data);
    return true;
  },

  async deleteRecipe(recipeId: number): Promise<boolean> {
    if (pgPool) {
      const res = await pgPool.query('DELETE FROM recipes WHERE id = $1 RETURNING seed_title', [recipeId]);
      if (!res.rows[0]) return false;
      const seedTitle = res.rows[0].seed_title;
      if (seedTitle) {
        const deleted = new Set(await getPgDeletedSeedTitles());
        deleted.add(seedTitle);
        await setPgSetting('deleted_seed_titles', JSON.stringify([...deleted]));
      }
      return true;
    }
    const data = loadLocalData();
    const target = data.recipes.find((r) => r.id === recipeId);
    if (!target) return false;
    data.recipes = data.recipes.filter((r) => r.id !== recipeId);
    // Видалений стартовий рецепт більше не повертається при оновленні сідів.
    if (target.seedTitle) {
      data.deletedSeedTitles = Array.from(new Set([...(data.deletedSeedTitles ?? []), target.seedTitle]));
    }
    data.ratings = data.ratings.filter((r) => r.recipeId !== recipeId);
    data.favorites = data.favorites.filter((f) => f.recipeId !== recipeId);
    data.mealPlan = data.mealPlan.filter((m) => m.recipeId !== recipeId);
    data.comments = data.comments.filter((c) => c.recipeId !== recipeId);
    saveLocalData(data);
    return true;
  },

  /** Адмін-панель: змінити видимість будь-якого рецепта (адміністратор або головний адміністратор). */
  async setRecipePublishedByStaff(recipeId: number, isPublished: boolean): Promise<Recipe | null> {
    if (pgPool) {
      const res = await pgPool.query('UPDATE recipes SET is_published = $1 WHERE id = $2 RETURNING id', [
        isPublished,
        recipeId,
      ]);
      if (!res.rows[0]) return null;
      return this.getRecipeById(recipeId);
    }
    const data = loadLocalData();
    const recipe = data.recipes.find((r) => r.id === recipeId);
    if (!recipe) return null;
    recipe.isPublished = isPublished;
    saveLocalData(data);
    return recipe;
  },

  async setUserRole(userId: number, role: UserRole): Promise<UserRecord | null> {
    if (pgPool) {
      const res = await pgPool.query(
        `UPDATE users SET role = $1 WHERE id = $2 RETURNING ${USER_COLS}`,
        [role, userId]
      );
      if (!res.rows[0]) return null;
      const r = res.rows[0];
      return mapUserRow(r);
    }
    const data = loadLocalData();
    const user = data.users.find((u) => u.id === userId);
    if (!user) return null;
    user.role = role;
    saveLocalData(data);
    return user;
  },

  async getProfile(userId: number): Promise<UserProfile> {
    if (pgPool) {
      const res = await pgPool.query('SELECT * FROM user_profiles WHERE user_id = $1 LIMIT 1', [
        userId,
      ]);
      if (res.rows[0]) {
        const r = res.rows[0];
        const plan = calculateNutritionPlan({
          gender: r.gender,
          age: Number(r.age),
          heightCm: Number(r.height_cm),
          weightKg: Number(r.weight_kg),
          activityLevel: r.activity_level,
          nutritionGoal: r.nutrition_goal,
          eatingStyle: r.eating_style,
          diet: r.diet,
          allergies: Array.isArray(r.allergies) ? r.allergies : [],
        });
        return {
          userId: Number(r.user_id),
          name: r.name,
          gender: r.gender,
          age: Number(r.age),
          heightCm: Number(r.height_cm),
          weightKg: Number(r.weight_kg),
          activityLevel: r.activity_level,
          nutritionGoal: r.nutrition_goal,
          eatingStyle: r.eating_style,
          diet: r.diet,
          allergies: Array.isArray(r.allergies) ? r.allergies : [],
          foodPreferences: Array.isArray(r.food_preferences) ? r.food_preferences : [],
          plan,
          updatedAt: new Date(r.updated_at).toISOString(),
        };
      }
      const user = await this.findUserById(userId);
      const fallback = buildDefaultProfile(userId, user?.name || 'Користувач');
      return this.upsertProfile(userId, fallback);
    }

    const data = loadLocalData();
    let profile = data.profiles.find((p) => p.userId === userId);
    if (!profile) {
      const user = data.users.find((u) => u.id === userId);
      profile = buildDefaultProfile(userId, user?.name || 'Користувач');
      data.profiles.push(profile);
      saveLocalData(data);
    }
    return profile;
  },

  async upsertProfile(
    userId: number,
    input: Partial<Omit<UserProfile, 'userId' | 'plan' | 'updatedAt'>>
  ): Promise<UserProfile> {
    let current: UserProfile;
    if (pgPool) {
      const existingRes = await pgPool.query('SELECT * FROM user_profiles WHERE user_id = $1 LIMIT 1', [
        userId,
      ]);
      if (existingRes.rows[0]) {
        const r = existingRes.rows[0];
        const base = {
          gender: r.gender as Gender,
          age: Number(r.age),
          heightCm: Number(r.height_cm),
          weightKg: Number(r.weight_kg),
          activityLevel: r.activity_level as ActivityLevel,
          nutritionGoal: r.nutrition_goal as NutritionGoal,
          eatingStyle: r.eating_style as EatingStyle,
          diet: r.diet as DietType,
          allergies: Array.isArray(r.allergies) ? r.allergies : [],
          foodPreferences: Array.isArray(r.food_preferences) ? r.food_preferences : [],
        };
        current = {
          userId: Number(r.user_id),
          name: r.name,
          ...base,
          plan: calculateNutritionPlan(base),
          updatedAt: new Date(r.updated_at).toISOString(),
        };
      } else {
        const user = await this.findUserById(userId);
        current = buildDefaultProfile(userId, input.name || user?.name || 'Користувач');
      }
    } else {
      current =
        loadLocalData().profiles.find((p) => p.userId === userId) ||
        buildDefaultProfile(userId, input.name || 'Користувач');
    }

    const merged = {
      name: (input.name ?? current.name ?? 'Користувач').trim(),
      gender: (input.gender ?? current.gender) as Gender,
      age: Number(input.age ?? current.age),
      heightCm: Number(input.heightCm ?? current.heightCm),
      weightKg: Number(input.weightKg ?? current.weightKg),
      activityLevel: (input.activityLevel ?? current.activityLevel) as ActivityLevel,
      nutritionGoal: (input.nutritionGoal ?? current.nutritionGoal) as NutritionGoal,
      eatingStyle: (input.eatingStyle ?? current.eatingStyle) as EatingStyle,
      diet: (input.diet ?? current.diet) as DietType,
      allergies: Array.isArray(input.allergies) ? input.allergies : current.allergies,
      foodPreferences: Array.isArray(input.foodPreferences)
        ? input.foodPreferences
        : current.foodPreferences,
    };

    const plan = calculateNutritionPlan(merged);
    const updatedAt = new Date().toISOString();
    const fullProfile: UserProfile = {
      userId,
      ...merged,
      plan,
      updatedAt,
    };

    if (pgPool) {
      await writeProfilePg(pgPool, fullProfile);
      await pgPool.query('UPDATE users SET name = $1 WHERE id = $2', [fullProfile.name, userId]);
      return fullProfile;
    }

    const data = loadLocalData();
    const idx = data.profiles.findIndex((p) => p.userId === userId);
    if (idx >= 0) {
      data.profiles[idx] = fullProfile;
    } else {
      data.profiles.push(fullProfile);
    }
    const user = data.users.find((u) => u.id === userId);
    if (user) {
      user.name = fullProfile.name;
    }
    // У JSON-режимі ім'я зберігається копією — оновлюємо його в рецептах і коментарях.
    for (const r of data.recipes) if (r.authorId === userId) r.authorName = fullProfile.name;
    for (const c of data.comments) if (c.userId === userId) c.userName = fullProfile.name;
    saveLocalData(data);
    return fullProfile;
  },

  async getPantry(userId: number): Promise<string[]> {
    if (pgPool) {
      const res = await pgPool.query(
        'SELECT ingredient_name FROM user_pantry WHERE user_id = $1 ORDER BY ingredient_name ASC',
        [userId]
      );
      return res.rows.map((r) => r.ingredient_name);
    }
    const data = loadLocalData();
    return data.pantry[userId] || [];
  },

  async setPantry(userId: number, items: string[]): Promise<string[]> {
    const normalized = Array.from(
      new Set(
        items
          .map((item) => item.trim().toLowerCase())
          .filter((item) => item.length > 0)
      )
    );
    if (pgPool) {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM user_pantry WHERE user_id = $1', [userId]);
        if (normalized.length > 0) {
          await client.query(
            'INSERT INTO user_pantry (user_id, ingredient_name) SELECT $1, x FROM UNNEST($2::text[]) AS t(x)',
            [userId, normalized]
          );
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return normalized;
    }

    const data = loadLocalData();
    data.pantry[userId] = normalized;
    saveLocalData(data);
    return normalized;
  },

  async listRecipes(): Promise<Recipe[]> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT r.*, u.name AS author_name
         FROM recipes r
         LEFT JOIN users u ON u.id = r.author_id
         ORDER BY r.id DESC`
      );
      const ingRes = await pgPool.query('SELECT * FROM recipe_ingredients ORDER BY id ASC');
      const byRecipe = new Map<number, any[]>();
      for (const row of ingRes.rows) {
        const list = byRecipe.get(Number(row.recipe_id)) || [];
        list.push(row);
        byRecipe.set(Number(row.recipe_id), list);
      }
      return res.rows.map((row) => mapPgRecipeRow(row, byRecipe.get(Number(row.id)) || []));
    }
    const data = loadLocalData();
    return [...data.recipes]
      .map((r) => withComputedCost({ ...r, isPublished: r.isPublished !== false }))
      .sort((a, b) => b.id - a.id);
  },

  async listMyRecipes(userId: number): Promise<Recipe[]> {
    const all = await this.listRecipes();
    return all.filter((r) => r.authorId === userId);
  },

  async getRecipeById(recipeId: number): Promise<Recipe | null> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT r.*, u.name AS author_name
         FROM recipes r
         LEFT JOIN users u ON u.id = r.author_id
         WHERE r.id = $1 LIMIT 1`,
        [recipeId]
      );
      if (!res.rows[0]) return null;
      const ingRes = await pgPool.query(
        'SELECT * FROM recipe_ingredients WHERE recipe_id = $1 ORDER BY id ASC',
        [recipeId]
      );
      return mapPgRecipeRow(res.rows[0], ingRes.rows);
    }
    const data = loadLocalData();
    const found = data.recipes.find((r) => r.id === recipeId);
    return found ? withComputedCost({ ...found, isPublished: found.isPublished !== false }) : null;
  },

  async createRecipe(input: Omit<Recipe, 'id' | 'createdAt'>): Promise<Recipe> {
    if (pgPool) {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        const res = await client.query(
          `INSERT INTO recipes (
             author_id, title, description, image_url, meal_type, prep_time_minutes,
             servings, calories, protein_g, fat_g, carbs_g, estimated_cost_uah,
             diets, allergens, steps, is_published, seed_title
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15::jsonb,$16,$17)
           RETURNING *`,
          [
            input.authorId,
            input.title,
            input.description,
            input.imageUrl,
            input.mealType,
            input.prepTimeMinutes,
            input.servings,
            input.calories,
            input.proteinG,
            input.fatG,
            input.carbsG,
            input.estimatedCostUah,
            JSON.stringify(input.diets),
            JSON.stringify(input.allergens),
            JSON.stringify(input.steps),
            input.isPublished,
            input.seedTitle ?? null,
          ]
        );
        const createdRow = res.rows[0];
        const insertedIngs: any[] = [];
        for (const ing of input.ingredients) {
          const ingRes = await client.query(
            'INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit) VALUES ($1,$2,$3,$4) RETURNING *',
            [createdRow.id, ing.name.trim(), ing.quantity, ing.unit.trim()]
          );
          insertedIngs.push(ingRes.rows[0]);
        }
        await client.query('COMMIT');
        return mapPgRecipeRow(
          { ...createdRow, author_name: input.authorName },
          insertedIngs
        );
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    const data = loadLocalData();
    const created: Recipe = {
      ...input,
      id: data.nextIds.recipes++,
      createdAt: new Date().toISOString(),
    };
    data.recipes.push(created);
    saveLocalData(data);
    return created;
  },

  /** Редагування рецепта адміністратором: оновлює поля та повністю замінює список інгредієнтів. */
  async updateRecipe(
    recipeId: number,
    input: Omit<Recipe, 'id' | 'createdAt' | 'authorId' | 'authorName'>
  ): Promise<Recipe | null> {
    if (pgPool) {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        const res = await client.query(
          `UPDATE recipes SET
             title = $1, description = $2, image_url = $3, meal_type = $4, prep_time_minutes = $5,
             servings = $6, calories = $7, protein_g = $8, fat_g = $9, carbs_g = $10,
             estimated_cost_uah = $11, diets = $12::jsonb, allergens = $13::jsonb, steps = $14::jsonb,
             is_published = $15
           WHERE id = $16
           RETURNING id`,
          [
            input.title,
            input.description,
            input.imageUrl,
            input.mealType,
            input.prepTimeMinutes,
            input.servings,
            input.calories,
            input.proteinG,
            input.fatG,
            input.carbsG,
            input.estimatedCostUah,
            JSON.stringify(input.diets),
            JSON.stringify(input.allergens),
            JSON.stringify(input.steps),
            input.isPublished,
            recipeId,
          ]
        );
        if (!res.rows[0]) {
          await client.query('ROLLBACK');
          return null;
        }
        await client.query('DELETE FROM recipe_ingredients WHERE recipe_id = $1', [recipeId]);
        for (const ing of input.ingredients) {
          await client.query(
            'INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit) VALUES ($1,$2,$3,$4)',
            [recipeId, ing.name.trim(), ing.quantity, ing.unit.trim()]
          );
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return this.getRecipeById(recipeId);
    }

    const data = loadLocalData();
    const recipe = data.recipes.find((r) => r.id === recipeId);
    if (!recipe) return null;
    Object.assign(recipe, input);
    saveLocalData(data);
    return { ...recipe };
  },

  async setRecipePublished(
    recipeId: number,
    userId: number,
    isPublished: boolean
  ): Promise<Recipe | null> {
    if (pgPool) {
      const res = await pgPool.query(
        'UPDATE recipes SET is_published = $1 WHERE id = $2 AND author_id = $3 RETURNING id',
        [isPublished, recipeId, userId]
      );
      if (!res.rows[0]) return null;
      return this.getRecipeById(recipeId);
    }

    const data = loadLocalData();
    const recipe = data.recipes.find((r) => r.id === recipeId && r.authorId === userId);
    if (!recipe) return null;
    recipe.isPublished = isPublished;
    saveLocalData(data);
    return recipe;
  },

  async getAllRatings(): Promise<RecipeRating[]> {
    if (pgPool) {
      const res = await pgPool.query('SELECT * FROM recipe_ratings');
      return res.rows.map((r) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        recipeId: Number(r.recipe_id),
        rating: Number(r.rating),
        updatedAt: new Date(r.updated_at).toISOString(),
      }));
    }
    return loadLocalData().ratings;
  },

  async getRatingsForRecipe(recipeId: number): Promise<RecipeRating[]> {
    if (pgPool) {
      const res = await pgPool.query('SELECT * FROM recipe_ratings WHERE recipe_id = $1', [
        recipeId,
      ]);
      return res.rows.map((r) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        recipeId: Number(r.recipe_id),
        rating: Number(r.rating),
        updatedAt: new Date(r.updated_at).toISOString(),
      }));
    }
    return loadLocalData().ratings.filter((r) => r.recipeId === recipeId);
  },

  async upsertRating(userId: number, recipeId: number, rating: number): Promise<RecipeRating> {
    if (pgPool) {
      const res = await pgPool.query(
        `INSERT INTO recipe_ratings (user_id, recipe_id, rating, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (user_id, recipe_id) DO UPDATE SET
           rating = EXCLUDED.rating,
           updated_at = NOW()
         RETURNING *`,
        [userId, recipeId, rating]
      );
      const r = res.rows[0];
      return {
        id: Number(r.id),
        userId: Number(r.user_id),
        recipeId: Number(r.recipe_id),
        rating: Number(r.rating),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    }

    const data = loadLocalData();
    const existing = data.ratings.find((r) => r.userId === userId && r.recipeId === recipeId);
    const now = new Date().toISOString();
    if (existing) {
      existing.rating = rating;
      existing.updatedAt = now;
      saveLocalData(data);
      return existing;
    }
    const created: RecipeRating = {
      id: data.nextIds.ratings++,
      userId,
      recipeId,
      rating,
      updatedAt: now,
    };
    data.ratings.push(created);
    saveLocalData(data);
    return created;
  },

  async getFavorites(userId: number): Promise<number[]> {
    if (pgPool) {
      const res = await pgPool.query('SELECT recipe_id FROM favorites WHERE user_id = $1', [
        userId,
      ]);
      return res.rows.map((r) => Number(r.recipe_id));
    }
    return loadLocalData()
      .favorites.filter((f) => f.userId === userId)
      .map((f) => f.recipeId);
  },

  async toggleFavorite(userId: number, recipeId: number): Promise<{ isFavorite: boolean }> {
    if (pgPool) {
      const exists = await pgPool.query(
        'SELECT 1 FROM favorites WHERE user_id = $1 AND recipe_id = $2',
        [userId, recipeId]
      );
      if (exists.rowCount && exists.rowCount > 0) {
        await pgPool.query('DELETE FROM favorites WHERE user_id = $1 AND recipe_id = $2', [
          userId,
          recipeId,
        ]);
        return { isFavorite: false };
      }
      await pgPool.query('INSERT INTO favorites (user_id, recipe_id) VALUES ($1, $2)', [
        userId,
        recipeId,
      ]);
      return { isFavorite: true };
    }

    const data = loadLocalData();
    const idx = data.favorites.findIndex(
      (f) => f.userId === userId && f.recipeId === recipeId
    );
    if (idx >= 0) {
      data.favorites.splice(idx, 1);
      saveLocalData(data);
      return { isFavorite: false };
    }
    data.favorites.push({ userId, recipeId });
    saveLocalData(data);
    return { isFavorite: true };
  },

  async getMealPlan(userId: number): Promise<MealPlanEntry[]> {
    if (pgPool) {
      const res = await pgPool.query(
        'SELECT * FROM meal_plan_entries WHERE user_id = $1 ORDER BY id ASC',
        [userId]
      );
      return res.rows.map((r) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        recipeId: Number(r.recipe_id),
        dayOfWeek: r.day_of_week as DayOfWeek,
        mealSlot: r.meal_slot as MealType,
        servings: Number(r.servings),
        createdAt: new Date(r.created_at).toISOString(),
      }));
    }
    return loadLocalData().mealPlan.filter((m) => m.userId === userId);
  },

  async addMealPlanEntry(input: {
    userId: number;
    recipeId: number;
    dayOfWeek: DayOfWeek;
    mealSlot: MealType;
    servings: number;
  }): Promise<MealPlanEntry> {
    if (pgPool) {
      const res = await pgPool.query(
        `INSERT INTO meal_plan_entries (user_id, recipe_id, day_of_week, meal_slot, servings)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [input.userId, input.recipeId, input.dayOfWeek, input.mealSlot, input.servings]
      );
      const r = res.rows[0];
      return {
        id: Number(r.id),
        userId: Number(r.user_id),
        recipeId: Number(r.recipe_id),
        dayOfWeek: r.day_of_week as DayOfWeek,
        mealSlot: r.meal_slot as MealType,
        servings: Number(r.servings),
        createdAt: new Date(r.created_at).toISOString(),
      };
    }

    const data = loadLocalData();
    const created: MealPlanEntry = {
      id: data.nextIds.mealPlan++,
      userId: input.userId,
      recipeId: input.recipeId,
      dayOfWeek: input.dayOfWeek,
      mealSlot: input.mealSlot,
      servings: input.servings,
      createdAt: new Date().toISOString(),
    };
    data.mealPlan.push(created);
    saveLocalData(data);
    return created;
  },

  async removeMealPlanEntry(userId: number, entryId: number): Promise<boolean> {
    if (pgPool) {
      const res = await pgPool.query(
        'DELETE FROM meal_plan_entries WHERE id = $1 AND user_id = $2',
        [entryId, userId]
      );
      return (res.rowCount || 0) > 0;
    }
    const data = loadLocalData();
    const idx = data.mealPlan.findIndex((m) => m.id === entryId && m.userId === userId);
    if (idx < 0) return false;
    data.mealPlan.splice(idx, 1);
    saveLocalData(data);
    return true;
  },

  async getCommentsForRecipe(recipeId: number): Promise<RecipeComment[]> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT c.*, u.name AS user_name
         FROM recipe_comments c
         JOIN users u ON u.id = c.user_id
         WHERE c.recipe_id = $1
         ORDER BY c.created_at DESC`,
        [recipeId]
      );
      return res.rows.map((r) => ({
        id: Number(r.id),
        recipeId: Number(r.recipe_id),
        userId: Number(r.user_id),
        userName: r.user_name,
        content: r.content,
        isModerated: Boolean(r.is_moderated),
        moderationNote: r.moderation_note || null,
        isEdited: Boolean(r.is_edited),
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      }));
    }
    const data = loadLocalData();
    return data.comments
      .filter((c) => c.recipeId === recipeId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getAllComments(): Promise<Array<RecipeComment & { recipeTitle: string }>> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT c.*, u.name AS user_name, rec.title AS recipe_title
         FROM recipe_comments c
         JOIN users u ON u.id = c.user_id
         JOIN recipes rec ON rec.id = c.recipe_id
         ORDER BY c.created_at DESC`
      );
      return res.rows.map((r) => ({
        id: Number(r.id),
        recipeId: Number(r.recipe_id),
        recipeTitle: r.recipe_title,
        userId: Number(r.user_id),
        userName: r.user_name,
        content: r.content,
        isModerated: Boolean(r.is_moderated),
        moderationNote: r.moderation_note || null,
        isEdited: Boolean(r.is_edited),
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      }));
    }
    const data = loadLocalData();
    return [...data.comments]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({
        ...c,
        recipeTitle: data.recipes.find((r) => r.id === c.recipeId)?.title || 'Рецепт',
      }));
  },

  async createComment(userId: number, userName: string, recipeId: number, content: string): Promise<RecipeComment> {
    if (pgPool) {
      const res = await pgPool.query(
        `INSERT INTO recipe_comments (recipe_id, user_id, content)
         VALUES ($1, $2, $3) RETURNING *`,
        [recipeId, userId, content]
      );
      const r = res.rows[0];
      return {
        id: Number(r.id),
        recipeId: Number(r.recipe_id),
        userId: Number(r.user_id),
        userName,
        content: r.content,
        isModerated: Boolean(r.is_moderated),
        moderationNote: r.moderation_note || null,
        isEdited: Boolean(r.is_edited),
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    }

    const data = loadLocalData();
    const now = new Date().toISOString();
    const created: RecipeComment = {
      id: data.nextIds.comments++,
      recipeId,
      userId,
      userName,
      content,
      isModerated: false,
      moderationNote: null,
      isEdited: false,
      createdAt: now,
      updatedAt: now,
    };
    data.comments.push(created);
    saveLocalData(data);
    return created;
  },

  async getCommentById(commentId: number): Promise<RecipeComment | null> {
    if (pgPool) {
      const res = await pgPool.query(
        `SELECT c.*, u.name AS user_name
         FROM recipe_comments c
         JOIN users u ON u.id = c.user_id
         WHERE c.id = $1 LIMIT 1`,
        [commentId]
      );
      if (!res.rows[0]) return null;
      const r = res.rows[0];
      return {
        id: Number(r.id),
        recipeId: Number(r.recipe_id),
        userId: Number(r.user_id),
        userName: r.user_name,
        content: r.content,
        isModerated: Boolean(r.is_moderated),
        moderationNote: r.moderation_note || null,
        isEdited: Boolean(r.is_edited),
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    }
    return loadLocalData().comments.find((c) => c.id === commentId) || null;
  },

  async updateComment(
    commentId: number,
    updates: { content?: string; isModerated?: boolean; moderationNote?: string | null }
  ): Promise<RecipeComment | null> {
    if (pgPool) {
      const existing = await this.getCommentById(commentId);
      if (!existing) return null;
      const nextEdited = updates.content !== undefined ? true : Boolean(existing.isEdited);
      const res = await pgPool.query(
        `UPDATE recipe_comments
         SET content = $1, is_moderated = $2, moderation_note = $3, is_edited = $4, updated_at = NOW()
         WHERE id = $5 RETURNING *`,
        [
          updates.content ?? existing.content,
          updates.isModerated ?? existing.isModerated,
          updates.moderationNote !== undefined ? updates.moderationNote : existing.moderationNote,
          nextEdited,
          commentId,
        ]
      );
      const r = res.rows[0];
      return {
        id: Number(r.id),
        recipeId: Number(r.recipe_id),
        userId: Number(r.user_id),
        userName: existing.userName,
        content: r.content,
        isModerated: Boolean(r.is_moderated),
        moderationNote: r.moderation_note || null,
        isEdited: Boolean(r.is_edited),
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    }

    const data = loadLocalData();
    const comment = data.comments.find((c) => c.id === commentId);
    if (!comment) return null;
    if (updates.content !== undefined) {
      comment.content = updates.content;
      comment.isEdited = true;
    }
    if (updates.isModerated !== undefined) comment.isModerated = updates.isModerated;
    if (updates.moderationNote !== undefined) comment.moderationNote = updates.moderationNote;
    comment.updatedAt = new Date().toISOString();
    saveLocalData(data);
    return comment;
  },

  async deleteComment(commentId: number): Promise<boolean> {
    if (pgPool) {
      const res = await pgPool.query('DELETE FROM recipe_comments WHERE id = $1', [commentId]);
      return (res.rowCount || 0) > 0;
    }
    const data = loadLocalData();
    const idx = data.comments.findIndex((c) => c.id === commentId);
    if (idx < 0) return false;
    data.comments.splice(idx, 1);
    saveLocalData(data);
    return true;
  },
};
