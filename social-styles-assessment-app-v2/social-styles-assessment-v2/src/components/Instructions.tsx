'use client';

import { useI18n, type Key } from '@/lib/i18n';
import { acceptInstructions } from '@/app/actions';

const ITEMS: Key[] = ['instr1', 'instr2', 'instr3', 'instr4', 'instr5'];

export default function Instructions() {
  const { t } = useI18n();
  return (
    <div className="mx-auto mt-4 max-w-2xl sm:mt-10">
      <h1 className="text-3xl font-extrabold tracking-tight">{t('instrTitle')}</h1>
      <ol className="mt-8 space-y-3">
        {ITEMS.map((k, i) => (
          <li key={k} className="flex gap-4 rounded-xl border border-line bg-surface p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
              {i + 1}
            </span>
            <p className="leading-relaxed">{t(k)}</p>
          </li>
        ))}
      </ol>
      <form action={acceptInstructions} className="mt-8">
        <button className="btn btn-primary w-full sm:w-auto">{t('proceed')}</button>
      </form>
    </div>
  );
}
