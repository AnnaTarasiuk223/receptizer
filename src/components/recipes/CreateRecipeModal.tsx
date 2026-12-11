import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useModalTransition } from '../../hooks/useModalTransition';
import { estimateApi, recipesApi } from '../../services/api';
import type { DietType, MealType, RecipeIngredient } from '../../types';
import { COMMON_ALLERGIES, DIET_LABELS, MEAL_TYPE_LABELS } from '../../utils/nutrition';

/** Числове поле, яке дозволяє стерти цифри під час введення без миттєвого скидання в «0». */
function NumericInput({
  value,
  min = 0,
  max,
  step,
  fallback = min,
  onValueChange,
  className,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: string;
  fallback?: number;
  onValueChange: (next: number) => void;
  className?: string;
}) {
  const [text, setText] = useState(() => String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(String(value));
  }, [value, focused]);

  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={focused ? text : String(value)}
      onFocus={() => {
        setFocused(true);
        setText(String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        if (raw.trim() === '') return;
        const n = Number(raw);
        if (Number.isFinite(n)) onValueChange(n);
      }}
      onBlur={() => {
        setFocused(false);
        const n = Number(text);
        if (text.trim() === '' || !Number.isFinite(n)) {
          onValueChange(fallback);
          setText(String(fallback));
        } else {
          const bounded = Math.max(min, max !== undefined ? Math.min(max, n) : n);
          onValueChange(bounded);
          setText(String(bounded));
        }
      }}
      className={className}
    />
  );
}

interface CreateRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: {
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
  }) => Promise<void>;
  /** Рецепт для редагування: форма відкривається вже заповненою. */
  initial?: {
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
  } | null;
  heading?: string;
  subheading?: string;
  /** Показати перемикач «Опублікувати» (адмін-панель). */
  showPublishToggle?: boolean;
}

