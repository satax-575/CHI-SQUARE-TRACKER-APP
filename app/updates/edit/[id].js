import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { UpdateForm } from '../../../components/UpdateForm';
import { useAuth } from '../../../providers/AuthProvider';
import { getUpdateById, updateUpdate } from '../../../services/updatesService';

export default function EditUpdateScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { profile } = useAuth();
  const [update, setUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUpdate = useCallback(() => getUpdateById(id), [id]);

  useEffect(() => {
    let active = true;
    fetchUpdate()
      .then((data) => {
        if (active) {
          setUpdate(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load update.');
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
  }, [fetchUpdate]);

  const retryLoad = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUpdate();
      setUpdate(data);
    } catch (err) {
      setError(err.message || 'Unable to load update.');
    } finally {
      setLoading(false);
    }
  }, [fetchUpdate]);

  if (loading) {
    return <LoadingState message="Loading update..." />;
  }

  if (error || !update) {
    return (
      <ErrorState
        title="Could not load update"
        message={error || 'This update could not be found.'}
        onRetry={retryLoad}
      />
    );
  }

  const canEdit = profile?.role === 'admin' || update.user_id === profile?.id;
  if (!canEdit) {
    return (
      <ErrorState
        title="Not allowed"
        message="You can only edit your own progress updates."
        retryLabel="Go back"
        onRetry={() => router.back()}
      />
    );
  }

  async function handleSave(values) {
    await updateUpdate(id, values);
    router.back();
  }

  return (
    <UpdateForm
      initialValues={update}
      submitLabel="Save changes"
      onSubmit={handleSave}
      onCancel={() => router.back()}
    />
  );
}
