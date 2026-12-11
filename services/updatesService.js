import { supabase } from '../lib/supabase';
import { getCurrentUserId } from './profileService';
import { mapServiceError } from './serviceError';

const UPDATE_SELECT =
  'id, user_id, project_name, completed_text, working_on, blocker_text, status, created_at, updated_at, author:profiles(id, full_name)';

function normalizeUpdate(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    project_name: row.project_name,
    completed_text: row.completed_text,
    working_on: row.working_on,
    blocker_text: row.blocker_text,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author_name: row.author?.full_name || 'Former member',
  };
}

function sanitizeUpdateFields(fields) {
  const completed = fields.completed_text?.trim() || null;
  const blocker = fields.blocker_text?.trim() || null;

  return {
    project_name: fields.project_name.trim(),
    working_on: fields.working_on.trim(),
    completed_text: completed,
    blocker_text: blocker,
    status: fields.status,
  };
}

export async function listUpdates({ page = 0, pageSize = 20 } = {}) {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('progress_updates')
      .select(UPDATE_SELECT)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw error;
    }

    const items = (data || []).map(normalizeUpdate);
    return { items, hasMore: items.length === pageSize };
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load progress updates.'));
  }
}

export async function listMyUpdates({ page = 0, pageSize = 20 } = {}) {
  try {
    const userId = await getCurrentUserId();
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabase
      .from('progress_updates')
      .select(UPDATE_SELECT)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw error;
    }

    const items = (data || []).map(normalizeUpdate);
    return { items, hasMore: items.length === pageSize };
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load your updates.'));
  }
}

export async function getUpdateById(id) {
  try {
    const { data, error } = await supabase
      .from('progress_updates')
      .select(UPDATE_SELECT)
      .eq('id', id)
      .single();

    if (error) {
      throw error;
    }

    return normalizeUpdate(data);
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to load this update.'));
  }
}

export async function createUpdate(fields) {
  try {
    const userId = await getCurrentUserId();
    const payload = {
      ...sanitizeUpdateFields(fields),
      user_id: userId,
    };

    const { data, error } = await supabase
      .from('progress_updates')
      .insert(payload)
      .select(UPDATE_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return normalizeUpdate(data);
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to save progress update.'));
  }
}

export async function updateUpdate(id, fields) {
  try {
    const payload = sanitizeUpdateFields(fields);

    const { data, error } = await supabase
      .from('progress_updates')
      .update(payload)
      .eq('id', id)
      .select(UPDATE_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return normalizeUpdate(data);
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to update progress update.'));
  }
}

export async function deleteUpdate(id) {
  try {
    const { data, error } = await supabase
      .from('progress_updates')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      throw { code: '42501', message: 'permission denied' };
    }
  } catch (error) {
    throw new Error(mapServiceError(error, 'Unable to delete progress update.'));
  }
}
