'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import Crosshair from './Crosshair';

export default function Landing({ signedIn }: { signedIn: boolean }) {
  const { t } = useI18n();
  return (
    <section className="grid items-center gap-12 pt-6 md:grid-cols-[1.1fr_.9fr] md:pt-14">
      <div>
        <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl" dir="ltr">
          Social Styles at Work Place
        </h1>
        <p className="mt-4 text-xl font-semibold leading-relaxed text-accent" dir="rtl" lang="ar">
          الانماط الاجتماعيه وربطها بالمجالات المهنيه الحاليه والمستقبليه
        </p>
        <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">{t('heroSub')}</p>
        <p className="mt-3 text-sm text-muted">{t('heroFacts')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {signedIn ? (
            <Link href="/start" className="btn btn-primary">{t('ctaContinue')}</Link>
          ) : (
            <>
              <Link href="/register" className="btn btn-primary">{t('ctaStart')}</Link>
              <Link href="/login" className="btn btn-ghost">{t('signIn')}</Link>
            </>
          )}
        </div>
        <p className="mt-12 text-sm text-muted">
          {t('providedBy')} <span className="font-semibold text-paper" dir="ltr">Mr. Mohamed Ahmed Zoelnoun</span>
        </p>
        <p className="mt-2 text-xs text-muted/60" dir="ltr">build: assessment-supabase-v2</p>
      </div>
      <Crosshair />
    </section>
  );
}
