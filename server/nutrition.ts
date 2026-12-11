import type {
  ActivityLevel,
  DietType,
  EatingStyle,
  Gender,
  NutritionGoal,
  NutritionPlan,
} from './types.ts';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const DIET_LABELS: Record<DietType, string> = {
  standard: 'Збалансована стандартна дієта',
  vegetarian: 'Вегетаріанський раціон',
  vegan: 'Рослинна (веганська) дієта',
  keto: 'Низьковуглеводна кето-дієта',
  gluten_free: 'Безглютенова дієта',
  lactose_free: 'Безлактозне харчування',
  mediterranean: 'Середземноморська дієта',
};

export function getDietLabel(diet: DietType): string {
  return DIET_LABELS[diet] || DIET_LABELS.standard;
}

export function calculateNutritionPlan(input: {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
  eatingStyle: EatingStyle;
  diet: DietType;
  allergies: string[];
}): NutritionPlan {
  const safeAge = Math.min(110, Math.max(12, Number(input.age) || 28));
  const safeHeight = Math.min(240, Math.max(100, Number(input.heightCm) || 170));
  const safeWeight = Math.min(300, Math.max(30, Number(input.weightKg) || 65));

  // Mifflin-St Jeor equation
  const genderOffset =
    input.gender === 'male' ? 5 : input.gender === 'female' ? -161 : -78;
  const bmr = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge + genderOffset;
  const multiplier = ACTIVITY_MULTIPLIERS[input.activityLevel] || 1.55;
  const tdee = bmr * multiplier;

  let targetCalories = tdee;
  if (input.nutritionGoal === 'weight_loss') {
    targetCalories = Math.max(1300, tdee - 450);
  } else if (input.nutritionGoal === 'muscle_gain') {
    targetCalories = tdee + 320;
  }

  const recommendedCalories = Math.round(targetCalories / 10) * 10;

  // Determine recommended diet from user's explicit diet, style & allergies
  let recommendedDiet: DietType = input.diet;
  const lowerAllergies = input.allergies.map((a) => a.toLowerCase());
  if (recommendedDiet === 'standard') {
    if (lowerAllergies.some((a) => a.includes('глютен'))) {
      recommendedDiet = 'gluten_free';
    } else if (lowerAllergies.some((a) => a.includes('лактоз') || a.includes('молоч'))) {
      recommendedDiet = 'lactose_free';
    } else if (input.eatingStyle === 'mediterranean') {
      recommendedDiet = 'mediterranean';
    } else if (input.eatingStyle === 'low_carb') {
      recommendedDiet = 'keto';
    }
  }

  // Macro ratios based on goal and diet
  let proteinRatio = 0.25;
  let fatRatio = 0.30;
  let carbsRatio = 0.45;

  if (recommendedDiet === 'keto' || input.eatingStyle === 'low_carb') {
    proteinRatio = 0.28;
    fatRatio = 0.57;
    carbsRatio = 0.15;
  } else if (input.eatingStyle === 'high_protein' || input.nutritionGoal === 'muscle_gain') {
    proteinRatio = 0.32;
    fatRatio = 0.28;
    carbsRatio = 0.40;
  } else if (input.nutritionGoal === 'weight_loss') {
    proteinRatio = 0.30;
    fatRatio = 0.30;
    carbsRatio = 0.40;
  }

  const recommendedProteinG = Math.round((recommendedCalories * proteinRatio) / 4);
  const recommendedFatG = Math.round((recommendedCalories * fatRatio) / 9);
  const recommendedCarbsG = Math.round((recommendedCalories * carbsRatio) / 4);

  // Recommended meals per day & portioning
  let recommendedMealsPerDay = 3;
  let mealPortionNote = '3 основні прийоми їжі (сніданок, обід, вечеря)';

  if (input.nutritionGoal === 'muscle_gain' || recommendedCalories >= 2500) {
    recommendedMealsPerDay = 5;
    mealPortionNote = '3 основні прийоми їжі та 2 білкові перекуси';
  } else if (
    input.nutritionGoal === 'weight_loss' ||
    input.nutritionGoal === 'healthy_eating' ||
    recommendedCalories >= 1850
  ) {
    recommendedMealsPerDay = 4;
    mealPortionNote = '3 основні прийоми їжі та 1 збалансований перекус';
  }

  return {
    recommendedDiet,
    recommendedDietLabel: getDietLabel(recommendedDiet),
    recommendedCalories,
    recommendedProteinG,
    recommendedFatG,
    recommendedCarbsG,
    recommendedMealsPerDay,
    mealPortionNote,
  };
}
