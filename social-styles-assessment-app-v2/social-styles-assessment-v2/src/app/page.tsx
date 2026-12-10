import { createClient } from '@/lib/supabase/server';
import Landing from '@/components/Landing';

export default async function Home() {
  const { data: { user } } = await createClient().auth.getUser();
  return <Landing signedIn={!!user} />;
}
