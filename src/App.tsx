import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DAY_LABELS, MEAL_TYPE_LABELS, isStaff } from './utils/nutrition';
import { AdminModerationPage } from './components/admin/AdminModerationPage';
import { AuthModal } from './components/auth/AuthModal';
import { FavoritesPage } from './components/favorites/FavoritesPage';
import { FilterBar } from './components/home/FilterBar';
import { HeroSection } from './components/home/HeroSection';
import { PantryModal } from './components/home/PantryModal';
import { AddToMealPlanModal } from './components/mealplan/AddToMealPlanModal';
import { CursorEffects } from './components/layout/CursorEffects';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { MealPlanPage } from './components/mealplan/MealPlanPage';
import { ProfilePage } from './components/profile/ProfilePage';
import { CreateRecipeModal } from './components/recipes/CreateRecipeModal';
import { RecipeDetailView } from './components/recipes/RecipeDetailView';
import { RecipeGrid } from './components/recipes/RecipeGrid';
import {
  authApi,
  mealPlanApi,
  pantryApi,
  profileApi,
  recipesApi,
} from './services/api';
import {
  AUTH_ONLY_VIEWS,
  HOME_ROUTE,
  pathForRoute,
  routeFromPath,
  titleForRoute,
  type AdminTab,
  type AppRoute,
} from './utils/routes';
import type {
  ActiveView,
  DayOfWeek,
  FilterState,
  MealPlanEntry,
  MealType,
  Recipe,
  RecipeComment,
  User,
  UserProfile,
} from './types';

type TopFilterDraft = Omit<FilterState, 'onlyPantryMatch'>;

const INITIAL_TOP_FILTERS: TopFilterDraft = {
  search: '',
  mealType: 'all',
  maxBudget: 0,
};

type ModalKind = 'auth' | 'pantry' | 'create' | 'plan';

/** Що зберігаємо в записі історії браузера. */
interface HistoryEntryState {
  /** Порядковий номер запису від першого відкриття сайту: > 0 — «назад» залишиться на сайті. */
  idx: number;
  /** Відкрите поверх сторінки вікно: «назад» спершу закриває його. */
  modal?: ModalKind;
  /** Прокрутка сторінки, щоб після «назад» повернутися на те саме місце. */
  scrollY?: number;
}

function readHistoryState(): HistoryEntryState {
  const state = window.history.state as Partial<HistoryEntryState> | null;
  return {
    idx: typeof state?.idx === 'number' ? state.idx : 0,
    modal: state?.modal,
    scrollY: typeof state?.scrollY === 'number' ? state.scrollY : undefined,
  };
}

