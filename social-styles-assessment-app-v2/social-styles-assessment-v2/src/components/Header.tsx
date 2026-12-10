'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { signOut } from '@/app/actions';

export default function Header({ signedIn }: { signedIn: boolean }) {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
      <Link href="/" className="text-[15px] font-bold tracking-tight">
        <span className="me-2 inline-block h-2.5 w-2.5 rounded-sm bg-accent align-middle" />
        {t('brand')}
      </Link>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost !px-3 !py-2 text-sm"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          aria-label="Switch language / تغيير اللغة"
        >
          {t('language')}
        </button>
        {signedIn && (
          <form action={signOut}>
            <button className="btn btn-ghost !px-3 !py-2 text-sm">{t('signOut')}</button>
          </form>
        )}
      </div>
    </header>
  );
}
