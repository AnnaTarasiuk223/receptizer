import { Apple, Cake, Coffee, Soup, UtensilsCrossed } from 'lucide-react';
import type { MealType } from '../../types';
import { MEAL_TYPE_LABELS } from '../../utils/nutrition';

const STYLES: Record<MealType, { icon: typeof Coffee; bg: string; fg: string }> = {
  breakfast: { icon: Coffee, bg: 'from-[#f1e7d3] to-[#e6d6b8]', fg: 'text-[#8a6a3d]' },
  lunch: { icon: Soup, bg: 'from-[#e9ebdc] to-[#d6dabd]', fg: 'text-emerald-800' },
  dinner: { icon: UtensilsCrossed, bg: 'from-[#ece1d5] to-[#dccab8]', fg: 'text-zinc-700' },
  snack: { icon: Apple, bg: 'from-[#ece8d6] to-[#ddd8bc]', fg: 'text-emerald-800' },
  dessert: { icon: Cake, bg: 'from-[#f2e3dc] to-[#e5cdc2]', fg: 'text-rose-600' },
};

interface RecipePlaceholderProps {
  mealType: MealType;
  size?: 'sm' | 'lg';
  className?: string;
}

/** Спокійна заглушка, поки до рецепта не додано фото. */
export function RecipePlaceholder({ mealType, size = 'sm', className = '' }: RecipePlaceholderProps) {
  const style = STYLES[mealType] ?? STYLES.dinner;
  const Icon = style.icon;
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br ${style.bg} ${style.fg} ${className}`}
      role="img"
      aria-label={`Без фото: ${MEAL_TYPE_LABELS[mealType]}`}
    >
      <Icon className={size === 'lg' ? 'h-14 w-14 stroke-[1.25]' : 'h-9 w-9 stroke-[1.25]'} aria-hidden="true" />
      <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
        {MEAL_TYPE_LABELS[mealType]}
      </span>
    </div>
  );
}