export function CreateRecipeModal({
  isOpen,
  onClose,
  onCreate,
  initial = null,
  heading,
  subheading,
  showPublishToggle = false,
}: CreateRecipeModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [prepTimeMinutes, setPrepTimeMinutes] = useState(25);
  const [servings, setServings] = useState(2);
  const [calories, setCalories] = useState(420);
  const [proteinG, setProteinG] = useState(28);
  const [fatG, setFatG] = useState(14);
  const [carbsG, setCarbsG] = useState(45);
  const [estimatedCostUah, setEstimatedCostUah] = useState(0);
  const [estimatedTotalCostUah, setEstimatedTotalCostUah] = useState(0);
  const [diets, setDiets] = useState<DietType[]>(['standard']);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([
    { name: '', quantity: 100, unit: 'г' },
  ]);
  const [stepsText, setStepsText] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | undefined>(undefined);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const busyRef = useRef(false);
  busyRef.current = saving || uploadingPhoto;
  const uploadSeqRef = useRef(0);

  // Під час відкриття заповнюємо форму даними рецепта (редагування) або скидаємо до порожньої.
  useEffect(() => {
    if (!isOpen) {
      uploadSeqRef.current += 1;
      return;
    }
    setError(null);
    if (initial) {
      setTitle(initial.title);
      setDescription(initial.description);
      setMealType(initial.mealType);
      setPrepTimeMinutes(initial.prepTimeMinutes);
      setServings(initial.servings);
      setCalories(initial.calories);
      setProteinG(initial.proteinG);
      setFatG(initial.fatG);
      setCarbsG(initial.carbsG);
      setEstimatedCostUah(initial.estimatedCostUah);
      setEstimatedTotalCostUah(initial.estimatedCostUah * initial.servings);
      setDiets(initial.diets.length > 0 ? initial.diets : ['standard']);
      setAllergens(initial.allergens);
      setIngredients(
        initial.ingredients.length > 0
          ? initial.ingredients.map((i) => ({ name: i.name, quantity: i.quantity, unit: i.unit }))
          : [{ name: '', quantity: 100, unit: 'г' }]
      );
      setStepsText(initial.steps.join('\n'));
      setPhotoPreview(initial.imageUrl || null);
      setUploadedImageUrl(initial.imageUrl || undefined);
      setIsPublished(initial.isPublished);
    } else {
      setTitle('');
      setDescription('');
      setMealType('lunch');
      setPrepTimeMinutes(25);
      setServings(2);
      setCalories(420);
      setProteinG(28);
      setFatG(14);
      setCarbsG(45);
      setEstimatedCostUah(0);
      setEstimatedTotalCostUah(0);
      setDiets(['standard']);
      setAllergens([]);
      setIngredients([{ name: '', quantity: 100, unit: 'г' }]);
      setStepsText('');
      setPhotoPreview(null);
      setUploadedImageUrl(undefined);
      setIsPublished(showPublishToggle);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) onCloseRef.current();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, initial, showPublishToggle]);

  // Вартість рахується автоматично за інгредієнтами (орієнтовні ціни в Україні 2026 року).
  useEffect(() => {
    if (!isOpen) return;
    const filled = ingredients.filter((i) => i.name.trim());
    if (filled.length === 0) {
      setEstimatedCostUah(0);
      setEstimatedTotalCostUah(0);
      return;
    }
    const t = window.setTimeout(() => {
      estimateApi
        .cost(filled, servings)
        .then((res) => {
          setEstimatedCostUah(res.estimatedCostUah);
          setEstimatedTotalCostUah(res.estimatedTotalCostUah);
        })
        .catch(() => {});
    }, 400);
    return () => window.clearTimeout(t);
  }, [isOpen, ingredients, servings]);

  const { mounted, closing } = useModalTransition(isOpen);
  if (!mounted) return null;

  function toggleDiet(diet: DietType) {
    setDiets((prev) =>
      prev.includes(diet) ? prev.filter((d) => d !== diet) : [...prev, diet]
    );
  }

  function toggleAllergen(item: string) {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }

  function updateIngredient(index: number, patch: Partial<RecipeIngredient>) {
    setIngredients((prev) =>
      prev.map((ing, i) => (i === index ? { ...ing, ...patch } : ing))
    );
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Підтримуються лише файли PNG, JPEG або WebP.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Розмір фото не повинен перевищувати 4 МБ.');
      return;
    }

    const seq = ++uploadSeqRef.current;
    setError(null);
    setUploadingPhoto(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Не вдалося прочитати файл.'));
        reader.readAsDataURL(file);
      });
      if (seq !== uploadSeqRef.current) return;
      setPhotoPreview(dataUrl);
      const res = await recipesApi.uploadPhoto(dataUrl);
      if (seq !== uploadSeqRef.current) return;
      setUploadedImageUrl(res.imageUrl);
    } catch (err: any) {
      if (seq !== uploadSeqRef.current) return;
      setError(err.message || 'Не вдалося завантажити фото.');
      setPhotoPreview(null);
      setUploadedImageUrl(undefined);
    } finally {
      if (seq === uploadSeqRef.current) setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const validIngredients = ingredients.filter(
      (i) => i.name.trim().length > 0 && i.quantity > 0
    );
    const steps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (validIngredients.length === 0) {
      setError('Додайте хоча б один інгредінт.');
      return;
    }
    if (steps.length === 0) {
      setError('Додайте хоча б один крок приготування (кожен крок з нового рядка).');
      return;
    }

    setSaving(true);
    try {
      await onCreate({
        title,
        description,
        mealType,
        prepTimeMinutes,
        servings,
        calories,
        proteinG,
        fatG,
        carbsG,
        estimatedCostUah,
        diets: diets.length > 0 ? diets : ['standard'],
        allergens,
        ingredients: validIngredients,
        steps,
        imageUrl: uploadedImageUrl,
        isPublished: showPublishToggle ? isPublished : (initial?.isPublished ?? false),
      });
      setTitle('');
      setDescription('');
      setStepsText('');
      setIngredients([{ name: '', quantity: 100, unit: 'г' }]);
      setPhotoPreview(null);
      setUploadedImageUrl(undefined);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Не вдалося зберегти рецепт.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={`${closing ? 'animate-fade-out pointer-events-none' : 'animate-fade'} fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-xs`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-recipe-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving && !uploadingPhoto) onClose();
      }}
    >
      <div className={`${closing ? 'animate-sink' : 'animate-rise'} max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-paper p-6 shadow-xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <h2
              id="create-recipe-title"
              className="font-editorial text-2xl font-semibold text-zinc-900"
            >
              {heading ?? 'Створити власний рецепт'}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              {subheading ??
                'Після збереження рецепт буде доступний лише вам у вкладці «Збережені → Мої рецепти». Там ви зможете опублікувати його для всіх користувачів.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити форму"
            className="rounded-xl p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Photo upload */}
          <div>
            <label className="block text-sm font-medium text-zinc-800">
              Фотографія страви <span className="font-normal text-zinc-500">(необов’язково)</span>
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {photoPreview ? (
                <div className="relative h-24 w-32 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                  <img
                    src={photoPreview}
                    alt="Попередній перегляд страви"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      uploadSeqRef.current += 1;
                      setUploadingPhoto(false);
                      setPhotoPreview(null);
                      setUploadedImageUrl(undefined);
                    }}
                    aria-label="Прибрати фото"
                    className="absolute right-1 top-1 rounded-lg bg-zinc-900/75 p-1 text-white hover:bg-zinc-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                            ) : null}

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-emerald-700 hover:bg-emerald-50/40">
                <ImagePlus className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>
                  {uploadingPhoto
                    ? 'Завантаження фото...'
                    : photoPreview
                      ? 'Змінити фото'
                      : 'Додати своє фото (PNG, JPEG, WebP)'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
            </div>
            {!photoPreview && (
              <p className="mt-1.5 text-xs text-zinc-500">
                Без фото на картці буде нейтральна заглушка — фото можна додати будь-коли.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-800">Назва страви</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Наприклад, Теплий салат із гречкою та овочами"
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-800">Короткий опис</label>
              <textarea
                rows={2}
                required
                minLength={10}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Опишіть смак, особливості та користь страви..."
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800">Прийом їжі</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              >
                {Object.entries(MEAL_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="block text-sm font-medium text-zinc-800">Вартість (рахується за продуктами)</p>
              <p className="mt-1 rounded-xl border border-zinc-200 bg-cream px-3 py-2 font-mono text-sm tabular-nums text-zinc-900">
                {estimatedTotalCostUah > 0
                  ? `${estimatedTotalCostUah} ₴ · ${estimatedCostUah} ₴ за порцію`
                  : 'Додайте інгредієнти'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800">Час (хвилин)</label>
              <NumericInput
                min={5}
                max={300}
                fallback={20}
                value={prepTimeMinutes}
                onValueChange={setPrepTimeMinutes}
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800">Кількість порцій</label>
              <NumericInput
                min={1}
                max={12}
                fallback={2}
                value={servings}
                onValueChange={setServings}
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Nutrition inputs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600">Калорії (ккал)</label>
              <NumericInput
                min={0}
                max={2500}
                fallback={0}
                value={calories}
                onValueChange={setCalories}
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-1.5 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600">Білки (г)</label>
              <NumericInput
                min={0}
                max={1000}
                step="0.5"
                fallback={0}
                value={proteinG}
                onValueChange={setProteinG}
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-1.5 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600">Жири (г)</label>
              <NumericInput
                min={0}
                max={1000}
                step="0.5"
                fallback={0}
                value={fatG}
                onValueChange={setFatG}
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-1.5 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600">Вуглеводи (г)</label>
              <NumericInput
                min={0}
                max={1000}
                step="0.5"
                fallback={0}
                value={carbsG}
                onValueChange={setCarbsG}
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-1.5 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Ingredients editor */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-zinc-800">Інгредієнти</label>
              {ingredients.length < 40 && (
                <button
                  type="button"
                  onClick={() =>
                    setIngredients((prev) => [...prev, { name: '', quantity: 50, unit: 'г' }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Додати рядок</span>
                </button>
              )}
            </div>
            <div className="mt-2 space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={100}
                    placeholder="Назва продукту"
                    value={ing.name}
                    onChange={(e) => updateIngredient(idx, { name: e.target.value })}
                    className="flex-1 rounded-xl border border-zinc-300 px-3 py-1.5 text-sm"
                  />
                  <NumericInput
                    min={0.1}
                    max={100000}
                    step="any"
                    fallback={1}
                    value={ing.quantity}
                    onValueChange={(q) => updateIngredient(idx, { quantity: q })}
                    className="w-20 rounded-xl border border-zinc-300 px-2.5 py-1.5 font-mono text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    maxLength={20}
                    value={ing.unit}
                    onChange={(e) => updateIngredient(idx, { unit: e.target.value })}
                    className="w-16 rounded-xl border border-zinc-300 px-2.5 py-1.5 text-sm"
                  />
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setIngredients((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Видалити інгредієнт"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Steps */}
          <div>
            <label className="block text-sm font-medium text-zinc-800">
              Кроки приготування (кожен крок з нового рядка)
            </label>
            <textarea
              rows={4}
              required
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder={'Наріжте овочі.\nОбсмажте на сковороді 5 хвилин.'}
              className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          {/* Diets & Allergens */}
          <div className="space-y-3 border-t border-zinc-200 pt-4">
            <div>
              <p className="mb-1.5 text-xs font-medium text-zinc-600">Відповідність дієтам:</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(DIET_LABELS).map(([key, label]) => {
                  const active = diets.includes(key as DietType);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleDiet(key as DietType)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-zinc-600">Можливі алергени:</p>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_ALLERGIES.map((item) => {
                  const active = allergens.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleAllergen(item)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-red-800">
              {error}
            </div>
          )}

          {showPublishToggle && (
            <label className="flex items-center gap-2.5 text-sm text-zinc-800">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
              />
              Опублікувати — рецепт бачать усі користувачі
            </label>
          )}

          <div className="flex justify-end gap-3 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="btn btn-primary"
            >
              {saving ? 'Збереження...' : 'Зберегти'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
