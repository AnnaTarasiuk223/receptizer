import { useEffect, useState } from 'react';
import { Ban, Eye, EyeOff, Pencil, Plus, ShieldAlert, ShieldCheck, ShieldOff, Trash2, UserCheck } from 'lucide-react';
import {
  adminApi,
  recipesApi,
  type AdminRecipeRow,
  type AdminUserRow,
  type RecipeFormInput,
} from '../../services/api';
import type { RecipeComment, UserRole } from '../../types';
import { CreateRecipeModal } from '../recipes/CreateRecipeModal';
import { MEAL_TYPE_LABELS, formatDateTimeUk } from '../../utils/nutrition';

interface AdminModerationPageProps {
  currentUserId: number;
  role: UserRole;
  onSelectRecipe: (recipeId: number) => void;
  /** Викликається після будь-якої зміни рецептів, щоб оновити каталог, вибрані й раціон. */
  onRecipesChanged?: () => void;
  /** Відкрита вкладка (застосунок бере її з адреси сторінки). */
  tab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
}

type AdminTab = 'comments' | 'users' | 'recipes';

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {message}
    </div>
  );
}

function UsersTab({ currentUserId, isSuper }: { currentUserId: number; isSuper: boolean }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [blockTarget, setBlockTarget] = useState<AdminUserRow | null>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!blockTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBlockTarget(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [blockTarget]);

  useEffect(() => {
    adminApi
      .listUsers()
      .then((res) => setUsers(res.users))
      .catch((err: any) => setError(err.message || 'Не вдалося завантажити користувачів.'))
      .finally(() => setLoading(false));
  }, []);

  async function run(user: AdminUserRow, action: () => Promise<{ user: AdminUserRow }>) {
    setBusyId(user.id);
    setError(null);
    try {
      const res = await action();
      setUsers((prev) => prev.map((u) => (u.id === user.id ? res.user : u)));
    } catch (err: any) {
      setError(err.message || 'Не вдалося виконати дію.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmBlock() {
    if (!blockTarget) return;
    const target = blockTarget;
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setError('Вкажіть причину блокування (щонайменше 3 символи).');
      return;
    }
    setBlockTarget(null);
    setReason('');
    await run(target, () => adminApi.setUserBlocked(target.id, true, trimmed));
  }

  if (loading) {
    return (
      <div className="surface p-8 text-center text-sm text-zinc-500">
        Завантаження користувачів...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && <ErrorBox message={error} />}
      <div className="surface divide-y divide-zinc-200">
        {users.map((u) => {
          const isSelf = u.id === currentUserId;
          // Адмін блокує лише звичайних користувачів; головний адмін — також адміністраторів.
          const canBlock = !isSelf && u.role !== 'superadmin' && (isSuper || u.role === 'user');
          const canChangeRole = isSuper && !isSelf && u.role !== 'superadmin';
          return (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-zinc-900">{u.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      u.role === 'user' ? 'bg-zinc-100 text-zinc-600' : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {u.role === 'superadmin'
                      ? 'Головний адміністратор'
                      : u.role === 'admin'
                        ? 'Адміністратор'
                        : 'Користувач'}
                  </span>
                  {u.blocked && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                      Заблоковано
                    </span>
                  )}
                  {isSelf && <span className="text-xs text-zinc-500">це ви</span>}
                </div>
                <p className="truncate text-xs text-zinc-500">{u.email}</p>
                {u.blocked && u.blockReason && (
                  <p className="mt-0.5 text-xs text-rose-700">Причина: {u.blockReason}</p>
                )}
              </div>

              {(canBlock || canChangeRole) && (
                <div className="flex flex-wrap items-center gap-2">
                  {!canChangeRole ? null : u.role === 'admin' ? (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => run(u, () => adminApi.setUserRole(u.id, 'user'))}
                      className="btn btn-secondary btn-sm"
                    >
                      <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Забрати права
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === u.id || u.blocked}
                      onClick={() => run(u, () => adminApi.setUserRole(u.id, 'admin'))}
                      className="btn btn-primary btn-sm"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Зробити адміном
                    </button>
                  )}
                  {canBlock && (
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() =>
                      u.blocked
                        ? run(u, () => adminApi.setUserBlocked(u.id, false))
                        : (setError(null), setReason(''), setBlockTarget(u))
                    }
                    className={`btn btn-secondary btn-sm ${u.blocked ? '' : 'text-rose-700'}`}
                  >
                    {u.blocked ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Розблокувати
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Заблокувати
                      </>
                    )}
                  </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {blockTarget && (
        <div
          className="animate-fade fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="block-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setBlockTarget(null);
          }}
        >
          <div className="animate-rise w-full max-w-md rounded-2xl border border-zinc-200 bg-paper p-5 shadow-xl">
            <h3 id="block-title" className="font-editorial text-xl font-semibold text-zinc-900">
              Заблокувати користувача
            </h3>
            <p className="mt-1 text-sm text-zinc-600">
              {blockTarget.name} ({blockTarget.email}) не зможе увійти в акаунт. Користувач побачить
              причину блокування.
            </p>
            <label htmlFor="block-reason" className="mt-4 block text-sm font-medium text-zinc-800">
              Причина блокування
            </label>
            <textarea
              id="block-reason"
              autoFocus
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Наприклад: образливі коментарі під рецептами"
              className="mt-1.5 w-full resize-none rounded-xl border border-zinc-300 bg-paper px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400"
            />
            <div className="mt-1 text-right text-[11px] text-zinc-400">{reason.length}/300</div>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setBlockTarget(null)} className="btn btn-ghost">
                Скасувати
              </button>
              <button
                type="button"
                onClick={confirmBlock}
                disabled={reason.trim().length < 3}
                className="btn btn-dark"
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                Заблокувати
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RecipesTab({
  onSelectRecipe,
  onRecipesChanged,
}: {
  onSelectRecipe: (id: number) => void;
  onRecipesChanged?: () => void;
}) {
  const [recipes, setRecipes] = useState<AdminRecipeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [editor, setEditor] = useState<
    { mode: 'create' } | { mode: 'edit'; id: number; initial: RecipeFormInput } | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);

  function toRow(r: { id: number; title: string; mealType: AdminRecipeRow['mealType']; authorName?: string | null; isPublished: boolean; imageUrl: string }): AdminRecipeRow {
    return {
      id: r.id,
      title: r.title,
      mealType: r.mealType,
      authorName: r.authorName ?? null,
      isPublished: r.isPublished,
      imageUrl: r.imageUrl,
    };
  }

  async function openEdit(r: AdminRecipeRow) {
    setBusyId(r.id);
    setError(null);
    setNotice(null);
    try {
      const { recipe } = await adminApi.getRecipe(r.id);
      setEditor({
        mode: 'edit',
        id: recipe.id,
        initial: {
          title: recipe.title,
          description: recipe.description,
          mealType: recipe.mealType,
          prepTimeMinutes: recipe.prepTimeMinutes,
          servings: recipe.servings,
          calories: recipe.calories,
          proteinG: recipe.proteinG,
          fatG: recipe.fatG,
          carbsG: recipe.carbsG,
          estimatedCostUah: recipe.estimatedCostUah,
          diets: recipe.diets,
          allergens: recipe.allergens,
          ingredients: recipe.ingredients,
          steps: recipe.steps,
          imageUrl: recipe.imageUrl || undefined,
          isPublished: recipe.isPublished,
        },
      });
    } catch (err: any) {
      setError(err.message || 'Не вдалося відкрити рецепт для редагування.');
    } finally {
      setBusyId(null);
    }
  }

  async function saveRecipe(input: RecipeFormInput) {
    if (!editor) return;
    if (editor.mode === 'edit') {
      const { recipe } = await adminApi.updateRecipe(editor.id, input);
      setRecipes((prev) => prev.map((x) => (x.id === recipe.id ? toRow(recipe) : x)));
      onRecipesChanged?.();
      setNotice(`Зміни в рецепті «${recipe.title}» збережено.`);
    } else {
      const { recipe } = await adminApi.createRecipe(input);
      setRecipes((prev) => [toRow(recipe), ...prev]);
      onRecipesChanged?.();
      setNotice(`Рецепт «${recipe.title}» додано.`);
    }
  }

  useEffect(() => {
    adminApi
      .listRecipes()
      .then((res) => setRecipes(res.recipes))
      .catch((err: any) => setError(err.message || 'Не вдалося завантажити рецепти.'))
      .finally(() => setLoading(false));
  }, []);

  async function togglePublished(r: AdminRecipeRow) {
    setBusyId(r.id);
    setError(null);
    try {
      await adminApi.setRecipePublished(r.id, !r.isPublished);
      setRecipes((prev) => prev.map((x) => (x.id === r.id ? { ...x, isPublished: !r.isPublished } : x)));
      onRecipesChanged?.();
    } catch (err: any) {
      setError(err.message || 'Не вдалося змінити видимість.');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(r: AdminRecipeRow) {
    if (!window.confirm(`Видалити рецепт «${r.title}» назавжди? Разом із ним зникнуть оцінки та коментарі.`)) {
      return;
    }
    setBusyId(r.id);
    setError(null);
    try {
      await adminApi.deleteRecipe(r.id);
      setRecipes((prev) => prev.filter((x) => x.id !== r.id));
      onRecipesChanged?.();
    } catch (err: any) {
      setError(err.message || 'Не вдалося видалити рецепт.');
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <div className="surface p-8 text-center text-sm text-zinc-500">Завантаження рецептів...</div>;
  }

  const q = query.trim().toLowerCase();
  const visible = q ? recipes.filter((r) => r.title.toLowerCase().includes(q)) : recipes;

  return (
    <div className="space-y-3">
      {error && <ErrorBox message={error} />}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Пошук рецепта за назвою…"
          className="h-9 w-full max-w-sm rounded-full border border-zinc-300 bg-paper px-4 text-[13px] text-zinc-900 placeholder:text-zinc-400"
        />
        <button
          type="button"
          onClick={() => {
            setError(null);
            setNotice(null);
            setEditor({ mode: 'create' });
          }}
          className="btn btn-primary btn-sm"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Додати рецепт
        </button>
      </div>
      <div className="surface divide-y divide-zinc-200">
        {visible.length === 0 && (
          <p className="p-6 text-center text-sm text-zinc-500">Рецептів не знайдено.</p>
        )}
        {visible.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onSelectRecipe(r.id)}
                className="truncate text-left text-sm font-semibold text-zinc-900 hover:text-emerald-700 hover:underline"
              >
                {r.title}
              </button>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span>{MEAL_TYPE_LABELS[r.mealType]}</span>
                <span aria-hidden="true">·</span>
                <span>{r.authorName || 'Reciptizer'}</span>
                {!r.isPublished && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                    Приховано
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() => openEdit(r)}
                className="btn btn-secondary btn-sm"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Редагувати
              </button>
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() => togglePublished(r)}
                className="btn btn-secondary btn-sm"
              >
                {r.isPublished ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Приховати
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Опублікувати
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() => remove(r)}
                className="btn btn-secondary btn-sm text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Видалити
              </button>
            </div>
          </div>
        ))}
      </div>

      <CreateRecipeModal
        isOpen={editor !== null}
        onClose={() => setEditor(null)}
        onCreate={saveRecipe}
        initial={editor?.mode === 'edit' ? editor.initial : null}
        heading={editor?.mode === 'edit' ? 'Редагувати рецепт' : 'Додати рецепт'}
        subheading={
          editor?.mode === 'edit'
            ? 'Зміни одразу з’являться в каталозі. Автор рецепта не змінюється.'
            : 'Рецепт буде додано від вашого імені. Позначте «Опублікувати», щоб його побачили всі.'
        }
        showPublishToggle
      />
    </div>
  );
}

export function AdminModerationPage({
  currentUserId,
  role,
  onSelectRecipe,
  onRecipesChanged,
  tab: tabProp = 'comments',
  onTabChange,
}: AdminModerationPageProps) {
  const isSuper = role === 'superadmin';
  const [tab, setTabState] = useState<AdminTab>(tabProp);

  useEffect(() => {
    setTabState(tabProp);
  }, [tabProp]);

  function setTab(next: AdminTab) {
    if (next === tab) return;
    setTabState(next);
    onTabChange?.(next);
  }
  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const res = await recipesApi.getAdminComments();
      setComments(res.comments);
    } catch (err: any) {
      setError(err.message || 'Не вдалося завантажити коментарі.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tab === 'comments') loadAll();
  }, [tab]);

  async function handleToggleModeration(comment: RecipeComment) {
    try {
      const res = await recipesApi.updateComment(comment.id, {
        isModerated: !comment.isModerated,
        moderationNote: !comment.isModerated ? 'Приховано адміністратором' : undefined,
      });
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, ...res.comment } : c))
      );
    } catch (err: any) {
      setError(err.message || 'Помилка модерації.');
    }
  }

  async function handleDelete(commentId: number) {
    try {
      await recipesApi.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err: any) {
      setError(err.message || 'Не вдалося видалити коментар.');
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-zinc-900">Адмін-панель</h1>
        <p className="mt-1 text-sm text-zinc-600">
          {isSuper
            ? 'Модерація коментарів, керування рецептами, користувачами та адміністраторами.'
            : 'Модерація коментарів, керування рецептами та блокування користувачів.'}
        </p>
      </div>

      <div className="inline-flex gap-0.5 rounded-full bg-zinc-100 p-0.5">
        {(
          [
            ['comments', 'Коментарі'],
            ['recipes', 'Рецепти'],
            ['users', 'Користувачі'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              tab === value
                ? 'bg-paper text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' ? (
        <UsersTab currentUserId={currentUserId} isSuper={isSuper} />
      ) : tab === 'recipes' ? (
        <RecipesTab onSelectRecipe={onSelectRecipe} onRecipesChanged={onRecipesChanged} />
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="surface p-8 text-center text-sm text-zinc-500">
              Завантаження коментарів...
            </div>
          ) : comments.length === 0 ? (
            <div className="surface p-8 text-center text-sm text-zinc-500">
              Коментарів користувачів поки що немає.
            </div>
          ) : (
            <div className="surface divide-y divide-zinc-200">
              {comments.map((comment) => (
                <div key={comment.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm">
                      <span className="font-semibold text-zinc-900">{comment.userName}</span>
                      <span className="mx-2 text-zinc-300" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectRecipe(comment.recipeId)}
                        className="font-medium text-emerald-700 hover:underline"
                      >
                        {comment.recipeTitle || `Рецепт #${comment.recipeId}`}
                      </button>
                      <span className="mx-2 text-zinc-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-zinc-500">
                        {formatDateTimeUk(comment.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleModeration(comment)}
                        className="btn btn-secondary btn-sm"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{comment.isModerated ? 'Відновити показ' : 'Приховати'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="btn btn-secondary btn-sm text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Видалити</span>
                      </button>
                    </div>
                  </div>

                  <p
                    className={`mt-2 text-sm ${
                      comment.isModerated ? 'italic text-zinc-400 line-through' : 'text-zinc-700'
                    }`}
                  >
                    {comment.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
