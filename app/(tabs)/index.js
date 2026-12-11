import { useNavigation, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { HeaderActionButton } from '../../components/HeaderActionButton';
import { LoadingState } from '../../components/LoadingState';
import { UpdateCard } from '../../components/UpdateCard';
import { colors, spacing } from '../../constants/colors';
import { useAuth } from '../../providers/AuthProvider';
import { listUpdates } from '../../services/updatesService';
import { usePaginatedList } from '../../src/hooks/usePaginatedList';
import { confirmDeleteUpdate } from '../../src/utils/confirmDeleteUpdate';

export default function HomeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { profile } = useAuth();

  const {
    items,
    loading,
    refreshing,
    loadingMore,
    error,
    refresh,
    loadMore,
    retry,
  } = usePaginatedList(listUpdates);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderActionButton
          title="New update"
          onPress={() => router.push('/updates/create')}
        />
      ),
    });
  }, [navigation, router]);

  const handleDelete = useCallback(
    (id) => {
      confirmDeleteUpdate(id, refresh);
    },
    [refresh]
  );

  if (loading && items.length === 0) {
    return <LoadingState message="Loading team updates..." />;
  }

  if (error && items.length === 0) {
    return (
      <ErrorState
        title="Could not load feed"
        message={error}
        onRetry={retry}
      />
    );
  }

  const isAdmin = profile?.role === 'admin';

  return (
    <View style={styles.container}>
      {error && items.length > 0 ? (
        <View style={styles.bannerWrap}>
          <FormErrorBanner message={error} onRetry={retry} />
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const isOwner = item.user_id === profile?.id;
          return (
            <UpdateCard
              update={item}
              canEdit={isAdmin || isOwner}
              canDelete={isAdmin}
              onEdit={() => router.push(`/updates/edit/${item.id}`)}
              onDelete={() => handleDelete(item.id)}
            />
          );
        }}
        contentContainerStyle={
          items.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshing={refreshing}
        onRefresh={refresh}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={colors.accent} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            title="No progress updates yet"
            message="Share what you completed, what you are working on, and any blockers."
            actionLabel="New update"
            onAction={() => router.push('/updates/create')}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  separator: {
    height: spacing.md,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
});
