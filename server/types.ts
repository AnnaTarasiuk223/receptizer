export type UserRole = 'user' | 'admin' | 'superadmin';

export type Gender = 'male' | 'female' | 'other';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type NutritionGoal =
  | 'weight_loss'
  | 'maintenance'
  | 'muscle_gain'
  | 'healthy_eating';

export type EatingStyle =
  | 'balanced'
  | 'high_protein'
  | 'low_carb'
  | 'mediterranean'
  | 'intuitive';

export type DietType =
  | 'standard'
  | 'vegetarian'
  | 'vegan'
  | 'keto'
  | 'gluten_free'
  | 'lactose_free'
  | 'mediterranean';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert';

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface UserRecord {
  id: number;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  name: string;
  role: UserRole;
  blocked?: boolean;
  blockReason?: string;
  /** Збільшується при зміні пароля — усі раніше видані сесії стають недійсними. */
  sessionVersion?: number;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface NutritionPlan {
  recommendedDiet: DietType;
  recommendedDietLabel: string;
  recommendedCalories: number;
  recommendedProteinG: number;
  recommendedFatG: number;
  recommendedCarbsG: number;
  recommendedMealsPerDay: number;
  mealPortionNote: string;
}

export interface UserProfile {
  userId: number;
  name: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
  eatingStyle: EatingStyle;
  diet: DietType;
  allergies: string[];
  foodPreferences: string[];
  plan: NutritionPlan;
  updatedAt: string;
}

export interface RecipeIngredient {
  id?: number;
  name: string;
  quantity: number;
  unit: string;
  /** Орієнтовна вартість цієї кількості продукту, грн (рахується сервером). */
  costUah?: number;
}

export interface Recipe {
  id: number;
  authorId: number | null;
  authorName?: string;
  title: string;
  description: string;
  imageUrl: string;
  mealType: MealType;
  prepTimeMinutes: number;
  servings: number;
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  estimatedCostUah: number;
  /** Вартість усіх продуктів рецепта (на всі порції), грн (рахується сервером). */
  estimatedTotalCostUah?: number;
  diets: DietType[];
  allergens: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  isPublished: boolean;
  createdAt: string;
  /** Для стартових рецептів: початкова назва з seedData (не змінюється при редагуванні). */
  seedTitle?: string | null;
}

export interface RecipeRating {
  id: number;
  userId: number;
  recipeId: number;
  rating: number;
  updatedAt: string;
}

export interface RecipeComment {
  id: number;
  recipeId: number;
  userId: number;
  userName: string;
  content: string;
  isModerated: boolean;
  moderationNote: string | null;
  isEdited?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MealPlanEntry {
  id: number;
  userId: number;
  recipeId: number;
  dayOfWeek: DayOfWeek;
  mealSlot: MealType;
  servings: number;
  createdAt: string;
}

export interface EnrichedRecipe extends Recipe {
  averageRating: number;
  ratingCount: number;
  userRating: number | null;
  isFavorite: boolean;
  pantryMatchCount: number;
  pantryMatchPercent: number;
  missingIngredients: string[];
  personalScore: number;
  allergyConflicts: string[];
  matchesUserDiet: boolean;
}
