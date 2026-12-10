'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useI18n } from '@/lib/i18n';

export default function AuthForm({ mode, linkError = false }: { mode: 'login' | 'register'; linkError?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkError ? t('linkProblem') : null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email')).trim();
    const password = String(fd.get('password'));
    setBusy(true); setError(null); setNotice(null);
    const supabase = createClient();

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setError(t('authFailed')); setBusy(false); return; }
      router.push('/start'); router.refresh();
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: `${location.origin}/auth/callback` },
      });
      if (error) { setError(t('authFailed')); setBusy(false); return; }
      if (data.session) { router.push('/start'); router.refresh(); return; }
      setNotice(t('checkEmail')); setBusy(false);
    }
  }

  const isLogin = mode === 'login';
  return (
    <div className="mx-auto mt-6 w-full max-w-md rounded-2xl border border-line bg-surface p-7 sm:mt-14">
      <h1 className="text-2xl font-bold">{t(isLogin ? 'loginTitle' : 'registerTitle')}</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">{t('email')}</span>
          <input className="field" name="email" type="email" required autoComplete="email" dir="ltr" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">{t('password')}</span>
          <input className="field" name="password" type="password" required minLength={8}
                 autoComplete={isLogin ? 'current-password' : 'new-password'} dir="ltr" />
          {!isLogin && <span className="mt-1.5 block text-xs text-muted">{t('passwordHint')}</span>}
        </label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {notice && <p role="status" className="text-sm text-accent">{notice}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? t('working') : t(isLogin ? 'signIn' : 'signUp')}
        </button>
      </form>
      <p className="mt-5 text-sm text-muted">
        {t(isLogin ? 'noAccount' : 'haveAccount')}{' '}
        <Link className="font-semibold text-accent" href={isLogin ? '/register' : '/login'}>
          {t(isLogin ? 'signUp' : 'signIn')}
        </Link>
      </p>
    </div>
  );
}
