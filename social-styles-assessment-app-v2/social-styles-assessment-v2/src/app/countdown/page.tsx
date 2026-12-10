import { redirect } from 'next/navigation';
import { getState } from '@/lib/state';
import Countdown from '@/components/Countdown';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getState();
  if (s.attempt?.status === 'completed') redirect('/completed');
  if (s.attempt) redirect('/assessment');
  if (!s.has_profile) redirect('/details');
  return <Countdown />;
}
