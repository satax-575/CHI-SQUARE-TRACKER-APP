import { supabase } from '../lib/supabase';

export async function getCurrentUserId() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data?.session?.user?.id) {
    throw new Error('Your session expired. Please sign in again.');
  }
  return data.session.user.id;
}

export async function getProfileById(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, role, is_active, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
