import { ArrowRight, Heart } from 'lucide-react';

interface HeroSectionProps {
  /** Кнопки «Створити кабінет» / «Увійти» — лише для гостя. */
  showAuthButtons: boolean;
  onOpenAuth: () => void;
}

// Логотип лежить у public/, тож сервер віддає його як звичайний файл (як і фото рецептів).
const LOGO_SRC = '/logo.png';

export function HeroSection({ showAuthButtons, onOpenAuth }: HeroSectionProps) {
  return (
    <section className="border-b border-zinc-300/70 bg-gradient-to-b from-linen to-cream">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-4 px-4 py-6 sm:px-6 md:grid-cols-12 lg:px-8 lg:py-7">
        <div className="animate-rise flex flex-col md:col-span-8">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-zinc-300 bg-paper/70 px-3 py-1 text-xs font-semibold text-zinc-700">
            <Heart className="h-3 w-3 fill-rose-600 text-rose-600" aria-hidden="true" />
            Персональний планувальник харчування
          </span>
          <h1 className="mt-3 max-w-2xl text-balance text-2xl font-semibold leading-tight tracking-tight text-zinc-900 sm:text-3xl lg:text-[2.125rem]">
            Рецепти та щоденний раціон під вашу дієту, бюджет і продукти вдома
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-600">
            Вкажіть параметри тіла, ціль харчування та алергії — і отримуйте добову норму
            калорій, порційність та добірку рецептів, які підходять саме вам.
          </p>
          {showAuthButtons && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={onOpenAuth} className="btn btn-primary btn-lg">
                <span>Створити кабінет</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={onOpenAuth} className="btn btn-secondary btn-lg">
                Увійти
              </button>
            </div>
          )}
        </div>

        <div
          className="animate-rise hidden justify-center md:col-span-4 md:flex"
          style={{ animationDelay: '120ms' }}
        >
          <img
            src={LOGO_SRC}
            alt="Reciptizer"
            width={286}
            height={363}
            className="animate-float h-40 w-auto select-none drop-shadow-sm lg:h-44"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
}
