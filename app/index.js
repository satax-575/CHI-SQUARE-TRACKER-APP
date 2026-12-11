import { Redirect } from 'expo-router';
import { LoadingState } from '../components/LoadingState';
import { useAuth } from '../providers/AuthProvider';

export default function IndexScreen() {
  const { session, profile, initializing } = useAuth();

  if (initializing) {
    return <LoadingState message="Restoring session..." />;
  }

  if (session && profile?.is_active) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
