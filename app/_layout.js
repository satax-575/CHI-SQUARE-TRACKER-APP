import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { colors } from '../constants/colors';
import { AuthProvider, useAuth } from '../providers/AuthProvider';

function RootNavigator() {
  const { session, profile, initializing, restoreError, retryRestore } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const isAuthenticated = Boolean(session && profile?.is_active);
  const inAuthGroup = segments[0] === '(auth)';

  useEffect(() => {
    if (initializing || restoreError) {
      return;
    }

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/sign-in');
    } else if (isAuthenticated && (inAuthGroup || segments.length === 0)) {
      router.replace('/(tabs)');
    }
  }, [initializing, restoreError, isAuthenticated, inAuthGroup, segments, router]);

  if (initializing) {
    return <LoadingState message="Restoring session..." />;
  }

  if (restoreError) {
    return (
      <ErrorState
        title="Unable to start Pulse"
        message={restoreError}
        retryLabel="Retry"
        onRetry={retryRestore}
      />
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="updates/create" options={{ headerShown: true, title: 'New Update' }} />
      <Stack.Screen name="updates/edit/[id]" options={{ headerShown: true, title: 'Edit Update' }} />
      <Stack.Screen name="issues/create" options={{ headerShown: true, title: 'Report Issue' }} />
      <Stack.Screen name="issues/[id]" options={{ headerShown: true, title: 'Issue Detail' }} />
      <Stack.Screen name="issues/edit/[id]" options={{ headerShown: true, title: 'Edit Issue' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
