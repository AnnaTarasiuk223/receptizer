import { useEffect, useState, type FormEvent } from 'react';
import { ChefHat, KeyRound, LogOut, Plus, ShieldCheck, X } from 'lucide-react';
import { authApi } from '../../services/api';
import { isPasswordStrong } from '../../utils/password';
import { PasswordChecklist } from '../auth/PasswordChecklist';
import { PasswordInput } from '../auth/PasswordInput';
import type {
  ActivityLevel,
  DietType,
  EatingStyle,
  Gender,
  NutritionGoal,
  User,
  UserProfile,
} from '../../types';
import {
  ACTIVITY_LABELS,
  COMMON_ALLERGIES,
  DIET_LABELS,
  EATING_STYLE_LABELS,
  GENDER_LABELS,
  GOAL_LABELS,
} from '../../utils/nutrition';
import { NutritionPlanCard } from './NutritionPlanCard';

interface ProfilePageProps {
  user: User;
  profile: UserProfile;
  myRecipesCount: number;
  onSaveProfile: (
    patch: Partial<Omit<UserProfile, 'userId' | 'plan' | 'updatedAt'>>
  ) => Promise<void>;
  onOpenCreateRecipe: () => void;
  onOpenMyRecipes: () => void;
  onLogout: () => void;
  onLogoutAll: () => Promise<void>;
}

