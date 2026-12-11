import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../auth.ts';
import { store } from '../store.ts';
import type { ActivityLevel, DietType, EatingStyle, Gender, NutritionGoal } from '../types.ts';

const router = Router();

const VALID_GENDERS: Gender[] = ['male', 'female', 'other'];
const VALID_ACTIVITY: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];
const VALID_GOALS: NutritionGoal[] = ['weight_loss', 'maintenance', 'muscle_gain', 'healthy_eating'];
const VALID_STYLES: EatingStyle[] = ['balanced', 'high_protein', 'low_carb', 'mediterranean', 'intuitive'];
const VALID_DIETS: DietType[] = [
  'standard',
  'vegetarian',
  'vegan',
  'keto',
  'gluten_free',
  'lactose_free',
  'mediterranean',
];

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = await store.getProfile(req.authUser!.id);
    res.json(profile);
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Не вдалося завантажити профіль.' });
  }
});

router.put('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : undefined;
    if (name !== undefined && (name.length < 2 || name.length > 80)) {
      res.status(400).json({ error: 'Ім’я має містити від 2 до 80 символів.' });
      return;
    }

    const age = body.age !== undefined ? Number(body.age) : undefined;
    const heightCm = body.heightCm !== undefined ? Number(body.heightCm) : undefined;
    const weightKg = body.weightKg !== undefined ? Number(body.weightKg) : undefined;

    if (age !== undefined && (!Number.isFinite(age) || age < 12 || age > 110)) {
      res.status(400).json({ error: 'Вкажіть коректний вік (від 12 до 110 років).' });
      return;
    }
    if (heightCm !== undefined && (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 240)) {
      res.status(400).json({ error: 'Вкажіть коректний зріст (від 100 до 240 см).' });
      return;
    }
    if (weightKg !== undefined && (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 300)) {
      res.status(400).json({ error: 'Вкажіть коректну вагу (від 30 до 300 кг).' });
      return;
    }

    const gender = VALID_GENDERS.includes(body.gender) ? body.gender : undefined;
    const activityLevel = VALID_ACTIVITY.includes(body.activityLevel) ? body.activityLevel : undefined;
    const nutritionGoal = VALID_GOALS.includes(body.nutritionGoal) ? body.nutritionGoal : undefined;
    const eatingStyle = VALID_STYLES.includes(body.eatingStyle) ? body.eatingStyle : undefined;
    const diet = VALID_DIETS.includes(body.diet) ? body.diet : undefined;

    const allergies = Array.isArray(body.allergies)
      ? body.allergies
          .filter((item: unknown): item is string => typeof item === 'string')
          .map((s: string) => s.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 20)
      : undefined;

    const foodPreferences = Array.isArray(body.foodPreferences)
      ? body.foodPreferences
          .filter((item: unknown): item is string => typeof item === 'string')
          .map((s: string) => s.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 20)
      : undefined;

    const updated = await store.upsertProfile(req.authUser!.id, {
      name,
      gender,
      age,
      heightCm,
      weightKg,
      activityLevel,
      nutritionGoal,
      eatingStyle,
      diet,
      allergies,
      foodPreferences,
    });

    res.json(updated);
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Не вдалося оновити параметри профілю.' });
  }
});

export default router;
