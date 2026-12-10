import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getState } from '@/lib/state';
import DetailsForm from '@/components/DetailsForm';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getState();
  if (s.attempt?.status === 'completed') redirect('/completed');
  if (s.attempt) redirect('/assessment');
  if (!cookies().get('ss_ack')) redirect('/instructions'); // instructions must be read first

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: p } = await supabase.from('profiles').select('full_name, age, phone').maybeSingle();
  return <DetailsForm email={user?.email ?? ''} fullName={p?.full_name} age={p?.age} phone={p?.phone} />;
}
