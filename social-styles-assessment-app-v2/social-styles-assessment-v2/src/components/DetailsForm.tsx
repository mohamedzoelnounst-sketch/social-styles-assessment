'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { useI18n, type Key } from '@/lib/i18n';
import { saveProfile, type DetailsState } from '@/app/actions';

function Submit() {
  const { pending } = useFormStatus();
  const { t } = useI18n();
  return <button className="btn btn-primary w-full" disabled={pending}>{pending ? t('working') : t('saveContinue')}</button>;
}

export default function DetailsForm(props: { email: string; fullName?: string; age?: number; phone?: string }) {
  const { t } = useI18n();
  const [state, action] = useFormState<DetailsState, FormData>(saveProfile, {});
  const err = (k: 'fullName' | 'age' | 'phone' | 'form') =>
    state.errors?.[k] ? <p role="alert" className="mt-1.5 text-sm text-danger">{t(state.errors[k] as Key)}</p> : null;

  return (
    <div className="mx-auto mt-4 max-w-lg rounded-2xl border border-line bg-surface p-7 sm:mt-10">
      <h1 className="text-2xl font-bold">{t('detailsTitle')}</h1>
      <p className="mt-1 text-sm text-muted">{t('detailsSub')}</p>
      <form action={action} className="mt-6 space-y-5" noValidate>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">{t('fullName')}</span>
          <input className="field" name="fullName" required defaultValue={props.fullName} autoComplete="name" />
          <span className="mt-1.5 block text-xs text-muted">{t('fullNameHint')}</span>
          {err('fullName')}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">{t('age')}</span>
          <input className="field" name="age" type="number" inputMode="numeric" min={10} max={100} required defaultValue={props.age} />
          {err('age')}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">{t('email')}</span>
          <input className="field opacity-70" value={props.email} readOnly dir="ltr" aria-readonly="true" />
          <span className="mt-1.5 block text-xs text-muted">{t('emailLocked')}</span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">{t('phone')}</span>
          <input className="field" name="phone" type="tel" inputMode="tel" required defaultValue={props.phone} dir="ltr" autoComplete="tel" />
          <span className="mt-1.5 block text-xs text-muted">{t('phoneHint')}</span>
          {err('phone')}
        </label>
        {err('form')}
        <Submit />
      </form>
    </div>
  );
}
