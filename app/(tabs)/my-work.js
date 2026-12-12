import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRouter } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../../components/AppButton';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { IssueCard } from '../../components/IssueCard';
import { LoadingState } from '../../components/LoadingState';
import { UpdateCard } from '../../components/UpdateCard';
import { colors, radii, spacing } from '../../constants/colors';
import { useAuth } from '../../providers/AuthProvider';
import { listMyIssues } from '../../services/issuesService';
import { listMyUpdates } from '../../services/updatesService';
import { usePaginatedList } from '../../src/hooks/usePaginatedList';
import { confirmDeleteUpdate } from '../../src/utils/confirmDeleteUpdate';

export default function MyWorkScreen() {
  const { profile, signOut } = useAuth();
  const navigation = useNavigation();
  const router = useRouter();
  const [section, setSection] = useState('updates');
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(null);

  const updatesList = usePaginatedList(listMyUpdates);
  const issuesList = usePaginatedList(listMyIssues);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityLabel="Account menu"
          accessibilityRole="button"
          onPress={() => {
            setSignOutError(null);
            setMenuOpen(true);
          }}
          style={styles.menuButton}
        >
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
        </Pressable>
      ),
    });
  }, [navigation]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    const { error } = await signOut();
    setSigningOut(false);

    if (error) {
      setSignOutError(error);
      return;
    }
    setMenuOpen(false);
  }

  const handleDeleteUpdate = useCallback(
    (id) => {
      confirmDeleteUpdate(id, updatesList.refresh);
    },
    [updatesList.refresh]
  );

  const activeList = section === 'updates' ? updatesList : issuesList;

  function renderSectionContent() {
    if (activeList.loading && activeList.items.length === 0) {
      return (
        <LoadingState
          message={section === 'updates' ? 'Loading your updates...' : 'Loading your issues...'}
        />
      );
    }

    if (activeList.error && activeList.items.length === 0) {
      return (
        <ErrorState
          title="Could not load data"
          message={activeList.error}
          onRetry={activeList.retry}
        />
      );
    }

    return (
      <View style={styles.listWrap}>
        {activeList.error && activeList.items.length > 0 ? (
          <View style={styles.bannerWrap}>
            <FormErrorBanner message={activeList.error} onRetry={activeList.retry} />
          </View>
        ) : null}

        <FlatList
          key={section}
          data={activeList.items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) =>
            section === 'updates' ? (
              <UpdateCard
                update={item}
                canEdit
                canDelete
                onEdit={() => router.push(`/updates/edit/${item.id}`)}
                onDelete={() => handleDeleteUpdate(item.id)}
              />
            ) : (
              <IssueCard
                issue={item}
                onPress={() => router.push(`/issues/${item.id}`)}
              />
            )
          }
          contentContainerStyle={
            activeList.items.length === 0 ? styles.emptyContainer : styles.listContent
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshing={activeList.refreshing}
          onRefresh={activeList.refresh}
          onEndReached={activeList.loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            activeList.loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.accent} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            section === 'updates' ? (
              <EmptyState
                title="No updates yet"
                message="Your posted progress updates will appear here."
                actionLabel="New update"
                onAction={() => router.push('/updates/create')}
              />
            ) : (
              <EmptyState
                title="No reported issues"
                message="Issues you report for the team will appear here."
                actionLabel="Report issue"
                onAction={() => router.push('/issues/create')}
              />
            )
          }
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        {profile ? (
          <View style={styles.profileCard}>
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{profile.full_name}</Text>
              <Text style={styles.email}>{profile.email}</Text>
            </View>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>
                {profile.role === 'admin' ? 'Admin' : 'Member'}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.segmentedControl} accessibilityRole="tablist">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: section === 'updates' }}
            onPress={() => setSection('updates')}
            style={[styles.segment, section === 'updates' && styles.segmentActive]}
          >
            <Text
              style={[
                styles.segmentLabel,
                section === 'updates' && styles.segmentLabelActive,
              ]}
            >
              My updates
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: section === 'issues' }}
            onPress={() => setSection('issues')}
            style={[styles.segment, section === 'issues' && styles.segmentActive]}
          >
            <Text
              style={[
                styles.segmentLabel,
                section === 'issues' && styles.segmentLabelActive,
              ]}
            >
              My reported issues
            </Text>
          </Pressable>
        </View>
      </View>

      {renderSectionContent()}

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => !signingOut && setMenuOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => !signingOut && setMenuOpen(false)}
        >
          <Pressable style={styles.menuSheet} onPress={() => {}}>
            <Text style={styles.menuTitle}>{profile?.full_name || 'Account'}</Text>
            {profile?.email ? <Text style={styles.menuSubtitle}>{profile.email}</Text> : null}

            {signOutError ? <Text style={styles.errorText}>{signOutError}</Text> : null}

            <AppButton
              title="Sign out"
              variant="secondary"
              loading={signingOut}
              onPress={handleSignOut}
            />
            <AppButton
              title="Cancel"
              variant="ghost"
              disabled={signingOut}
              onPress={() => setMenuOpen(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  menuButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
  },
  email: {
    fontSize: 14,
    color: colors.textMuted,
  },
  roleBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  roleText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  segmentActive: {
    backgroundColor: colors.surface,
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segmentLabelActive: {
    color: colors.text,
  },
  listWrap: {
    flex: 1,
  },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  listContent: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 34, 48, 0.35)',
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  menuSheet: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  menuTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
  },
  menuSubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  errorText: {
    fontSize: 14,
    color: colors.danger,
  },
});
