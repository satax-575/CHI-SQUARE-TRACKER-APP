import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { useLayoutEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/AppButton';
import { EmptyState } from '../../components/EmptyState';
import { colors, radii, spacing } from '../../constants/colors';
import { useAuth } from '../../providers/AuthProvider';

export default function MyWorkScreen() {
  const { profile, signOut } = useAuth();
  const navigation = useNavigation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(null);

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

  return (
    <View style={styles.container}>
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

      <EmptyState
        title="My Work"
        message="Your recent updates and reported issues will appear here in Day 2."
      />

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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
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
