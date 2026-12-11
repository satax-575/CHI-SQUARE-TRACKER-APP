import { useNavigation, useRouter } from 'expo-router';
import { useLayoutEffect } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { HeaderActionButton } from '../../components/HeaderActionButton';
import { IssueCard } from '../../components/IssueCard';
import { LoadingState } from '../../components/LoadingState';
import { colors, spacing } from '../../constants/colors';
import { listIssues } from '../../services/issuesService';
import { usePaginatedList } from '../../src/hooks/usePaginatedList';

export default function IssuesScreen() {
  const router = useRouter();
  const navigation = useNavigation();

  const {
    items,
    loading,
    refreshing,
    loadingMore,
    error,
    refresh,
    loadMore,
    retry,
  } = usePaginatedList(listIssues);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderActionButton
          title="Report issue"
          onPress={() => router.push('/issues/create')}
        />
      ),
    });
  }, [navigation, router]);

  if (loading && items.length === 0) {
    return <LoadingState message="Loading issues..." />;
  }

  if (error && items.length === 0) {
    return (
      <ErrorState
        title="Could not load issues"
        message={error}
        onRetry={retry}
      />
    );
  }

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
        renderItem={({ item }) => <IssueCard issue={item} />}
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
            title="No issues reported"
            message="Report a technical, resource, dependency, or access issue for the team."
            actionLabel="Report issue"
            onAction={() => router.push('/issues/create')}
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
