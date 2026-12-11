import { useRouter } from 'expo-router';
import { UpdateForm } from '../../components/UpdateForm';
import { createUpdate } from '../../services/updatesService';

export default function CreateUpdateScreen() {
  const router = useRouter();

  async function handleCreate(values) {
    await createUpdate(values);
    router.back();
  }

  return (
    <UpdateForm
      submitLabel="Post update"
      onSubmit={handleCreate}
      onCancel={() => router.back()}
    />
  );
}
