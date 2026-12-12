import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { IssueForm } from '../../../components/IssueForm';
import { LoadingState } from '../../../components/LoadingState';
import { useAuth } from '../../../providers/AuthProvider';
import { getIssueById, updateIssue } from '../../../services/issuesService';

export default function EditIssueScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { profile } = useAuth();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchIssue = useCallback(() => getIssueById(id), [id]);

  useEffect(() => {
    let active = true;
    fetchIssue()
      .then((data) => {
        if (active) {
          setIssue(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load issue.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchIssue]);

  const retryLoad = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchIssue();
      setIssue(data);
    } catch (err) {
      setError(err.message || 'Unable to load issue.');
    } finally {
      setLoading(false);
    }
  }, [fetchIssue]);

  if (loading) {
    return <LoadingState message="Loading issue..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Could not load issue"
        message={error}
        onRetry={retryLoad}
      />
    );
  }

  if (!issue) {
    return (
      <EmptyState
        title="Issue not found"
        message="This issue is unavailable or no longer exists."
        actionLabel="Go back"
        onAction={() => router.back()}
      />
    );
  }

  const canEdit = profile?.role === 'admin' || issue.reporter_id === profile?.id;
  if (!canEdit) {
    return (
      <ErrorState
        title="Not allowed"
        message="Only the reporter or an admin can edit this issue."
        retryLabel="Go back"
        onRetry={() => router.back()}
      />
    );
  }

  async function handleSave(values) {
    await updateIssue(id, values);
    router.back();
  }

  return (
    <IssueForm
      initialValues={issue}
      submitLabel="Save changes"
      onSubmit={handleSave}
      onCancel={() => router.back()}
    />
  );
}
