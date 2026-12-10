'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { beginAttempt } from '@/app/actions';

export default function Countdown() {
  const { t } = useI18n();
  const [n, setN] = useState(5);
  const started = useRef(false);

  useEffect(() => {
    if (n > 0) {
      const id = setTimeout(() => setN((x) => x - 1), 1000);
      return () => clearTimeout(id);
    }
    // n === 0: show "Start" briefly, then open the assessment. The ref guards React Strict Mode double effects.
    const id = setTimeout(() => {
      if (started.current) return;
      started.current = true;
      void beginAttempt();
    }, 800);
    return () => clearTimeout(id);
  }, [n]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black" role="status" aria-live="polite">
      <p className="mb-6 text-lg text-muted">{t('getReady')}</p>
      <div key={n} className="animate-pop text-center font-extrabold leading-none text-accent"
           style={{ fontSize: n === 0 ? 'clamp(64px, 14vw, 140px)' : 'clamp(120px, 28vw, 280px)' }} dir="ltr">
        {n === 0 ? t('go') : n}
      </div>
    </div>
  );
}