export function ProfilePage({
  user,
  profile,
  myRecipesCount,
  onSaveProfile,
  onOpenCreateRecipe,
  onOpenMyRecipes,
  onLogout,
  onLogoutAll,
}: ProfilePageProps) {
  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [nutritionGoal, setNutritionGoal] = useState<NutritionGoal>(profile.nutritionGoal);
  const [eatingStyle, setEatingStyle] = useState<EatingStyle>(profile.eatingStyle);
  const [diet, setDiet] = useState<DietType>(profile.diet);
  const [allergies, setAllergies] = useState<string[]>(profile.allergies);
  const [customAllergy, setCustomAllergy] = useState('');
  const [foodPreferences, setFoodPreferences] = useState<string[]>(profile.foodPreferences);
  const [customPreference, setCustomPreference] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setGender(profile.gender);
    setAge(profile.age);
    setHeightCm(profile.heightCm);
    setWeightKg(profile.weightKg);
    setActivityLevel(profile.activityLevel);
    setNutritionGoal(profile.nutritionGoal);
    setEatingStyle(profile.eatingStyle);
    setDiet(profile.diet);
    setAllergies(profile.allergies);
    setFoodPreferences(profile.foodPreferences);
  }, [profile]);

  function toggleAllergy(item: string) {
    const clean = item.trim().toLowerCase();
    setAllergies((prev) =>
      prev.includes(clean) ? prev.filter((a) => a !== clean) : [...prev, clean]
    );
  }

  function addCustomAllergy() {
    const clean = customAllergy.trim().toLowerCase();
    if (!clean) return;
    if (!allergies.includes(clean)) {
      setAllergies((prev) => [...prev, clean]);
    }
    setCustomAllergy('');
  }

  function addPreference() {
    const clean = customPreference.trim().toLowerCase();
    if (!clean) return;
    if (!foodPreferences.includes(clean)) {
      setFoodPreferences((prev) => [...prev, clean]);
    }
    setCustomPreference('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      await onSaveProfile({
        name,
        gender,
        age,
        heightCm,
        weightKg,
        activityLevel,
        nutritionGoal,
        eatingStyle,
        diet,
        allergies,
        foodPreferences,
      });
      setSavedMsg('Параметри збережено, а план харчування перераховано.');
    } catch (err: any) {
      setError(err.message || 'Не вдалося зберегти профіль.');
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwMsg(null);
    if (!isPasswordStrong(newPassword, user.email)) {
      setPwError('Новий пароль недостатньо складний — виконайте всі умови нижче.');
      return;
    }
    if (newPassword !== repeatPassword) {
      setPwError('Паролі не збігаються.');
      return;
    }
    setPwSaving(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setRepeatPassword('');
      setPwMsg('Пароль змінено. Інші активні сесії на інших пристроях завершено.');
    } catch (err: any) {
      setPwError(err.message || 'Не вдалося змінити пароль.');
    } finally {
      setPwSaving(false);
    }
  }

  async function handleLogoutAllDevices() {
    setLoggingOutAll(true);
    try {
      await onLogoutAll();
    } finally {
      setLoggingOutAll(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-zinc-900">
            Особистий кабінет
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {user.email}
            <span className="mx-2 text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span>{user.role === 'superadmin' ? 'Головний адміністратор' : user.role === 'admin' ? 'Адміністратор' : 'Користувач'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 self-start whitespace-nowrap btn btn-secondary"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Вийти з акаунта</span>
        </button>
      </div>

      {/* Create Own Recipe Block */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-paper p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-zinc-900">
            Власні рецепти
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Створіть власний рецепт з фото, інгредієнтами та кроками. Після збереження він з’явиться
            лише у вас у вкладці «Збережені → Мої рецепти» з можливістю опублікувати для всіх.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {myRecipesCount > 0 && (
            <button
              type="button"
              onClick={onOpenMyRecipes}
              className="whitespace-nowrap btn btn-secondary"
            >
              Мої рецепти ({myRecipesCount})
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCreateRecipe}
            className="inline-flex items-center gap-2 whitespace-nowrap btn btn-primary"
          >
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            <span>Створити власний рецепт</span>
          </button>
        </div>
      </section>

      {/* Live calculated nutrition plan */}
      <NutritionPlanCard plan={profile.plan} />

      {/* Personal Parameters Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-zinc-200 bg-paper p-6"
      >
        <div className="border-b border-zinc-200 pb-4">
          <h2 className="font-editorial text-xl font-semibold text-zinc-900">
            Персональні параметри та харчовий профіль
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            На основі цих даних система розраховує рекомендовану дієту, добову калорійність та
            кількість прийомів їжі.
          </p>
        </div>

        {/* Row 1: Body & Identity */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <label htmlFor="prof-name" className="block text-sm font-medium text-zinc-800">
              Ім’я
            </label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3.5 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-gender" className="block text-sm font-medium text-zinc-800">
              Стать
            </label>
            <select
              id="prof-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {Object.entries(GENDER_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-age" className="block text-sm font-medium text-zinc-800">
              Вік (років)
            </label>
            <input
              id="prof-age"
              type="number"
              min={12}
              max={110}
              required
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="prof-height" className="block text-sm font-medium text-zinc-800">
                Зріст (см)
              </label>
              <input
                id="prof-height"
                type="number"
                min={100}
                max={240}
                required
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 px-2.5 py-2 font-mono text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-weight" className="block text-sm font-medium text-zinc-800">
                Вага (кг)
              </label>
              <input
                id="prof-weight"
                type="number"
                min={30}
                max={300}
                step="0.5"
                required
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-zinc-300 px-2.5 py-2 font-mono text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Activity, Goal, Style, Diet */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-activity" className="block text-sm font-medium text-zinc-800">
              Рівень активності
            </label>
            <select
              id="prof-activity"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {Object.entries(ACTIVITY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-goal" className="block text-sm font-medium text-zinc-800">
              Ціль харчування
            </label>
            <select
              id="prof-goal"
              value={nutritionGoal}
              onChange={(e) => setNutritionGoal(e.target.value as NutritionGoal)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {Object.entries(GOAL_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-style" className="block text-sm font-medium text-zinc-800">
              Тип харчування
            </label>
            <select
              id="prof-style"
              value={eatingStyle}
              onChange={(e) => setEatingStyle(e.target.value as EatingStyle)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {Object.entries(EATING_STYLE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-diet" className="block text-sm font-medium text-zinc-800">
              Дієта
            </label>
            <select
              id="prof-diet"
              value={diet}
              onChange={(e) => setDiet(e.target.value as DietType)}
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-paper px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {Object.entries(DIET_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Allergies & Intolerances */}
        <div className="border-t border-zinc-100 pt-5">
          <label className="block text-sm font-medium text-zinc-800">
            Алергії та харчові непереносимості
          </label>
          <p className="mt-0.5 text-xs text-zinc-500">
            Страви з цими компонентами будуть автоматично виключені з ваших рекомендацій.
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {COMMON_ALLERGIES.map((item) => {
              const active = allergies.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAllergy(item)}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {item}
                </button>
              );
            })}
            {allergies
              .filter((a) => !COMMON_ALLERGIES.includes(a))
              .map((custom) => (
                <button
                  key={custom}
                  type="button"
                  onClick={() => toggleAllergy(custom)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-700 bg-amber-700 px-2.5 py-1 text-xs text-white"
                >
                  <span>{custom}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
          </div>

          <div className="mt-3 flex gap-2 max-w-md">
            <input
              type="text"
              value={customAllergy}
              onChange={(e) => setCustomAllergy(e.target.value)}
              placeholder="Додати іншу алергію (напр. цитрусові)..."
              className="flex-1 rounded-xl border border-zinc-300 px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
            />
            <button
              type="button"
              onClick={addCustomAllergy}
              className="inline-flex items-center gap-1 btn btn-secondary btn-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Додати</span>
            </button>
          </div>
        </div>

        {/* Food Preferences */}
        <div className="border-t border-zinc-100 pt-5">
          <label className="block text-sm font-medium text-zinc-800">Харчові вподобання</label>
          <p className="mt-0.5 text-xs text-zinc-500">
            Улюблені інгредієнти або смаки, яким варто надавати перевагу (напр. лосось, авокадо,
            ягоди, гречка).
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {foodPreferences.map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() =>
                  setFoodPreferences((prev) => prev.filter((item) => item !== pref))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
              >
                <span>{pref}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>

          <div className="mt-3 flex gap-2 max-w-md">
            <input
              type="text"
              value={customPreference}
              onChange={(e) => setCustomPreference(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addPreference();
                }
              }}
              placeholder="Додати вподобання (напр. лосось, кіноа)..."
              className="flex-1 rounded-xl border border-zinc-300 px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
            />
            <button
              type="button"
              onClick={addPreference}
              className="inline-flex items-center gap-1 btn btn-secondary btn-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Додати</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
            {savedMsg}
          </div>
        )}

        <div className="flex justify-end border-t border-zinc-200 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary"
          >
            {saving ? 'Збереження...' : 'Зберегти параметри і оновити раціон'}
          </button>
        </div>
      </form>

      {/* Account Security */}
      <section className="space-y-5 rounded-2xl border border-zinc-200 bg-paper p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-editorial text-xl font-semibold text-zinc-900">
              <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              Безпека акаунта
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Зміна пароля або примусовий вихід на всіх пристроях.
            </p>
          </div>
          <button
            type="button"
            disabled={loggingOutAll}
            onClick={handleLogoutAllDevices}
            className="btn btn-secondary self-start"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{loggingOutAll ? 'Завершення...' : 'Вийти з усіх пристроїв'}</span>
          </button>
        </div>

        {user.role === 'superadmin' ? (
          <p className="text-sm text-zinc-600">
            Пароль головного адміністратора керується лише через змінні середовища (<code>.env</code>).
          </p>
        ) : (
          <form onSubmit={handleChangePassword} className="max-w-lg space-y-4">
            <div>
              <label htmlFor="prof-cur-pw" className="block text-sm font-medium text-zinc-800">
                Поточний пароль
              </label>
              <PasswordInput
                id="prof-cur-pw"
                required
                maxLength={72}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Введіть поточний пароль"
                inputClassName="h-10 w-full rounded-xl border border-zinc-300 bg-paper px-3.5 text-sm text-zinc-900"
                wrapperClassName="mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="prof-new-pw" className="block text-sm font-medium text-zinc-800">
                Новий пароль
              </label>
              <PasswordInput
                id="prof-new-pw"
                required
                maxLength={72}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Придумайте складний пароль"
                inputClassName="h-10 w-full rounded-xl border border-zinc-300 bg-paper px-3.5 text-sm text-zinc-900"
                wrapperClassName="mt-1.5"
              />
              <PasswordChecklist password={newPassword} email={user.email} />
            </div>

            <div>
              <label htmlFor="prof-rep-pw" className="block text-sm font-medium text-zinc-800">
                Повторіть новий пароль
              </label>
              <PasswordInput
                id="prof-rep-pw"
                required
                maxLength={72}
                autoComplete="new-password"
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                placeholder="Ще раз новий пароль"
                inputClassName="h-10 w-full rounded-xl border border-zinc-300 bg-paper px-3.5 text-sm text-zinc-900"
                wrapperClassName="mt-1.5"
              />
            </div>

            {pwError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
                {pwError}
              </div>
            )}
            {pwMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
                {pwMsg}
              </div>
            )}

            <button type="submit" disabled={pwSaving} className="btn btn-primary">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>{pwSaving ? 'Збереження...' : 'Оновити пароль'}</span>
            </button>
          </form>
        )}
      </section>

    </div>
  );
}
