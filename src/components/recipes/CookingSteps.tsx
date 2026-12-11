interface CookingStepsProps {
  steps: string[];
}

export function CookingSteps({ steps }: CookingStepsProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-paper p-6">
      <h2 className="font-editorial text-xl font-semibold text-zinc-900">
        Покроковий спосіб приготування
      </h2>

      <ol className="mt-5 space-y-4">
        {steps.map((step, index) => (
          <li key={index} className="flex gap-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-zinc-100 font-mono text-xs font-semibold text-zinc-800 tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <p className="pt-0.5 text-sm leading-relaxed text-zinc-700">{step}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
