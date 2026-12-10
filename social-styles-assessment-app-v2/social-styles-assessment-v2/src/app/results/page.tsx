import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getState } from '@/lib/state';
import ResultReport from '@/components/ResultReport';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getState();
  if (!s.result) redirect(s.attempt ? '/assessment' : '/start'); // results exist only after submission

  const supabase = createClient();
  const { data: p } = await supabase.from('profiles').select('full_name').maybeSingle();
  const { data: a } = await supabase.from('attempts').select('submitted_at').maybeSingle();
  return <ResultReport scores={s.result} name={p?.full_name} submittedAt={a?.submitted_at ?? undefined} />;
}
