import { useNavigation, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { HeaderActionButton } from '../../components/HeaderActionButton';
import { IssueCard } from '../../components/IssueCard';
import { LoadingState } from '../../components/LoadingState';
import { colors, radii, spacing } from '../../constants/colors';
import { listIssues } from '../../services/issuesService';
import { usePaginatedList } from '../../src/hooks/usePaginatedList';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

const PRIORITY_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

function FilterRow({ label, options, value, onChange }) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && !selected && styles.chipPressed,
              ]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function IssuesScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const fetchIssues = useCallback(
    ({ page, pageSize }) =>
      listIssues({
        page,
        pageSize,
        status: statusFilter,
        priority: priorityFilter,
      }),
    [statusFilter, priorityFilter]
  );

  const {
    items,
    loading,
    refreshing,
    filtering,
    loadingMore,
    error,
    refresh,
    loadMore,
    retry,
  } = usePaginatedList(fetchIssues);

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

  const hasActiveFilters = statusFilter !== 'all' || priorityFilter !== 'all';

  function clearFilters() {
    setStatusFilter('all');
    setPriorityFilter('all');
  }

  if (loading && items.length === 0) {
    return <LoadingState message="Loading issues..." />;
  }

  if (error && items.length === 0 && !hasActiveFilters) {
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
      <View style={styles.filtersContainer}>
        <FilterRow
          label="Status"
          options={STATUS_FILTER_OPTIONS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <FilterRow
          label="Priority"
          options={PRIORITY_FILTER_OPTIONS}
          value={priorityFilter}
          onChange={setPriorityFilter}
        />
      </View>

      {error ? (
        <View style={styles.bannerWrap}>
          <FormErrorBanner message={error} onRetry={retry} />
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <IssueCard
            issue={item}
            onPress={() => router.push(`/issues/${item.id}`)}
          />
        )}
        contentContainerStyle={
          items.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshing={refreshing || filtering}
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
          filtering ? null : hasActiveFilters ? (
            <EmptyState
              title="No matching issues"
              message="No issues match the selected status and priority filters."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          ) : (
            <EmptyState
              title="No issues reported"
              message="Report a technical, resource, dependency, or access issue for the team."
              actionLabel="Report issue"
              onAction={() => router.push('/issues/create')}
            />
          )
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
  filtersContainer: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterGroup: {
    gap: spacing.xs,
  },
  filterLabel: {
    paddingHorizontal: spacing.lg,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  filterRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  chipPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
  },
  chipTextSelected: {
    color: colors.accent,
    fontWeight: '600',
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
