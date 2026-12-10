'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function signOut() {
  await createClient().auth.signOut();
  cookies().delete('ss_ack');
  redirect('/');
}

export async function acceptInstructions() {
  cookies().set('ss_ack', '1', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 6 });
  redirect('/details');
}

export type DetailsState = {
  errors?: Partial<Record<'fullName' | 'age' | 'phone' | 'form', string>>;
};

export async function saveProfile(_prev: DetailsState, fd: FormData): Promise<DetailsState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const fullName = String(fd.get('fullName') ?? '').trim().replace(/\s+/g, ' ');
  const age = Number(fd.get('age'));
  const phone = String(fd.get('phone') ?? '').replace(/[\s\-()]/g, '');

  const errors: NonNullable<DetailsState['errors']> = {};
  if (fullName.split(' ').filter(Boolean).length < 4 || fullName.length > 150) errors.fullName = 'errName';
  if (!Number.isInteger(age) || age < 10 || age > 100) errors.age = 'errAge';
  if (!/^\+?[0-9]{7,15}$/.test(phone)) errors.phone = 'errPhone';
  if (Object.keys(errors).length) return { errors };

  // Email is taken from the verified session inside the database function, never from the form.
  const { error } = await supabase.rpc('upsert_profile', { p_full_name: fullName, p_age: age, p_phone: phone });
  if (error) return { errors: { form: error.message.includes('profile_locked') ? 'errLocked' : 'errGeneric' } };

  redirect('/countdown');
}

export async function beginAttempt() {
  // Idempotent on the server: an existing attempt (and its deadline) is never reset.
  const { error } = await createClient().rpc('start_attempt');
  redirect(error?.message.includes('profile_required') ? '/details' : '/assessment');
}
