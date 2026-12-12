import { supabase } from '../lib/supabase';
import { mapServiceError } from './serviceError';

export async function listTeamOverview() {
  try {
    const { data, error } = await supabase
      .from('team_overview')
      .select('id, full_name, role, open_issue_count, update_count, last_update_at')
      .order('full_name', { ascending: true });

    if (error) {
      throw error;
    }

    return data || [];
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load team overview.'));
  }
}
