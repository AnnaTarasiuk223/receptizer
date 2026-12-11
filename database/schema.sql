-- PostgreSQL Relational Schema for СмакоПлан
-- Сервер застосовує цей файл автоматично під час кожного запуску (усі команди ідемпотентні),
-- а стартові рецепти додає з server/seedData.ts. Вручну: psql -U postgres -d smakoplan -f database/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'superadmin')),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  block_reason TEXT,
  session_version INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  gender VARCHAR(20) NOT NULL DEFAULT 'female' CHECK (gender IN ('male', 'female', 'other')),
  age INTEGER NOT NULL DEFAULT 28 CHECK (age >= 12 AND age <= 110),
  height_cm INTEGER NOT NULL DEFAULT 170 CHECK (height_cm >= 100 AND height_cm <= 240),
  weight_kg NUMERIC(5, 1) NOT NULL DEFAULT 65.0 CHECK (weight_kg >= 30 AND weight_kg <= 300),
  activity_level VARCHAR(30) NOT NULL DEFAULT 'moderate',
  nutrition_goal VARCHAR(30) NOT NULL DEFAULT 'maintenance',
  eating_style VARCHAR(40) NOT NULL DEFAULT 'balanced',
  diet VARCHAR(40) NOT NULL DEFAULT 'standard',
  allergies JSONB NOT NULL DEFAULT '[]'::jsonb,
  food_preferences JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_diet VARCHAR(80),
  recommended_calories INTEGER,
  recommended_protein_g INTEGER,
  recommended_fat_g INTEGER,
  recommended_carbs_g INTEGER,
  recommended_meals_per_day INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recipes (
  id SERIAL PRIMARY KEY,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  meal_type VARCHAR(30) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'dessert')),
  prep_time_minutes INTEGER NOT NULL CHECK (prep_time_minutes > 0),
  servings INTEGER NOT NULL DEFAULT 2 CHECK (servings > 0),
  calories INTEGER NOT NULL CHECK (calories >= 0),
  protein_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  fat_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  carbs_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  estimated_cost_uah NUMERIC(8, 2) NOT NULL DEFAULT 0,
  diets JSONB NOT NULL DEFAULT '[]'::jsonb,
  allergens JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  seed_title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  quantity NUMERIC(8, 2) NOT NULL,
  unit VARCHAR(40) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id ON recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_name ON recipe_ingredients(LOWER(name));

CREATE TABLE IF NOT EXISTS user_pantry (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ingredient_name VARCHAR(120) NOT NULL,
  UNIQUE(user_id, ingredient_name)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE TABLE IF NOT EXISTS meal_plan_entries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  day_of_week VARCHAR(20) NOT NULL DEFAULT 'monday',
  meal_slot VARCHAR(30) NOT NULL CHECK (meal_slot IN ('breakfast', 'lunch', 'dinner', 'snack', 'dessert')),
  servings NUMERIC(4, 1) NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recipe_ratings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, recipe_id)
);

CREATE TABLE IF NOT EXISTS recipe_comments (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_moderated BOOLEAN NOT NULL DEFAULT FALSE,
  moderation_note TEXT,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti VARCHAR(64) PRIMARY KEY,
  expires_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  key VARCHAR(80) PRIMARY KEY,
  value TEXT NOT NULL
);

-- Службові налаштування: версія стартових рецептів і список видалених адміністратором.
-- (таблиця створюється вище; ключі: seed_version, deleted_seed_titles)

-- Міграції для баз, створених старішими версіями схеми.
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS block_reason TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin', 'superadmin'));
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS seed_title TEXT;
ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_meal_type_check;
ALTER TABLE recipes ADD CONSTRAINT recipes_meal_type_check CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'dessert'));
ALTER TABLE meal_plan_entries DROP CONSTRAINT IF EXISTS meal_plan_entries_meal_slot_check;
ALTER TABLE meal_plan_entries ADD CONSTRAINT meal_plan_entries_meal_slot_check CHECK (meal_slot IN ('breakfast', 'lunch', 'dinner', 'snack', 'dessert'));
ALTER TABLE recipe_comments ADD COLUMN IF NOT EXISTS is_edited BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_recipe_comments_recipe_id ON recipe_comments(recipe_id);
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens(expires_at);
