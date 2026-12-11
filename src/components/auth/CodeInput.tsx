import { useState } from 'react';

interface CodeInputProps {
  id: string;
  value: string;
  length: number;
  onChange: (next: string) => void;
  autoFocus?: boolean;
}

/**
 * Поле одноразового коду у вигляді окремих клітинок.
 * Під клітинками — один справжній input, тож вставлення з буфера та автозаповнення
 * коду (autocomplete="one-time-code") працюють як у звичайному полі.
 */
export function CodeInput({ id, value, length, onChange, autoFocus }: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <div className="relative mt-1.5">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        required
        maxLength={length}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none grid gap-2"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
      >
        {Array.from({ length }, (_, i) => {
          const digit = value[i];
          const active = focused && i === activeIndex && value.length < length + 1;
          return (
            <div
              key={i}
              className={`flex h-14 items-center justify-center rounded-xl border bg-paper font-mono text-2xl font-medium text-zinc-900 tabular-nums transition-colors duration-150 ${
                active
                  ? 'border-emerald-700 ring-4 ring-emerald-700/15'
                  : digit
                    ? 'border-zinc-400'
                    : 'border-zinc-300'
              }`}
            >
              {digit ? (
                digit
              ) : active ? (
                <span className="code-caret h-6 w-0.5 rounded-full bg-emerald-700" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
