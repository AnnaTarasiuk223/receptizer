import type { ActiveView } from '../types';

/**
 * Адреси сторінок застосунку. Завдяки ним кнопки «назад/вперед» браузера
 * переходять між сторінками сайту, а посилання на рецепт чи розділ можна
 * відкрити напряму або оновити сторінку без втрати місця.
 */

export type SavedFolder = 'favorites' | 'my_recipes';
export type AdminTab = 'comments' | 'recipes' | 'users';

export interface AppRoute {
  view: ActiveView;
  recipeId?: number;
  folder?: SavedFolder;
  adminTab?: AdminTab;
}

export const HOME_ROUTE: AppRoute = { view: 'home' };

/** Сторінки, доступні лише після входу. */
export const AUTH_ONLY_VIEWS: ReadonlySet<ActiveView> = new Set([
  'mealplan',
  'favorites',
  'profile',
  'moderation',
]);

export function pathForRoute(route: AppRoute): string {
  switch (route.view) {
    case 'recipe':
      return route.recipeId ? `/recipe/${route.recipeId}` : '/';
    case 'mealplan':
      return '/meal-plan';
    case 'favorites':
      return route.folder === 'my_recipes' ? '/my-recipes' : '/saved';
    case 'profile':
      return '/profile';
    case 'moderation':
      return !route.adminTab || route.adminTab === 'comments' ? '/admin' : `/admin/${route.adminTab}`;
    default:
      return '/';
  }
}

/** null — адреса не належить застосунку (тоді показуємо головну). */
export function routeFromPath(pathname: string): AppRoute | null {
  let path = pathname;
  try {
    path = decodeURI(pathname);
  } catch {
    // залишаємо як є
  }
  path = path.replace(/\/+$/, '') || '/';

  if (path === '/') return HOME_ROUTE;
  if (path === '/meal-plan') return { view: 'mealplan' };
  if (path === '/saved') return { view: 'favorites', folder: 'favorites' };
  if (path === '/my-recipes') return { view: 'favorites', folder: 'my_recipes' };
  if (path === '/profile') return { view: 'profile' };

  const recipe = /^\/recipe\/(\d{1,9})$/.exec(path);
  if (recipe) {
    const recipeId = Number(recipe[1]);
    return recipeId > 0 ? { view: 'recipe', recipeId } : null;
  }

  const admin = /^\/admin(?:\/(comments|recipes|users))?$/.exec(path);
  if (admin) return { view: 'moderation', adminTab: (admin[1] as AdminTab | undefined) ?? 'comments' };

  return null;
}

/** Заголовок вкладки браузера (його видно і в історії переходів). */
export function titleForRoute(route: AppRoute, recipeTitle?: string): string {
  const base = 'Reciptizer';
  switch (route.view) {
    case 'recipe':
      return recipeTitle ? `${recipeTitle} — ${base}` : `Рецепт — ${base}`;
    case 'mealplan':
      return `Мій раціон — ${base}`;
    case 'favorites':
      return `${route.folder === 'my_recipes' ? 'Мої рецепти' : 'Збережені'} — ${base}`;
    case 'profile':
      return `Профіль — ${base}`;
    case 'moderation':
      return `Адмін-панель — ${base}`;
    default:
      return `${base} — Персональний підбір рецептів та раціону`;
  }
}
