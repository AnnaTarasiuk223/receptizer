import { Check, Circle } from 'lucide-react';
import { checkPassword } from '../../utils/password';

export function PasswordChecklist({ password, email }: { password: string; email?: string }) {
  const checks = checkPassword(password, email);
  return (
    <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2" aria-live="polite">
      {checks.map((c) => (
        <li
          key={c.id}
          className={`flex items-center gap-1.5 text-xs transition-colors ${
            c.ok ? 'text-emerald-800' : 'text-zinc-500'
          }`}
        >
          {c.ok ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
          )}
          {c.label}
        </li>
      ))}
    </ul>
  );
}
