export function mapServiceError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '');

  if (
    error.status === 0 ||
    message.includes('network') ||
    message.includes('failed to fetch') ||
    message.includes('timed out') ||
    message.includes('timeout')
  ) {
    return 'Network error. Check your connection and try again.';
  }

  if (
    error.status === 401 ||
    message.includes('jwt') ||
    message.includes('not authenticated') ||
    message.includes('session')
  ) {
    return 'Your session expired. Please sign in again.';
  }

  if (
    code === '42501' ||
    error.status === 403 ||
    message.includes('permission denied') ||
    message.includes('row-level security') ||
    message.includes('membership required')
  ) {
    return 'You do not have permission to perform this action.';
  }

  if (code === 'PGRST116' || message.includes('issue not found')) {
    return 'This item could not be found.';
  }

  if (code === '23514' || code === '23502' || code === '22001' || code === 'P0001') {
    return 'Please check your input and try again.';
  }

  return fallback;
}
