import { redirect } from 'next/navigation';
import { getState, resumeRoute } from '@/lib/state';

export const dynamic = 'force-dynamic';

export default async function Start() {
  redirect(resumeRoute(await getState()));
}
