'use client';

import { useI18n } from '@/lib/i18n';

/** The model from the source worksheet: Ask↔Tell (horizontal) and Control↔Emote (vertical). */
export default function Crosshair({ highlight }: { highlight?: 'analytical' | 'driving' | 'amiable' | 'expressive' }) {
  const { t } = useI18n();
  const tiles = [
    { k: 'analytical', c: 'text-q-analytical', border: 'border-q-analytical' },
    { k: 'driving', c: 'text-q-driving', border: 'border-q-driving' },
    { k: 'amiable', c: 'text-q-amiable', border: 'border-q-amiable' },
    { k: 'expressive', c: 'text-q-expressive', border: 'border-q-expressive' },
  ] as const;

  return (
    <div dir="ltr" className="relative mx-auto aspect-square w-full max-w-[380px] select-none" aria-hidden="true">
      <div className="absolute inset-[34px] grid grid-cols-2 grid-rows-2 gap-2">
        {tiles.map((x) => (
          <div key={x.k}
               className={`flex items-center justify-center rounded-xl border bg-surface text-center text-sm font-semibold
                           ${highlight === x.k ? x.border : 'border-line'} ${x.c}`}>
            {t(x.k)}
          </div>
        ))}
      </div>
      <span className="absolute left-1/2 top-0 -translate-x-1/2 text-sm font-bold text-accent">C</span>
      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-sm font-bold text-accent">E</span>
      <span className="absolute left-1 top-1/2 -translate-y-1/2 text-sm font-bold text-accent">A</span>
      <span className="absolute right-1 top-1/2 -translate-y-1/2 text-sm font-bold text-accent">T</span>
    </div>
  );
}
