import type {
  ActivityLevel,
  DayOfWeek,
  DietType,
  EatingStyle,
  Gender,
  MealType,
  NutritionGoal,
} from '../types';

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Сніданок',
  lunch: 'Обід',
  dinner: 'Вечеря',
  snack: 'Перекус',
  dessert: 'Десерт',
};

export const DIET_LABELS: Record<DietType, string> = {
  standard: 'Стандартна збалансована',
  vegetarian: 'Вегетаріанська',
  vegan: 'Веганська',
  keto: 'Кето-дієта',
  gluten_free: 'Безглютенова',
  lactose_free: 'Безлактозна',
  mediterranean: 'Середземноморська',
};

export const GENDER_LABELS: Record<Gender, string> = {
  female: 'Жіноча',
  male: 'Чоловіча',
  other: 'Інше',
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Мінімальна (сидяча робота)',
  light: 'Легка (1–2 тренування/тиждень)',
  moderate: 'Помірна (3–4 тренування/тиждень)',
  active: 'Висока (5–6 тренувань/тиждень)',
  very_active: 'Дуже висока (щоденний спорт)',
};

export const GOAL_LABELS: Record<NutritionGoal, string> = {
  weight_loss: 'Зниження ваги',
  maintenance: 'Підтримка поточної ваги',
  muscle_gain: 'Набір м’язової маси',
  healthy_eating: 'Здорове збалансоване харчування',
};

export const EATING_STYLE_LABELS: Record<EatingStyle, string> = {
  balanced: 'Збалансоване харчування',
  high_protein: 'Високобілкове',
  low_carb: 'Низьковуглеводне',
  mediterranean: 'Середземноморський стиль',
  intuitive: 'Інтуїтивне харчування',
};

export const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: 'Понеділок',
  tuesday: 'Вівторок',
  wednesday: 'Середа',
  thursday: 'Четвер',
  friday: 'П’ятниця',
  saturday: 'Субота',
  sunday: 'Неділя',
};

export const COMMON_ALLERGIES = [
  'глютен',
  'лактоза',
  'горіхи',
  'яйця',
  'риба',
  'морепродукти',
  'соя',
  'кунжут',
  'мед',
];

export const COMMON_PANTRY_ITEMS = [
  'яйце',
  'гречка',
  'вівсянка',
  'куряче філе',
  'лосось',
  'філе індички',
  'авокадо',
  'огірок',
  'томати',
  'шпинат',
  'броколі',
  'сир фета',
  'грецький йогурт',
  'кіноа',
  'червона сочевиця',
  'рис басматі',
  'оливкова олія',
  'лимон',
  'лохина',
  'банан',
];

export function formatCurrencyUah(amount: number): string {
  return `${Math.round(amount)} ₴`;
}

export function formatDateTimeUk(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('uk-UA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function isStaff(role: string | undefined | null): boolean {
  return role === 'admin' || role === 'superadmin';
}