function currentLocationPath(): string {
  return window.location.pathname + window.location.search;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [savedInitialFolder, setSavedInitialFolder] = useState<'favorites' | 'my_recipes'>(
    'favorites'
  );

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [authChecked, setAuthChecked] = useState(false);
  const [myRecipes, setMyRecipes] = useState<Recipe[]>([]);
  const [editingMyRecipe, setEditingMyRecipe] = useState<Recipe | null>(null);
  const [loadingRecipes, setLoadingRecipes] = useState(true);

  // Top filter bar state: draft vs applied (only filters when "Застосувати" is clicked)
  const [draftTopFilters, setDraftTopFilters] = useState<TopFilterDraft>(INITIAL_TOP_FILTERS);
  const [appliedTopFilters, setAppliedTopFilters] = useState<TopFilterDraft>(INITIAL_TOP_FILTERS);

  // Lower pantry form state: draft vs applied (only filters when "Підібрати рецепт під мої продукти" is clicked)
  const [pantryItems, setPantryItems] = useState<string[]>([]);
  const [appliedPantry, setAppliedPantry] = useState<{
    items: string[];
    onlyMatch: boolean;
    active: boolean;
  }>({ items: [], onlyMatch: false, active: false });

  const [mealPlanEntries, setMealPlanEntries] = useState<MealPlanEntry[]>([]);
  // Рецепти з вибраного й раціону — окремо від каталогу, бо там можуть бути
  // власні неопубліковані або вже приховані адміністратором рецепти.
  const [library, setLibrary] = useState<{ favorites: Recipe[]; mealPlan: Recipe[] }>({
    favorites: [],
    mealPlan: [],
  });

  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [detailRecipe, setDetailRecipe] = useState<Recipe | null>(null);
  const [detailComments, setDetailComments] = useState<RecipeComment[]>([]);
  // Номер останнього запиту деталей: відповідь на старіший запит (швидкі кліки) ігнорується.
  const detailRequestRef = useRef(0);
  const pantrySaveTimerRef = useRef<number | null>(null);
  const [adminTab, setAdminTab] = useState<AdminTab>('comments');
  // Адреса сторінки, яку зараз показано (щоб не перемальовувати її, коли «назад» лише закриває вікно).
  const shownPathRef = useRef<string>('/');
  // Сторінка, яку гість хотів відкрити до входу: після входу переходимо туди.
  const pendingRouteRef = useRef<AppRoute | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pantryModalOpen, setPantryModalOpen] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  // Рецепт, який додаємо до раціону через вікно вибору дня та прийому їжі.
  const [planRecipe, setPlanRecipe] = useState<Recipe | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const resultsSectionRef = useRef<HTMLDivElement | null>(null);

  function showToast(message: string, durationMs = 3000) {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, durationMs);
  }

  const loadRecipes = useCallback(async () => {
    setLoadingRecipes(true);
    try {
      const res = await recipesApi.list({
        search: appliedTopFilters.search,
        mealType: appliedTopFilters.mealType,
        maxBudget: appliedTopFilters.maxBudget > 0 ? appliedTopFilters.maxBudget : undefined,
        ingredients: appliedPantry.active ? appliedPantry.items : undefined,
        onlyPantryMatch: appliedPantry.active ? appliedPantry.onlyMatch : false,
      });
      setRecipes(res.recipes);
    } catch (err: any) {
      showToast(err.message || 'Помилка завантаження рецептів.');
    } finally {
      setLoadingRecipes(false);
    }
  }, [appliedTopFilters, appliedPantry]);

  const loadLibrary = useCallback(async () => {
    try {
      setLibrary(await recipesApi.library());
    } catch {
      // оновиться при наступній дії
    }
  }, []);

  const loadUserWorkspace = useCallback(async () => {
    try {
      const [pantryRes, planRes, myRes, libraryRes] = await Promise.all([
        pantryApi.get(),
        mealPlanApi.getMealPlan(),
        recipesApi.myRecipes(),
        recipesApi.library(),
      ]);
      setPantryItems(pantryRes.items);
      setMealPlanEntries(planRes.entries);
      setMyRecipes(myRes.recipes);
      setLibrary(libraryRes);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  /** Після змін в адмін-панелі (редагування, видалення, видимість рецептів) оновлюємо всі списки. */
  const refreshAllRecipeLists = useCallback(async () => {
    await Promise.all([
      loadRecipes(),
      loadLibrary(),
      recipesApi
        .myRecipes()
        .then((res) => setMyRecipes(res.recipes))
        .catch(() => {}),
    ]);
  }, [loadRecipes, loadLibrary]);

  // Перше завантаження каталогу чекає на перевірку сесії: інакше рецепти вантажились би
  // двічі (без персоналізації, а потім із нею).
  useEffect(() => {
    if (authChecked) loadRecipes();
  }, [loadRecipes, authChecked]);

  // Відновлення сесії після перезавантаження сторінки (httpOnly-cookie).
  useEffect(() => {
    let cancelled = false;
    authApi
      .me()
      .then(async (res) => {
        if (cancelled) return;
        setUser(res.user);
        setProfile(res.profile);
        await loadUserWorkspace();
      })
      .catch((err: any) => {
        if (!cancelled && err?.payload?.blocked) showToast(err.message, 8000);
      })
      .finally(() => {
        if (!cancelled) {
          setAuthChecked(true);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Навігація та історія браузера ----------

  /** Показує сторінку за маршрутом. Історію браузера не змінює. */
  function showRoute(route: AppRoute) {
    shownPathRef.current = pathForRoute(route);
    if (route.view === 'favorites') setSavedInitialFolder(route.folder ?? 'favorites');
    if (route.view === 'moderation') setAdminTab(route.adminTab ?? 'comments');
    if (route.view === 'recipe' && route.recipeId) {
      void loadRecipeDetail(route.recipeId);
    } else {
      // Відповідь на запит рецепта, що ще завантажується, більше не потрібна.
      detailRequestRef.current += 1;
    }
    setActiveView(route.view);
  }

  /**
   * Перехід на сторінку з новим записом в історії браузера.
   * replace — замінити поточний запис (наприклад, після виходу з акаунта).
   */
  function navigate(route: AppRoute, options: { replace?: boolean } = {}) {
    const path = pathForRoute(route);
    const current = readHistoryState();
    // Запис відкритого вікна (вхід, комора...) замінюємо: «назад» поверне на сторінку під ним.
    const replace = options.replace || Boolean(current.modal);

    if (replace) {
      window.history.replaceState({ idx: current.idx } satisfies HistoryEntryState, '', path);
    } else if (path !== currentLocationPath()) {
      window.history.replaceState({ ...current, scrollY: window.scrollY }, '');
      window.history.pushState({ idx: current.idx + 1 } satisfies HistoryEntryState, '', path);
    }
    showRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** «Назад» усередині сайту; якщо сайт відкрили одразу на цій сторінці — перехід на fallback. */
  function goBack(fallback: AppRoute = HOME_ROUTE) {
    if (readHistoryState().idx > 0) window.history.back();
    else navigate(fallback, { replace: true });
  }

  const setModalOpen: Record<ModalKind, (open: boolean) => void> = {
    auth: setAuthModalOpen,
    pantry: setPantryModalOpen,
    create: setCreateModalOpen,
    plan: setPlanModalOpen,
  };

  /** Вікно отримує свій запис в історії: «назад» на телефоні чи в браузері закриває його. */
  function openModal(kind: ModalKind) {
    setModalOpen[kind](true);
    const current = readHistoryState();
    if (current.modal) {
      window.history.replaceState({ ...current, modal: kind }, '');
    } else {
      window.history.pushState(
        { idx: current.idx + 1, modal: kind } satisfies HistoryEntryState,
        '',
        currentLocationPath()
      );
    }
  }

  function closeModal(kind: ModalKind) {
    setModalOpen[kind](false);
    if (readHistoryState().modal === kind) window.history.back();
  }

  async function loadRecipeDetail(recipeId: number) {
    const requestId = ++detailRequestRef.current;
    // Прибираємо попередній рецепт одразу, щоб на екрані не було «чужих» даних.
    setDetailRecipe(null);
    setDetailComments([]);
    setSelectedRecipeId(recipeId);
    try {
      const res = await recipesApi.detail(recipeId);
      if (requestId !== detailRequestRef.current) return;
      setDetailRecipe(res.recipe);
      setDetailComments(res.comments);
    } catch (err: any) {
      if (requestId !== detailRequestRef.current) return;
      showToast(err.message || 'Не вдалося відкрити рецепт.');
      setSelectedRecipeId(null);
      goBack();
    }
  }

  function openRecipeDetail(recipeId: number) {
    navigate({ view: 'recipe', recipeId });
  }

  // Останні версії функцій для обробника popstate, який підписується один раз.
  const historyHandlersRef = useRef({ showRoute, setModalOpen });
  historyHandlersRef.current = { showRoute, setModalOpen };

  // Перше відкриття: сторінка береться з адреси (працює оновлення сторінки й пряме посилання).
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const route = routeFromPath(window.location.pathname) ?? HOME_ROUTE;
    window.history.replaceState(
      { idx: readHistoryState().idx } satisfies HistoryEntryState,
      '',
      pathForRoute(route) + window.location.search
    );
    showRoute(route);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Кнопки «назад/вперед» браузера.
  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      const { showRoute: show, setModalOpen: setModal } = historyHandlersRef.current;
      const state = (event.state ?? {}) as Partial<HistoryEntryState>;
      (Object.keys(setModal) as ModalKind[]).forEach((kind) => setModal[kind](state.modal === kind));

      const route = routeFromPath(window.location.pathname) ?? HOME_ROUTE;
      if (pathForRoute(route) === shownPathRef.current) return; // лише закрилось/відкрилось вікно
      show(route);
      const scrollY = typeof state.scrollY === 'number' ? state.scrollY : 0;
      // Чекаємо, поки сторінка намалюється, і повертаємо прокрутку туди, де користувач був.
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => window.scrollTo({ top: scrollY }))
      );
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Сторінки лише для зареєстрованих: гостю пропонуємо увійти, а після входу відкриваємо їх.
  useEffect(() => {
    if (!authChecked) return;
    if (AUTH_ONLY_VIEWS.has(activeView) && !user) {
      pendingRouteRef.current = routeFromPath(window.location.pathname);
      navigate(HOME_ROUTE, { replace: true });
      openModal('auth');
    } else if (activeView === 'moderation' && user && !isStaff(user.role)) {
      navigate(HOME_ROUTE, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authChecked, user, activeView]);

  // Заголовок вкладки відповідає відкритій сторінці.
  useEffect(() => {
    const route = routeFromPath(window.location.pathname) ?? HOME_ROUTE;
    document.title = titleForRoute(route, activeView === 'recipe' ? detailRecipe?.title : undefined);
  }, [activeView, detailRecipe, savedInitialFolder, adminTab]);

  async function handleAuthSuccess(loggedInUser: User, loadedProfile: UserProfile) {
    setUser(loggedInUser);
    setProfile(loadedProfile);
    const pending = pendingRouteRef.current;
    pendingRouteRef.current = null;
    if (pending && pending.view !== 'home') {
      navigate(pending);
    } else if (activeView === 'recipe' && selectedRecipeId !== null) {
      void loadRecipeDetail(selectedRecipeId);
    }
    await Promise.all([loadUserWorkspace(), loadRecipes()]);
    showToast(`Вітаємо, ${loggedInUser.name}!`);
  }

  function clearSessionState() {
    setUser(null);
    setProfile(null);
    setMealPlanEntries([]);
    setPantryItems([]);
    setMyRecipes([]);
    setLibrary({ favorites: [], mealPlan: [] });
    setAppliedPantry({ items: [], onlyMatch: false, active: false });
    navigate(HOME_ROUTE, { replace: true });
  }

  function handleLogout() {
    authApi.logout().catch(() => {});
    clearSessionState();
    showToast('Ви вийшли з акаунта.');
  }

  async function handleLogoutAll() {
    try {
      await authApi.logoutAll();
      clearSessionState();
      showToast('Усі активні сесії на всіх пристроях завершено.');
    } catch (err: any) {
      showToast(err.message || 'Не вдалося завершити всі сесії.');
    }
  }

  // Якщо адміністратор заблокував акаунт під час сесії.
  useEffect(() => {
    function onBlocked(e: Event) {
      const message = (e as CustomEvent<string>).detail;
      setUser(null);
      setProfile(null);
      setMealPlanEntries([]);
      setPantryItems([]);
      setMyRecipes([]);
      setLibrary({ favorites: [], mealPlan: [] });
      historyHandlersRef.current.showRoute(HOME_ROUTE);
      window.history.replaceState({ idx: readHistoryState().idx } satisfies HistoryEntryState, '', '/');
      showToast(message || 'Ваш акаунт заблоковано адміністратором.', 9000);
    }
    window.addEventListener('reciptizer:blocked', onBlocked);
    return () => window.removeEventListener('reciptizer:blocked', onBlocked);
  }, []);

  function handleUpdatePantry(nextItems: string[]) {
    setPantryItems(nextItems);
    if (!user) return;
    // Зберігаємо з невеликою затримкою: серія швидких кліків — один запит з останнім станом,
    // тож відповіді, що прийшли не по черзі, не можуть перезаписати новіший список.
    if (pantrySaveTimerRef.current) window.clearTimeout(pantrySaveTimerRef.current);
    pantrySaveTimerRef.current = window.setTimeout(() => {
      pantrySaveTimerRef.current = null;
      pantryApi.update(nextItems).catch(() => showToast('Не вдалося зберегти список продуктів.'));
    }, 500);
  }

  function handleApplyTopFilters() {
    setAppliedTopFilters({ ...draftTopFilters });
    setTimeout(() => {
      resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  function handleResetAllFilters() {
    setDraftTopFilters(INITIAL_TOP_FILTERS);
    setAppliedTopFilters(INITIAL_TOP_FILTERS);
    setAppliedPantry({ items: [], onlyMatch: false, active: false });
  }

  function handleMatchPantryRecipes() {
    if (pantryItems.length === 0) return;
    setAppliedPantry({
      items: [...pantryItems],
      onlyMatch: true,
      active: true,
    });
    setTimeout(() => {
      resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  async function handleToggleFavorite(recipeId: number) {
    if (!user) {
      openModal('auth');
      return;
    }
    try {
      const res = await mealPlanApi.toggleFavorite(recipeId);
      setRecipes((prev) =>
        prev.map((r) => (r.id === recipeId ? { ...r, isFavorite: res.isFavorite } : r))
      );
      setMyRecipes((prev) =>
        prev.map((r) => (r.id === recipeId ? { ...r, isFavorite: res.isFavorite } : r))
      );
      if (!res.isFavorite) {
        setLibrary((prev) => ({ ...prev, favorites: prev.favorites.filter((r) => r.id !== recipeId) }));
      }
      loadLibrary();
      if (detailRecipe?.id === recipeId) {
        setDetailRecipe((prev) => (prev ? { ...prev, isFavorite: res.isFavorite } : null));
      }
      showToast(res.isFavorite ? 'Додано у збережені' : 'Прибрано зі збережених');
    } catch (err: any) {
      showToast(err.message || 'Помилка оновлення збережених.');
    }
  }

  /** Кнопка «У раціон» на картці: спершу вікно вибору дня тижня, прийому їжі та порцій. */
  function handleQuickAddToMealPlan(recipe: Recipe) {
    if (!user) {
      openModal('auth');
      return;
    }
    setPlanRecipe(recipe);
    openModal('plan');
  }

  async function handlePlanModalSubmit(
    recipe: Recipe,
    dayOfWeek: DayOfWeek,
    mealSlot: MealType,
    servings: number
  ) {
    const res = await mealPlanApi.addMealPlanEntry({
      recipeId: recipe.id,
      dayOfWeek,
      mealSlot,
      servings,
    });
    setMealPlanEntries((prev) => [...prev, res.entry]);
    loadLibrary();
    closeModal('plan');
    showToast(
      `«${recipe.title}» додано: ${DAY_LABELS[dayOfWeek]}, ${MEAL_TYPE_LABELS[mealSlot].toLowerCase()}`
    );
  }

  async function handleDetailedAddToMealPlan(
    recipeId: number,
    dayOfWeek: DayOfWeek,
    mealSlot: MealType,
    servings: number
  ) {
    if (!user) {
      openModal('auth');
      return;
    }
    const res = await mealPlanApi.addMealPlanEntry({
      recipeId,
      dayOfWeek,
      mealSlot,
      servings,
    });
    setMealPlanEntries((prev) => [...prev, res.entry]);
    loadLibrary();
    showToast('Страву додано до вашого раціону');
  }

  async function handleRemoveMealPlanEntry(entryId: number) {
    try {
      await mealPlanApi.removeMealPlanEntry(entryId);
      setMealPlanEntries((prev) => prev.filter((e) => e.id !== entryId));
      showToast('Страву видалено з раціону');
    } catch (err: any) {
      showToast(err.message || 'Не вдалося видалити страву з раціону.');
    }
  }

  async function handleRateRecipe(recipeId: number, rating: number) {
    const res = await recipesApi.rate(recipeId, rating);
    const updateList = (list: Recipe[]) =>
      list.map((r) =>
        r.id === recipeId
          ? {
              ...r,
              userRating: res.rating.rating,
              averageRating: res.averageRating,
              ratingCount: res.ratingCount,
            }
          : r
      );
    setRecipes(updateList);
    setMyRecipes(updateList);
    if (detailRecipe?.id === recipeId) {
      setDetailRecipe((prev) =>
        prev
          ? {
              ...prev,
              userRating: res.rating.rating,
              averageRating: res.averageRating,
              ratingCount: res.ratingCount,
            }
          : null
      );
    }
    showToast('Вашу оцінку збережено');
  }

  async function handleAddComment(recipeId: number, content: string) {
    const res = await recipesApi.addComment(recipeId, content);
    setDetailComments((prev) => [res.comment, ...prev]);
    showToast('Коментар опубліковано');
  }

  async function handleUpdateComment(
    commentId: number,
    updates: { content?: string; isModerated?: boolean; moderationNote?: string }
  ) {
    const res = await recipesApi.updateComment(commentId, updates);
    setDetailComments((prev) => prev.map((c) => (c.id === commentId ? res.comment : c)));
    showToast('Коментар оновлено');
  }

  async function handleDeleteComment(commentId: number) {
    await recipesApi.deleteComment(commentId);
    setDetailComments((prev) => prev.filter((c) => c.id !== commentId));
    showToast('Коментар видалено');
  }

  async function handleSaveProfile(
    patch: Partial<Omit<UserProfile, 'userId' | 'plan' | 'updatedAt'>>
  ) {
    const updated = await profileApi.update(patch);
    setProfile(updated);
    if (user && updated.name !== user.name) {
      setUser({ ...user, name: updated.name });
    }
    await loadRecipes();
  }

  async function handleCreateRecipe(input: Parameters<typeof recipesApi.create>[0]) {
    if (editingMyRecipe) {
      await recipesApi.update(editingMyRecipe.id, {
        ...input,
        isPublished: editingMyRecipe.isPublished,
      });
      setEditingMyRecipe(null);
      await refreshAllRecipeLists();
      showToast('Зміни у вашому рецепті збережено');
      return;
    }
    await recipesApi.create(input);
    const myRes = await recipesApi.myRecipes();
    setMyRecipes(myRes.recipes);
    navigate({ view: 'favorites', folder: 'my_recipes' });
    showToast('Рецепт збережено у папку «Мої рецепти»');
  }

  async function handleDeleteMyRecipe(recipeId: number) {
    try {
      await recipesApi.remove(recipeId);
      setMealPlanEntries((prev) => prev.filter((e) => e.recipeId !== recipeId));
      await refreshAllRecipeLists();
      showToast('Рецепт видалено');
    } catch (err: any) {
      showToast(err.message || 'Не вдалося видалити рецепт.');
    }
  }

  async function handlePublishRecipe(recipeId: number, isPublished: boolean) {
    try {
      await recipesApi.publish(recipeId, isPublished);
      await refreshAllRecipeLists();
      showToast(
        isPublished
          ? 'Рецепт опубліковано! Тепер його бачать усі користувачі.'
          : 'Рецепт приховано з публічного каталогу.'
      );
    } catch (err: any) {
      showToast(err.message || 'Не вдалося змінити статус публікації.');
    }
  }

  const hasAppliedTopFilters =
    Boolean(appliedTopFilters.search) ||
    appliedTopFilters.mealType !== 'all' ||
    appliedTopFilters.maxBudget > 0;

  const personalizedRecipes = useMemo(() => {
    if (!user || !profile) return [];
    return recipes
      .filter((r) => r.allergyConflicts.length === 0)
      .sort((a, b) => b.personalScore - a.personalScore)
      .slice(0, 6);
  }, [recipes, user, profile]);

  const pantryMatchedRecipes = useMemo(() => {
    if (!appliedPantry.active) return [];
    return [...recipes].sort(
      (a, b) => b.pantryMatchPercent - a.pantryMatchPercent || b.personalScore - a.personalScore
    );
  }, [recipes, appliedPantry]);

  // Лічильник «Збережені» — за всіма вибраними, а не лише за відфільтрованими рецептами.
  const favoritesCount = library.favorites.length;

  return (
    <div className="flex min-h-screen flex-col bg-cream text-zinc-900">
      <CursorEffects />
      <Navbar
        user={user}
        activeView={activeView}
        favoritesCount={favoritesCount}
        mealPlanCount={mealPlanEntries.length}
        onNavigate={(view) => navigate({ view, folder: view === 'favorites' ? 'favorites' : undefined })}
        onOpenAuth={() => openModal('auth')}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <>
            <HeroSection
              showAuthButtons={authChecked && !user}
              onOpenAuth={() => openModal('auth')}
            />

            <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
              <FilterBar
                draftFilters={draftTopFilters}
                hasAppliedFilters={hasAppliedTopFilters || appliedPantry.active}
                pantryCount={pantryItems.length}
                onOpenPantry={() => openModal('pantry')}
                onDraftChange={setDraftTopFilters}
                onApply={handleApplyTopFilters}
                onReset={handleResetAllFilters}
              />

              <div ref={resultsSectionRef} className="space-y-10 scroll-mt-20 pt-3">
                {appliedPantry.active && (
                  <RecipeGrid
                    title="Підібрано під ваші продукти"
                    subtitle={`Рецепти зі збігом по продуктах (найкращі — першими): ${appliedPantry.items.join(', ')}`}
                    recipes={pantryMatchedRecipes}
                    loading={loadingRecipes}
                    emptyMessage="Серед існуючих рецептів не знайдено страв із цими продуктами. Спробуйте додати ще інгредієнти."
                    onSelectRecipe={openRecipeDetail}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToMealPlan={handleQuickAddToMealPlan}
                  />
                )}

                {user && profile && !appliedPantry.active && !hasAppliedTopFilters && (
                  <RecipeGrid
                    title="Персональні рекомендації для вас"
                    subtitle={`Підібрано під вашу ціль, ${profile.plan.recommendedDietLabel.toLowerCase()} та обмеження`}
                    recipes={personalizedRecipes}
                    loading={loadingRecipes}
                    emptyMessage="За обраними параметрами немає рекомендованих страв."
                    onSelectRecipe={openRecipeDetail}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToMealPlan={handleQuickAddToMealPlan}
                  />
                )}

                {!appliedPantry.active && (
                  <RecipeGrid
                    title={
                      hasAppliedTopFilters
                        ? 'Знайдені рецепти за фільтрами'
                        : user
                          ? 'Усі рецепти каталогу'
                          : 'Популярні рецепти'
                    }
                    subtitle="Натисніть «Застосувати» у верхній панелі після вибору бюджету та категорії"
                    recipes={recipes}
                    loading={loadingRecipes}
                    emptyMessage="За вашим запитом рецептів не знайдено. Спробуйте змінити бюджет або скинути фільтри."
                    onSelectRecipe={openRecipeDetail}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToMealPlan={handleQuickAddToMealPlan}
                  />
                )}
              </div>
            </div>
          </>
        )}

        {activeView === 'recipe' && selectedRecipeId !== null && !detailRecipe && (
          <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-zinc-500" role="status">
            Завантаження рецепта...
          </div>
        )}

        {activeView === 'recipe' && selectedRecipeId !== null && detailRecipe && (
          <RecipeDetailView
            key={detailRecipe.id}
            recipe={detailRecipe}
            comments={detailComments}
            pantryItems={pantryItems}
            currentUser={user}
            onBack={() => goBack()}
            onToggleFavorite={handleToggleFavorite}
            onAddToMealPlan={handleDetailedAddToMealPlan}
            onRate={handleRateRecipe}
            onAddComment={handleAddComment}
            onUpdateComment={handleUpdateComment}
            onDeleteComment={handleDeleteComment}
            onRequireAuth={() => openModal('auth')}
          />
        )}

        {activeView === 'profile' && user && profile && (
          <ProfilePage
            user={user}
            profile={profile}
            myRecipesCount={myRecipes.length}
            onSaveProfile={handleSaveProfile}
            onOpenCreateRecipe={() => {
              setEditingMyRecipe(null);
              openModal('create');
            }}
            onOpenMyRecipes={() => navigate({ view: 'favorites', folder: 'my_recipes' })}
            onLogout={handleLogout}
            onLogoutAll={handleLogoutAll}
          />
        )}

        {activeView === 'mealplan' && user && (
          <MealPlanPage
            entries={mealPlanEntries}
            recipes={library.mealPlan}
            profile={profile}
            pantryItems={pantryItems}
            onRemoveEntry={handleRemoveMealPlanEntry}
            onSelectRecipe={openRecipeDetail}
            onBrowseRecipes={() => navigate(HOME_ROUTE)}
          />
        )}

        {activeView === 'favorites' && user && (
          <FavoritesPage
            recipes={library.favorites}
            myRecipes={myRecipes}
            loading={loadingRecipes}
            initialFolder={savedInitialFolder}
            onFolderChange={(folder) => navigate({ view: 'favorites', folder })}
            onSelectRecipe={openRecipeDetail}
            onToggleFavorite={handleToggleFavorite}
            onAddToMealPlan={handleQuickAddToMealPlan}
            onPublishRecipe={handlePublishRecipe}
            onEditRecipe={(recipe) => {
              setEditingMyRecipe(recipe);
              openModal('create');
            }}
            onDeleteRecipe={handleDeleteMyRecipe}
            onOpenCreateRecipe={() => {
              setEditingMyRecipe(null);
              openModal('create');
            }}
          />
        )}

        {activeView === 'moderation' && user && isStaff(user.role) && (
          <AdminModerationPage
            currentUserId={user.id}
            role={user.role}
            tab={adminTab}
            onTabChange={(tab) => navigate({ view: 'moderation', adminTab: tab })}
            onSelectRecipe={openRecipeDetail}
            onRecipesChanged={refreshAllRecipeLists}
          />
        )}
      </main>

      <Footer
        canExport={user?.role === 'superadmin'}
        onError={(msg) => showToast(msg)}
        onNavigate={(view) => {
          if (view === 'profile' && !user) {
            pendingRouteRef.current = { view: 'profile' };
            openModal('auth');
            return;
          }
          navigate({ view });
        }}
      />

      <AddToMealPlanModal
        isOpen={planModalOpen}
        recipe={planRecipe}
        onClose={() => closeModal('plan')}
        onSubmit={handlePlanModalSubmit}
      />

      <PantryModal
        isOpen={pantryModalOpen}
        pantryItems={pantryItems}
        onClose={() => closeModal('pantry')}
        onUpdatePantry={handleUpdatePantry}
        onMatchRecipes={handleMatchPantryRecipes}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => closeModal('auth')}
        onSuccess={handleAuthSuccess}
      />

      <CreateRecipeModal
        isOpen={createModalOpen}
        onClose={() => {
          setEditingMyRecipe(null);
          closeModal('create');
        }}
        onCreate={handleCreateRecipe}
        initial={
          editingMyRecipe
            ? {
                title: editingMyRecipe.title,
                description: editingMyRecipe.description,
                mealType: editingMyRecipe.mealType,
                prepTimeMinutes: editingMyRecipe.prepTimeMinutes,
                servings: editingMyRecipe.servings,
                calories: editingMyRecipe.calories,
                proteinG: editingMyRecipe.proteinG,
                fatG: editingMyRecipe.fatG,
                carbsG: editingMyRecipe.carbsG,
                estimatedCostUah: editingMyRecipe.estimatedCostUah,
                diets: editingMyRecipe.diets,
                allergens: editingMyRecipe.allergens,
                ingredients: editingMyRecipe.ingredients,
                steps: editingMyRecipe.steps,
                imageUrl: editingMyRecipe.imageUrl || undefined,
                isPublished: editingMyRecipe.isPublished,
              }
            : null
        }
        heading={editingMyRecipe ? 'Редагувати власний рецепт' : undefined}
        subheading={
          editingMyRecipe
            ? 'Зміни збережуться у вашій папці «Мої рецепти» (і в каталозі, якщо рецепт опубліковано).'
            : undefined
        }
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-rise fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-zinc-800 py-2.5 pl-3 pr-5 text-sm font-medium text-white shadow-xl shadow-zinc-900/20"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  );
}
