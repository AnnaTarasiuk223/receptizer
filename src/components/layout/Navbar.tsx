import { Heart, LogIn, UserRound } from 'lucide-react';
import { motion } from 'motion/react';
import type { ActiveView, User } from '../../types';
import { isStaff } from '../../utils/nutrition';

interface NavbarProps {
  user: User | null;
  activeView: ActiveView;
  favoritesCount: number;
  mealPlanCount: number;
  onNavigate: (view: ActiveView) => void;
  onOpenAuth: () => void;
}

export function Navbar({
  user,
  activeView,
  favoritesCount,
  mealPlanCount,
  onNavigate,
  onOpenAuth,
}: NavbarProps) {
  const items: Array<{
    view: ActiveView;
    label: string;
    count?: number;
    needsAuth: boolean;
    heart?: boolean;
  }> = [
    { view: 'home', label: 'Рецепти', needsAuth: false },
    { view: 'mealplan', label: 'Мій раціон', count: mealPlanCount, needsAuth: true },
    { view: 'favorites', label: 'Збережені', count: favoritesCount, needsAuth: true, heart: true },
  ];
  if (isStaff(user?.role)) {
    items.push({ view: 'moderation', label: 'Адмін-панель', needsAuth: false });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 sm:px-6 md:h-14 md:flex-nowrap md:py-0 lg:px-8">
        {/* Бренд */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4"
          aria-label="Reciptizer — на головну"
        >
          <img
            src="/logo.png"
            alt=""
            className="h-9 w-auto transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
          />
          <span className="font-editorial text-[22px] font-semibold leading-none tracking-tight text-zinc-900">
            Reciptizer
          </span>
        </button>

        {/* Навігація: на мобільному переходить у другий рядок */}
        <nav
          className="order-last -mx-1 flex w-full items-center gap-1 overflow-x-auto px-1 pb-0.5 md:order-none md:mx-0 md:w-auto md:overflow-visible md:rounded-full md:border md:border-zinc-200 md:bg-paper/70 md:p-0.5 md:pb-0.5"
          aria-label="Основна навігація"
        >
          {items.map((item) => {
            const active = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() =>
                  item.needsAuth && !user ? onOpenAuth() : onNavigate(item.view)
                }
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                  active ? 'text-white' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-emerald-700 shadow-sm"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                {item.heart && (
                  <Heart
                    className={`relative h-3.5 w-3.5 ${active ? 'fill-white' : ''}`}
                    aria-hidden="true"
                  />
                )}
                <span className="relative">{item.label}</span>
                {user && item.count ? (
                  <span
                    className={`relative min-w-5 rounded-full px-1.5 py-0.5 text-center font-mono text-[11px] leading-none tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Головна дія */}
        <div className="flex shrink-0 items-center">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className={`btn btn-sm ${activeView === 'profile' ? 'btn-primary' : 'btn-secondary'}`}
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              <span>Кабінет</span>
            </button>
          ) : (
            <button type="button" onClick={onOpenAuth} className="btn btn-primary btn-sm">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Увійти</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
