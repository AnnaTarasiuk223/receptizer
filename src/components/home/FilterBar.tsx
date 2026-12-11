import type { FormEvent } from 'react';
import { ChefHat, Search } from 'lucide-react';
import type { FilterState, MealType } from '../../types';

type FilterDraft = Omit<FilterState, 'onlyPantryMatch'>;

interface FilterBarProps {
  draftFilters: FilterDraft;
  hasAppliedFilters: boolean;
  pantryCount: number;
  onDraftChange: (next: FilterDraft) => void;
  onApply: () => void;
  onReset: () => void;
  onOpenPantry: () => void;
}

const MEAL_TABS: Array<{ value: MealType | 'all'; label: string }> = [
  { value: 'all', label: 'Усі страви' },
  { value: 'breakfast', label: 'Сніданок' },
  { value: 'lunch', label: 'Обід' },
  { value: 'dinner', label: 'Вечеря' },
  { value: 'snack', label: 'Перекус' },
  { value: 'dessert', label: 'Десерти' },
];

export function FilterBar({
  draftFilters,
  hasAppliedFilters,
  pantryCount,
  onDraftChange,
  onApply,
  onReset,
  onOpenPantry,
}: FilterBarProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onApply();
  }

  const canReset =
    hasAppliedFilters ||
    Boolean(draftFilters.search) ||
    draftFilters.mealType !== 'all' ||
    draftFilters.maxBudget > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-zinc-200/80 bg-paper/50 p-4 sm:p-5"
    >
      {/* Рядок 1: пошук, бюджет і дії */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Пошук */}
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Пошук рецептів"
            value={draftFilters.search}
            onChange={(e) => onDraftChange({ ...draftFilters, search: e.target.value })}
            placeholder="Пошук за назвою чи інгредієнтом…"
            className="h-10 w-full rounded-full border border-zinc-300 bg-paper pl-11 pr-4 text-[13px] text-zinc-900 placeholder:text-zinc-400"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
        {/* Бюджет — ручне введення */}
        <label
          htmlFor="budget-input"
          className="flex h-10 items-center sm:min-w-0 sm:flex-1 lg:flex-none gap-2 rounded-full border border-zinc-300 bg-paper pl-4 pr-4 text-[13px] text-zinc-600 focus-within:border-emerald-700 focus-within:ring-4 focus-within:ring-emerald-700/15"
        >
          <span className="whitespace-nowrap" title="Вартість однієї порції">Порція до</span>
          <input
            id="budget-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={draftFilters.maxBudget > 0 ? String(draftFilters.maxBudget) : ''}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
              onDraftChange({ ...draftFilters, maxBudget: digits ? Number(digits) : 0 });
            }}
            placeholder="без обмежень"
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-right text-[13px] font-semibold tabular-nums text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 focus:!shadow-none focus:!ring-0 lg:w-24 lg:flex-none"
          />
          <span className="font-semibold text-zinc-500">₴</span>
        </label>

        {/* Дії */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <button type="button" onClick={onOpenPantry} className="btn btn-secondary btn-sm h-10 w-full whitespace-nowrap sm:w-auto">
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            <span>Готувати з наявних продуктів</span>
            {pantryCount > 0 && (
              <span className="rounded-full bg-emerald-700 px-1.5 py-0.5 font-mono text-[11px] leading-none text-white tabular-nums">
                {pantryCount}
              </span>
            )}
          </button>

          <button type="submit" className="btn btn-primary btn-sm h-10 flex-1 whitespace-nowrap sm:flex-none">
            Застосувати
          </button>

          {canReset && (
            <button
              type="button"
              onClick={onReset}
              className="whitespace-nowrap px-1 text-xs font-medium text-zinc-500 underline underline-offset-4 transition-colors hover:text-zinc-900"
            >
              Скинути
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Рядок 2: тип страви — завжди одним рядком (на вузьких екранах прокручується) */}
      <div className="scrollbar-none -mx-1 overflow-x-auto px-1">
        <div
          role="group"
          aria-label="Тип страви"
          className="inline-flex flex-nowrap items-center gap-0.5 rounded-full bg-zinc-100 p-1"
        >
          {MEAL_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={draftFilters.mealType === tab.value}
              onClick={() => onDraftChange({ ...draftFilters, mealType: tab.value })}
              className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                draftFilters.mealType === tab.value
                  ? 'bg-paper text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
