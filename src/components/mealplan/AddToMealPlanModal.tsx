import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Minus, Plus, X } from 'lucide-react';
import { useModalTransition } from '../../hooks/useModalTransition';
import type { DayOfWeek, MealType, Recipe } from '../../types';
import { DAY_LABELS, MEAL_TYPE_LABELS } from '../../utils/nutrition';
import { pluralUk } from '../../utils/plural';

interface AddToMealPlanModalProps {
  isOpen: boolean;
  recipe: Recipe | null;
  onClose: () => void;
  onSubmit: (recipe: Recipe, dayOfWeek: DayOfWeek, mealSlot: MealType, servings: number) => Promise<void>;
}

const DAYS = Object.keys(DAY_LABELS) as DayOfWeek[];
const SLOTS = Object.keys(MEAL_TYPE_LABELS) as MealType[];
const SERVING_STEP = 0.5;
const SERVINGS_MIN = 0.5;
const SERVINGS_MAX = 6;

/** Сьогоднішній день тижня (понеділок — перший). */
function todayKey(): DayOfWeek {
  return DAYS[(new Date().getDay() + 6) % 7];
}

function formatServings(n: number): string {
  const text = Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
  const word = Number.isInteger(n) ? pluralUk(n, ['порція', 'порції', 'порцій']) : 'порції';
  return `${text} ${word}`;
}

/** Вікно вибору дня тижня, прийому їжі та кількості порцій перед додаванням страви до раціону. */
export function AddToMealPlanModal({ isOpen, recipe, onClose, onSubmit }: AddToMealPlanModalProps) {
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(todayKey);
  const [mealSlot, setMealSlot] = useState<MealType>('lunch');
  const [servings, setServings] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Кожне відкриття починається з сьогоднішнього дня і прийому їжі, що відповідає страві.
  useEffect(() => {
    if (!isOpen || !recipe) return;
    setDayOfWeek(todayKey());
    setMealSlot(recipe.mealType);
    setServings(1);
    setError(null);
    setSubmitting(false);
  }, [isOpen, recipe]);

  useEffect(() => {
    if (!isOpen) return;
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

  const { mounted, closing } = useModalTransition(isOpen);
  if (!mounted || !recipe) return null;

  async function handleSubmit() {
    if (!recipe || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(recipe, dayOfWeek, mealSlot, servings);
    } catch (err: any) {
      setError(err?.message || 'Не вдалося додати страву до раціону.');
      setSubmitting(false);
    }
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
      active
        ? 'border-emerald-700 bg-emerald-700 text-white'
        : 'border-zinc-300 bg-paper text-zinc-700 hover:border-zinc-400 hover:text-zinc-900'
    }`;

  return (
    <div
      className={`${closing ? 'animate-fade-out pointer-events-none' : 'animate-fade'} fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${closing ? 'animate-sink' : 'animate-rise'} flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-t-3xl border border-zinc-200 bg-paper shadow-2xl sm:rounded-3xl`}
      >
        <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id="plan-modal-title"
              className="font-editorial text-xl font-semibold text-zinc-900 sm:text-2xl"
            >
              Додати до раціону
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-zinc-600">{recipe.title}</p>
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

        <div className="space-y-5 px-5 pb-7 pt-3 sm:px-6 sm:pb-8">
          <fieldset>
            <legend className="text-sm font-medium text-zinc-800">День тижня</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  aria-pressed={dayOfWeek === day}
                  onClick={() => setDayOfWeek(day)}
                  className={chip(dayOfWeek === day)}
                >
                  {DAY_LABELS[day]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-zinc-800">Прийом їжі</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={mealSlot === slot}
                  onClick={() => setMealSlot(slot)}
                  className={chip(mealSlot === slot)}
                >
                  {MEAL_TYPE_LABELS[slot]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-zinc-800">Кількість порцій</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Менше порцій"
                disabled={servings <= SERVINGS_MIN}
                onClick={() => setServings((s) => Math.max(SERVINGS_MIN, s - SERVING_STEP))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-300 bg-paper text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-24 text-center font-mono text-sm font-semibold tabular-nums text-zinc-900">
                {formatServings(servings)}
              </span>
              <button
                type="button"
                aria-label="Більше порцій"
                disabled={servings >= SERVINGS_MAX}
                onClick={() => setServings((s) => Math.min(SERVINGS_MAX, s + SERVING_STEP))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-300 bg-paper text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Скасувати
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="btn btn-primary inline-flex items-center justify-center gap-2"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Додаємо…'
                  : `Додати: ${DAY_LABELS[dayOfWeek]}, ${MEAL_TYPE_LABELS[mealSlot].toLowerCase()}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
