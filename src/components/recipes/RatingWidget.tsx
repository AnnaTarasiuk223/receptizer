import { useState } from 'react';
import { Star } from 'lucide-react';
import { pluralUk } from '../../utils/plural';

interface RatingWidgetProps {
  averageRating: number;
  ratingCount: number;
  userRating: number | null;
  isAuthenticated: boolean;
  /** Власний рецепт оцінювати не можна (так само перевіряє і сервер). */
  isOwnRecipe?: boolean;
  onRate: (rating: number) => Promise<void>;
  onRequireAuth: () => void;
}

export function RatingWidget({
  averageRating,
  ratingCount,
  userRating,
  isAuthenticated,
  isOwnRecipe = false,
  onRate,
  onRequireAuth,
}: RatingWidgetProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayStars = hovered ?? userRating ?? 0;

  async function handleSelect(star: number) {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (isOwnRecipe) return;
    setSaving(true);
    setError(null);
    try {
      await onRate(star);
    } catch (err: any) {
      setError(err.message || 'Не вдалося зберегти оцінку.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-zinc-900">Оцінка рецепта</h2>
          <p className="mt-1 text-sm text-zinc-600">
            {isOwnRecipe
              ? 'Це ваш рецепт — його оцінюють інші користувачі.'
              : userRating
                ? `Ваша поточна оцінка: ${userRating} з 5 (ви можете змінити її у будь-який момент).`
                : 'Поставте оцінку від 1 до 5 — кожен користувач має одну оцінку на рецепт.'}
          </p>
          {error && (
            <p className="mt-1 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {ratingCount > 0 ? averageRating.toFixed(1) : '—'}
            </p>
            <p className="text-xs text-zinc-500">
              {ratingCount} {pluralUk(ratingCount, ['оцінка', 'оцінки', 'оцінок'])}
            </p>
          </div>

          {!isOwnRecipe && (
          <div
            className="flex items-center gap-1"
            onMouseLeave={() => setHovered(null)}
            role="group"
            aria-label="Оцінити рецепт від 1 до 5"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= displayStars;
              return (
                <button
                  key={star}
                  type="button"
                  disabled={saving}
                  onMouseEnter={() => setHovered(star)}
                  onClick={() => handleSelect(star)}
                  aria-label={`Поставити ${star} з 5`}
                  className="rounded-lg p-1.5 transition-transform hover:scale-110 disabled:opacity-60"
                >
                  <Star
                    className={`h-6 w-6 transition-colors ${
                      filled ? 'fill-amber-500 text-amber-500' : 'text-zinc-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
