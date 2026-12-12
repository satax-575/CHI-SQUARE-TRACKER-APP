import { supabase } from '../lib/supabase';
import { getCurrentUserId } from './profileService';
import { mapServiceError } from './serviceError';

const COMMENT_SELECT =
  'id, issue_id, user_id, body, created_at, author:profiles(id, full_name)';

function normalizeComment(row) {
  return {
    id: row.id,
    issue_id: row.issue_id,
    user_id: row.user_id,
    body: row.body,
    created_at: row.created_at,
    author_name: row.author?.full_name || 'Former member',
  };
}

export async function listComments(issueId) {
  try {
    const { data, error } = await supabase
      .from('issue_comments')
      .select(COMMENT_SELECT)
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (error) {
      throw error;
    }

    return (data || []).map(normalizeComment);
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load comments.'));
  }
}

export async function addComment(issueId, body) {
  try {
    const userId = await getCurrentUserId();
    const payload = {
      issue_id: issueId,
      user_id: userId,
      body: body.trim(),
    };

    const { data, error } = await supabase
      .from('issue_comments')
      .insert(payload)
      .select(COMMENT_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return normalizeComment(data);
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to post comment.'));
  }
}
