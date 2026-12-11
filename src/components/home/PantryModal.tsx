import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, ChefHat, Plus, Search, X } from 'lucide-react';
import { COMMON_PANTRY_ITEMS } from '../../utils/nutrition';
import { useModalTransition } from '../../hooks/useModalTransition';

interface PantryModalProps {
  isOpen: boolean;
  pantryItems: string[];
  onClose: () => void;
  onUpdatePantry: (items: string[]) => void;
  onMatchRecipes: () => void;
}

export function PantryModal({
  isOpen,
  pantryItems,
  onClose,
  onUpdatePantry,
  onMatchRecipes,
}: PantryModalProps) {
  const [query, setQuery] = useState('');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const normalizedQuery = query.trim().toLowerCase();

  const suggestions = useMemo(
    () =>
      COMMON_PANTRY_ITEMS.filter((item) => !normalizedQuery || item.includes(normalizedQuery)),
    [normalizedQuery]
  );

  const { mounted, closing } = useModalTransition(isOpen);
  if (!mounted) return null;

  function toggleItem(item: string) {
    const normalized = item.trim().toLowerCase();
    onUpdatePantry(
      pantryItems.includes(normalized)
        ? pantryItems.filter((i) => i !== normalized)
        : [...pantryItems, normalized]
    );
  }

  function handleAddCustom(e: FormEvent) {
    e.preventDefault();
    if (!normalizedQuery) return;
    if (!pantryItems.includes(normalizedQuery)) {
      onUpdatePantry([...pantryItems, normalizedQuery]);
    }
    setQuery('');
  }

  function handleMatch() {
    onMatchRecipes();
    onClose();
  }

  const canAddCustom =
    normalizedQuery.length > 0 &&
    !COMMON_PANTRY_ITEMS.includes(normalizedQuery) &&
    !pantryItems.includes(normalizedQuery);

  return (
    <div
      className={`${closing ? 'animate-fade-out pointer-events-none' : 'animate-fade'} fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pantry-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`${closing ? 'animate-sink' : 'animate-rise'} flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-paper shadow-2xl sm:rounded-3xl`}>
        {/* Шапка */}
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-5 sm:px-6">
          <div>
            <h2
              id="pantry-modal-title"
              className="font-editorial text-xl font-semibold text-zinc-900 sm:text-2xl"
            >
              Що є вдома?
            </h2>
            <p className="mt-0.5 text-[13px] leading-relaxed text-zinc-600">
              Знайдіть і оберіть продукти — ми підберемо страви, які з них можна приготувати.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити"
            className="rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Пошук / додавання */}
        <form onSubmit={handleAddCustom} className="px-5 sm:px-6">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Знайти або додати продукт (напр. картопля, сир, тунець)…"
              className="h-10 w-full rounded-full border border-zinc-300 bg-paper pl-10 pr-4 text-[13px] text-zinc-900 placeholder:text-zinc-400"
            />
          </div>
        </form>

        {/* Список */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {pantryItems.length > 0 && (
            <div className="mb-4 rounded-xl bg-zinc-100 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-zinc-700">
                  Обрано ({pantryItems.length}):
                </span>
                {pantryItems.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className="animate-pop group inline-flex h-6 items-center gap-1 rounded-full border border-zinc-300 bg-paper pl-2.5 pr-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-200"
                  >
                    <span>{item}</span>
                    <X
                      className="h-3 w-3 text-zinc-500 transition-transform group-hover:rotate-90"
                      aria-hidden="true"
                    />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onUpdatePantry([])}
                  className="ml-auto text-xs font-medium text-zinc-500 underline underline-offset-4 hover:text-zinc-900"
                >
                  Очистити
                </button>
              </div>
            </div>
          )}

          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            {normalizedQuery ? 'Результати пошуку' : 'Базові продукти'}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {canAddCustom && (
              <button
                type="button"
                onClick={handleAddCustom}
                className="animate-pop inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-emerald-700 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Додати «{normalizedQuery}»
              </button>
            )}
            {suggestions.map((item) => {
              const active = pantryItems.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(item)}
                  aria-pressed={active}
                  className={`inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs font-medium transition-all duration-200 active:scale-95 ${
                    active
                      ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                      : 'border-zinc-300 bg-paper text-zinc-700 hover:-translate-y-px hover:border-emerald-400 hover:bg-emerald-50'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {item}
                </button>
              );
            })}
            {suggestions.length === 0 && !canAddCustom && (
              <p className="text-[13px] text-zinc-500">Такий продукт уже додано.</p>
            )}
          </div>
        </div>

        {/* Підвал */}
        <div className="flex items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-5 py-3 sm:px-6">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Скасувати
          </button>
          <button
            type="button"
            onClick={handleMatch}
            disabled={pantryItems.length === 0}
            className="btn btn-primary"
          >
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            <span>Підібрати рецепти</span>
            {pantryItems.length > 0 && (
              <span className="rounded-full bg-white/25 px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums">
                {pantryItems.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
