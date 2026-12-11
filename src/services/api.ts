import type {
  DayOfWeek,
  DietType,
  MealPlanEntry,
  MealType,
  Recipe,
  RecipeComment,
  RecipeIngredient,
  User,
  UserProfile,
} from '../types';

// Сесія зберігається лише в httpOnly-cookie, яку браузер надсилає сам:
// JavaScript сторінки токена не бачить, тож його неможливо вкрасти через XSS.

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      credentials: 'same-origin',
    });
  } catch {
    // Мережа недоступна або сервер не відповідає — замість англійського «Failed to fetch».
    throw new Error('Немає з’єднання з сервером. Перевірте інтернет і спробуйте ще раз.');
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 403 && payload?.blocked) {
      // Акаунт заблокували під час сесії — виходимо та повідомляємо причину.
      window.dispatchEvent(new CustomEvent('reciptizer:blocked', { detail: payload.error }));
    }
    const err = new Error(payload?.error || 'Сталася помилка під час запиту до сервера.');
    (err as any).payload = payload;
    throw err;
  }
  return payload as T;
}

export const authApi = {
  register(input: { email: string; password: string; name: string }) {
    return apiFetch<{ user: User; profile: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  login(input: { email: string; password: string }) {
    return apiFetch<{ user: User; profile: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  me() {
    return apiFetch<{ user: User; profile: UserProfile }>('/api/auth/me');
  },
  logout() {
    return apiFetch<{ ok: true }>('/api/auth/logout', { method: 'POST' });
  },
  logoutAll() {
    return apiFetch<{ ok: true }>('/api/auth/logout-all', { method: 'POST' });
  },
  changePassword(currentPassword: string, newPassword: string) {
    return apiFetch<{ ok: true }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
  forgotPassword(email: string) {
    return apiFetch<{ ok: true; message: string; delivery: 'email' | 'console' }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  verifyResetCode(email: string, code: string) {
    return apiFetch<{ resetToken: string }>('/api/auth/verify-reset-code', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
  },
  resetPassword(resetToken: string, newPassword: string) {
    return apiFetch<{ ok: true }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ resetToken, newPassword }),
    });
  },
};

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'superadmin';
  blocked: boolean;
  blockReason: string | null;
  createdAt: string;
}

export interface AdminRecipeRow {
  id: number;
  title: string;
  mealType: MealType;
  authorName: string | null;
  isPublished: boolean;
  imageUrl: string;
}

/** Дані форми рецепта (створення / редагування). */
export interface RecipeFormInput {
  title: string;
  description: string;
  mealType: MealType;
  prepTimeMinutes: number;
  servings: number;
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  estimatedCostUah: number;
  diets: DietType[];
  allergens: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  imageUrl?: string;
  isPublished: boolean;
}

export const adminApi = {
  listUsers() {
    return apiFetch<{ users: AdminUserRow[] }>('/api/admin/users');
  },
  setUserRole(userId: number, role: 'user' | 'admin') {
    return apiFetch<{ user: AdminUserRow }>(`/api/admin/users/${userId}/role`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  },
  setUserBlocked(userId: number, blocked: boolean, reason?: string) {
    return apiFetch<{ user: AdminUserRow }>(`/api/admin/users/${userId}/blocked`, {
      method: 'POST',
      body: JSON.stringify({ blocked, reason }),
    });
  },
  listRecipes() {
    return apiFetch<{ recipes: AdminRecipeRow[] }>('/api/admin/recipes');
  },
  setRecipePublished(recipeId: number, isPublished: boolean) {
    return apiFetch<{ recipe: { id: number; isPublished: boolean } }>(
      `/api/admin/recipes/${recipeId}/publish`,
      { method: 'POST', body: JSON.stringify({ isPublished }) }
    );
  },
  deleteRecipe(recipeId: number) {
    return apiFetch<{ deleted: true }>(`/api/admin/recipes/${recipeId}`, { method: 'DELETE' });
  },
  getRecipe(recipeId: number) {
    return apiFetch<{ recipe: Recipe }>(`/api/admin/recipes/${recipeId}`);
  },
  createRecipe(input: RecipeFormInput) {
    return apiFetch<{ recipe: Recipe }>('/api/admin/recipes', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateRecipe(recipeId: number, input: RecipeFormInput) {
    return apiFetch<{ recipe: Recipe }>(`/api/admin/recipes/${recipeId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },
};

export const estimateApi = {
  cost(ingredients: RecipeIngredient[], servings: number) {
    return apiFetch<{ estimatedCostUah: number; estimatedTotalCostUah: number }>('/api/recipes/estimate-cost', {
      method: 'POST',
      body: JSON.stringify({ ingredients, servings }),
    });
  },
};

export const profileApi = {
  get() {
    return apiFetch<UserProfile>('/api/profile');
  },
  update(data: Partial<Omit<UserProfile, 'userId' | 'plan' | 'updatedAt'>>) {
    return apiFetch<UserProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

export const pantryApi = {
  get() {
    return apiFetch<{ items: string[] }>('/api/pantry');
  },
  update(items: string[]) {
    return apiFetch<{ items: string[] }>('/api/pantry', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
  },
};

export const recipesApi = {
  list(params: {
    search?: string;
    mealType?: string;
    maxBudget?: number;
    ingredients?: string[];
    onlyPantryMatch?: boolean;
    personalized?: boolean;
  }) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.mealType && params.mealType !== 'all') query.set('mealType', params.mealType);
    if (params.maxBudget && params.maxBudget > 0) query.set('maxBudget', String(params.maxBudget));
    if (params.ingredients && params.ingredients.length > 0) {
      query.set('ingredients', params.ingredients.join(','));
    }
    if (params.onlyPantryMatch) query.set('onlyPantryMatch', 'true');
    if (params.personalized) query.set('personalized', 'true');
    const qs = query.toString();
    return apiFetch<{ recipes: Recipe[] }>(`/api/recipes${qs ? `?${qs}` : ''}`);
  },
  detail(id: number) {
    return apiFetch<{ recipe: Recipe; comments: RecipeComment[] }>(`/api/recipes/${id}`);
  },
  myRecipes() {
    return apiFetch<{ recipes: Recipe[] }>('/api/recipes/my');
  },
  /** Рецепти з вибраного й раціону (зокрема приховані з каталогу). */
  library() {
    return apiFetch<{ favorites: Recipe[]; mealPlan: Recipe[] }>('/api/recipes/library');
  },
  uploadPhoto(dataUrl: string) {
    return apiFetch<{ imageUrl: string }>('/api/recipes/upload-photo', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
  },
  create(input: {
    title: string;
    description: string;
    mealType: MealType;
    prepTimeMinutes: number;
    servings: number;
    calories: number;
    proteinG: number;
    fatG: number;
    carbsG: number;
    estimatedCostUah: number;
    diets: DietType[];
    allergens: string[];
    ingredients: RecipeIngredient[];
    steps: string[];
    imageUrl?: string;
    isPublished?: boolean;
  }) {
    return apiFetch<{ recipe: Recipe }>('/api/recipes', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  update(recipeId: number, input: RecipeFormInput) {
    return apiFetch<{ recipe: Recipe }>(`/api/recipes/${recipeId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },
  remove(recipeId: number) {
    return apiFetch<{ deleted: true }>(`/api/recipes/${recipeId}`, {
      method: 'DELETE',
    });
  },
  publish(recipeId: number, isPublished = true) {
    return apiFetch<{ recipe: Recipe }>(`/api/recipes/${recipeId}/publish`, {
      method: 'POST',
      body: JSON.stringify({ isPublished }),
    });
  },
  rate(recipeId: number, rating: number) {
    return apiFetch<{
      rating: { rating: number };
      averageRating: number;
      ratingCount: number;
    }>(`/api/recipes/${recipeId}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    });
  },
  addComment(recipeId: number, content: string) {
    return apiFetch<{ comment: RecipeComment }>(`/api/recipes/${recipeId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },
  updateComment(
    commentId: number,
    updates: { content?: string; isModerated?: boolean; moderationNote?: string }
  ) {
    return apiFetch<{ comment: RecipeComment }>(`/api/recipes/comments/${commentId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },
  deleteComment(commentId: number) {
    return apiFetch<{ deleted: boolean }>(`/api/recipes/comments/${commentId}`, {
      method: 'DELETE',
    });
  },
  getAdminComments() {
    return apiFetch<{ comments: RecipeComment[] }>('/api/recipes/admin/all-comments');
  },
};

export const mealPlanApi = {
  getFavorites() {
    return apiFetch<{ favoriteIds: number[] }>('/api/favorites');
  },
  toggleFavorite(recipeId: number) {
    return apiFetch<{ isFavorite: boolean }>(`/api/favorites/${recipeId}/toggle`, {
      method: 'POST',
    });
  },
  getMealPlan() {
    return apiFetch<{ entries: MealPlanEntry[] }>('/api/meal-plan');
  },
  addMealPlanEntry(input: {
    recipeId: number;
    dayOfWeek: DayOfWeek;
    mealSlot: MealType;
    servings: number;
  }) {
    return apiFetch<{ entry: MealPlanEntry }>('/api/meal-plan', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  removeMealPlanEntry(entryId: number) {
    return apiFetch<{ deleted: boolean }>(`/api/meal-plan/${entryId}`, {
      method: 'DELETE',
    });
  },
};
