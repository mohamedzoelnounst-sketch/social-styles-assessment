import { redirect } from 'next/navigation';
import { getState, resumeRoute } from '@/lib/state';
import Completed from '@/components/Completed';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getState();
  if (s.attempt?.status !== 'completed') redirect(resumeRoute(s));
  return <Completed />;
}
