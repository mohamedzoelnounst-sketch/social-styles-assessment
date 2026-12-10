'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

export default function Completed() {
  const { t } = useI18n();
  return (
    <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-line bg-surface p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-2xl text-accent" aria-hidden>✓</div>
      <h1 className="mt-5 text-2xl font-bold">{t('completedTitle')}</h1>
      <p className="mt-3 leading-relaxed text-muted">{t('completedBody')}</p>
      <Link href="/results" className="btn btn-primary mt-7">{t('viewResults')}</Link>
    </div>
  );
}
