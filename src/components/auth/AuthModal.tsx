import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { authApi } from '../../services/api';
import { useModalTransition } from '../../hooks/useModalTransition';
import type { User, UserProfile } from '../../types';
import { isPasswordStrong } from '../../utils/password';
import { CodeInput } from './CodeInput';
import { PasswordChecklist } from './PasswordChecklist';
import { PasswordInput } from './PasswordInput';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User, profile: UserProfile) => void;
}

type Mode = 'login' | 'register' | 'forgot-email' | 'forgot-code' | 'forgot-new';

const INPUT_CLASS =
  'mt-1.5 h-10 w-full rounded-xl border border-zinc-300 bg-paper px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400';
// Поле пароля: відступ зверху задається обгортці, щоб кнопка-око стояла рівно по центру поля.
const PASSWORD_INPUT_CLASS = INPUT_CLASS.replace('mt-1.5 ', '');
const RESEND_SECONDS = 60;
const CODE_LENGTH = 6;

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [delivery, setDelivery] = useState<'email' | 'console' | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const submittingRef = useRef(submitting);
  submittingRef.current = submitting;

  // Щоразу, коли вікно відкривається, форма починається з чистого аркуша
  // (раніше лишалась пошта та пароль від попереднього входу).
  useEffect(() => {
    if (!isOpen) return;
    setMode('login');
    setName('');
    setEmail('');
    setPassword('');
    setCode('');
    setNewPassword('');
    setRepeatPassword('');
    setResetToken(null);
    setResendIn(0);
    setError(null);
    setInfo(null);
    setDelivery(null);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submittingRef.current) onCloseRef.current();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  const { mounted, closing } = useModalTransition(isOpen);
  if (!mounted) return null;

  const isForgot = mode.startsWith('forgot');

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  function leaveForgotFlow() {
    setCode('');
    setNewPassword('');
    setRepeatPassword('');
    setResetToken(null);
    switchMode('login');
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (mode === 'register' && !isPasswordStrong(password, email)) {
      setError('Пароль недостатньо складний — виконайте всі умови зі списку нижче.');
      return;
    }
    setSubmitting(true);
    try {
      const response =
        mode === 'register'
          ? await authApi.register({ name, email, password })
          : await authApi.login({ email, password });
      onSuccess(response.user, response.profile);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Не вдалося виконати авторизацію.');
    } finally {
      setSubmitting(false);
    }
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email);
      setDelivery(res.delivery);
      setCode('');
      setResendIn(RESEND_SECONDS);
      setInfo(
        res.delivery === 'email'
          ? `Якщо акаунт із поштою ${email.trim()} існує, ми надіслали на неї ${CODE_LENGTH}-значний код.`
          : `Якщо акаунт із поштою ${email.trim()} існує, код згенеровано (див. консоль сервера).`
      );
      setMode('forgot-code');
    } catch (err: any) {
      setError(err.message || 'Не вдалося надіслати код.');
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.verifyResetCode(email, code);
      setResetToken(res.resetToken);
      setInfo(null);
      setMode('forgot-new');
    } catch (err: any) {
      setError(err.message || 'Не вдалося перевірити код.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitNewPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isPasswordStrong(newPassword, email)) {
      setError('Пароль недостатньо складний — виконайте всі умови зі списку нижче.');
      return;
    }
    if (newPassword !== repeatPassword) {
      setError('Паролі не збігаються.');
      return;
    }
    if (!resetToken) {
      setError('Сесія відновлення завершилась. Запросіть новий код.');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resetPassword(resetToken, newPassword);
      setPassword('');
      setCode('');
      setNewPassword('');
      setRepeatPassword('');
      setResetToken(null);
      setMode('login');
      setInfo('Пароль змінено. Увійдіть із новим паролем.');
    } catch (err: any) {
      if (err?.payload?.resetToken) setResetToken(err.payload.resetToken);
      setError(err.message || 'Не вдалося змінити пароль.');
    } finally {
      setSubmitting(false);
    }
  }

  const titles: Record<Mode, [string, string]> = {
    login: ['Вхід до кабінету', 'Увійдіть, щоб бачити персональні рекомендації та зберігати раціон.'],
    register: ['Створення акаунта', 'Зареєструйтесь і налаштуйте власні параметри харчування.'],
    'forgot-email': ['Відновлення пароля', `Вкажіть пошту акаунта — ми надішлемо на неї ${CODE_LENGTH}-значний код.`],
    'forgot-code': ['Введіть код', `Введіть ${CODE_LENGTH} цифр з листа. Код діє 10 хвилин.`],
    'forgot-new': ['Новий пароль', 'Придумайте новий пароль для входу в акаунт.'],
  };

  return (
    <div
      className={`${closing ? 'animate-fade-out pointer-events-none' : 'animate-fade'} fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-xs`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className={`${closing ? 'animate-sink' : 'animate-rise'} w-full max-w-md rounded-2xl border border-zinc-200 bg-paper p-6 shadow-xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <h2 id="auth-modal-title" className="font-editorial text-2xl font-semibold text-zinc-900">
              {titles[mode][0]}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">{titles[mode][1]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно"
            className="rounded-xl p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isForgot && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-zinc-100 p-0.5">
            {(
              [
                ['login', 'Увійти'],
                ['register', 'Реєстрація'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => switchMode(value)}
                className={`rounded-full py-1.5 text-sm font-medium transition-all ${
                  mode === value
                    ? 'bg-paper text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {isForgot && (
          <button
            type="button"
            onClick={leaveForgotFlow}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Назад до входу
          </button>
        )}

        {info && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
            {info}
          </div>
        )}

        {/* Вхід / реєстрація */}
        {(mode === 'login' || mode === 'register') && (
          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-zinc-800">
                  Ваше ім’я
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Наприклад, Олена Коваленко"
                  className={INPUT_CLASS}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-zinc-800">
                Електронна пошта
              </label>
              <input
                id="auth-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-sm font-medium text-zinc-800">
                  Пароль
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot-email')}
                    className="text-xs font-medium text-emerald-700 underline-offset-4 hover:underline"
                  >
                    Забули пароль?
                  </button>
                )}
              </div>
              <PasswordInput
                id="auth-password"
                required
                maxLength={72}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Придумайте складний пароль' : 'Ваш пароль'}
                inputClassName={PASSWORD_INPUT_CLASS}
                wrapperClassName="mt-1.5"
              />
              {mode === 'register' && <PasswordChecklist password={password} email={email} />}
            </div>

            {error && <ErrorBox message={error} />}

            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
              {submitting
                ? 'Зачекайте...'
                : mode === 'login'
                  ? 'Увійти в акаунт'
                  : 'Зареєструватися'}
            </button>
          </form>
        )}

        {/* Крок 1: пошта */}
        {mode === 'forgot-email' && (
          <form onSubmit={sendCode} className="mt-5 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-zinc-800">
                Електронна пошта
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={INPUT_CLASS}
              />
            </div>
            {error && <ErrorBox message={error} />}
            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
              {submitting ? 'Надсилаємо...' : 'Надіслати код'}
            </button>
          </form>
        )}

        {/* Крок 2: код */}
        {mode === 'forgot-code' && (
          <form onSubmit={verifyCode} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-code" className="block text-sm font-medium text-zinc-800">
                {CODE_LENGTH}-значний код
              </label>
              <CodeInput
                id="reset-code"
                autoFocus
                length={CODE_LENGTH}
                value={code}
                onChange={setCode}
              />
            </div>
            {delivery === 'console' && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                Відправку пошти на сервері ще не налаштовано (<code>SMTP_*</code> у <code>.env</code>), тому лист не
                надсилається. Для тестування код друкується в консолі сервера (термінал, де запущено сайт).
              </div>
            )}
            {error && <ErrorBox message={error} />}
            <button
              type="submit"
              disabled={submitting || code.length !== CODE_LENGTH}
              className="btn btn-primary btn-lg w-full"
            >
              {submitting ? 'Перевіряємо...' : 'Підтвердити код'}
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => switchMode('forgot-email')}
                className="font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline"
              >
                Змінити пошту
              </button>
              <button
                type="button"
                disabled={resendIn > 0 || submitting}
                onClick={() => sendCode()}
                className="font-medium text-emerald-700 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400 disabled:no-underline"
              >
                {resendIn > 0 ? `Надіслати ще раз (${resendIn} с)` : 'Надіслати код ще раз'}
              </button>
            </div>
          </form>
        )}

        {/* Крок 3: новий пароль */}
        {mode === 'forgot-new' && (
          <form onSubmit={submitNewPassword} className="mt-5 space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-sm font-medium text-zinc-800">
                Новий пароль
              </label>
              <PasswordInput
                id="new-password"
                required
                maxLength={72}
                autoFocus
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Придумайте складний пароль"
                inputClassName={PASSWORD_INPUT_CLASS}
                wrapperClassName="mt-1.5"
              />
              <PasswordChecklist password={newPassword} email={email} />
            </div>
            <div>
              <label htmlFor="repeat-password" className="block text-sm font-medium text-zinc-800">
                Повторіть пароль
              </label>
              <PasswordInput
                id="repeat-password"
                required
                autoComplete="new-password"
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                placeholder="Ще раз той самий пароль"
                inputClassName={PASSWORD_INPUT_CLASS}
                wrapperClassName="mt-1.5"
              />
            </div>
            {error && <ErrorBox message={error} />}
            <button type="submit" disabled={submitting} className="btn btn-primary btn-lg w-full">
              {submitting ? 'Зберігаємо...' : 'Зберегти новий пароль'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div
      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
      role="alert"
    >
      {message}
    </div>
  );
}
