import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getState } from '@/lib/state';
import Assessment, { type Question } from '@/components/Assessment';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getState();
  if (s.attempt?.status === 'completed') redirect('/completed');
  if (!s.attempt) redirect(s.has_profile ? '/details' : '/instructions'); // cannot open the exam by URL

  const { data, error } = await createClient().from('questions').select('*').order('id');
  if (error || data?.length !== 30) throw new Error('Questions unavailable');

  return (
    <Assessment
      questions={data as Question[]}
      initial={{ server_now: s.server_now, deadline_at: s.attempt.deadline_at, answers: s.answers }}
    />
  );
}
