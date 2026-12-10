import { createClient } from '@/lib/supabase/server';
import type { Scores } from '@/lib/scoring';

export type AppState = {
  server_now: string;
  has_profile: boolean;
  attempt: null | {
    id: string;
    status: 'in_progress' | 'completed';
    started_at: string;
    deadline_at: string;
    extensions_count: number;
  };
  answers: Record<string, number>;
  result: null | Scores;
};

export async function getState(): Promise<AppState> {
  const { data, error } = await createClient().rpc('get_my_state');
  if (error) throw new Error(error.message);
  return data as AppState;
}

/** Where a signed-in user belongs right now. */
export function resumeRoute(s: AppState): string {
  if (s.attempt?.status === 'completed') return '/completed';
  if (s.attempt) return '/assessment';
  return '/instructions';
}
