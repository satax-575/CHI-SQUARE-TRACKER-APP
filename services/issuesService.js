import { supabase } from '../lib/supabase';
import { getCurrentUserId } from './profileService';
import { mapServiceError } from './serviceError';

const ISSUE_SELECT =
  'id, reporter_id, title, description, category, priority, status, created_at, updated_at, resolved_at, reporter:profiles(id, full_name)';

function normalizeIssue(row) {
  return {
    id: row.id,
    reporter_id: row.reporter_id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    resolved_at: row.resolved_at,
    reporter_name: row.reporter?.full_name || 'Former member',
  };
}

export async function listIssues({ page = 0, pageSize = 20 } = {}) {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('issues')
      .select(ISSUE_SELECT)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw error;
    }

    const items = (data || []).map(normalizeIssue);
    return { items, hasMore: items.length === pageSize };
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load issues.'));
  }
}

export async function listMyIssues({ page = 0, pageSize = 20 } = {}) {
  try {
    const userId = await getCurrentUserId();
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('issues')
      .select(ISSUE_SELECT)
      .eq('reporter_id', userId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw error;
    }

    const items = (data || []).map(normalizeIssue);
    return { items, hasMore: items.length === pageSize };
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load your reported issues.'));
  }
}

export async function createIssue({ title, description, category, priority }) {
  try {
    const userId = await getCurrentUserId();
    const payload = {
      reporter_id: userId,
      title: title.trim(),
      description: description.trim(),
      category,
      priority: priority || 'medium',
      status: 'open',
    };

    const { data, error } = await supabase
      .from('issues')
      .insert(payload)
      .select(ISSUE_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return normalizeIssue(data);
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to create issue.'));
  }
}
