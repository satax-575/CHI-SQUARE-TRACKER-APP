import { Alert } from 'react-native';
import { deleteUpdate } from '../../services/updatesService';

export function confirmDeleteUpdate(id, onDeleted) {
  Alert.alert(
    'Delete update',
    'Are you sure you want to delete this progress update?',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteUpdate(id);
            await onDeleted();
          } catch (err) {
            Alert.alert('Delete failed', err.message || 'Unable to delete update.');
          }
        },
      },
    ]
  );
}
