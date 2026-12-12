import { useRouter } from 'expo-router';
import { IssueForm } from '../../components/IssueForm';
import { createIssue } from '../../services/issuesService';

export default function CreateIssueScreen() {
  const router = useRouter();

  async function handleCreate(values) {
    await createIssue(values);
    router.back();
  }

  return (
    <IssueForm
      submitLabel="Submit issue"
      onSubmit={handleCreate}
      onCancel={() => router.back()}
    />
  );
}
