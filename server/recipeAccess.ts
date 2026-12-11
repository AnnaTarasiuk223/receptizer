import { isStaffRole } from './auth.ts';
import type { PublicUser, Recipe, RecipeComment } from './types.ts';

/** Хто бачить рецепт: усі — опублікований; автор і адміністратори — також неопублікований. */
export function canViewRecipe(recipe: Recipe, user: PublicUser | null | undefined): boolean {
  if (recipe.isPublished) return true;
  if (!user) return false;
  return recipe.authorId === user.id || isStaffRole(user.role);
}

/**
 * Текст прихованого коментаря отримують лише адміністратори.
 * Іншим (зокрема в DevTools) приходить тільки позначка модерації.
 */
export function sanitizeComments<T extends RecipeComment>(
  comments: T[],
  user: PublicUser | null | undefined
): T[] {
  if (user && isStaffRole(user.role)) return comments;
  return comments.map((c) => (c.isModerated ? { ...c, content: '' } : c));
}
