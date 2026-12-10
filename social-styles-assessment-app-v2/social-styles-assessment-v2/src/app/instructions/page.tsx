import { redirect } from 'next/navigation';
import { getState } from '@/lib/state';
import Instructions from '@/components/Instructions';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getState();
  if (s.attempt?.status === 'completed') redirect('/completed');
  if (s.attempt) redirect('/assessment');
  return <Instructions />;
}
