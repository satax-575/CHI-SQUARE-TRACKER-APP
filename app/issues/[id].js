import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { LoadingState } from '../../components/LoadingState';
import { OptionPicker } from '../../components/OptionPicker';
import { PriorityBadge } from '../../components/PriorityBadge';
import { StatusBadge } from '../../components/StatusBadge';
import { colors, radii, spacing } from '../../constants/colors';
import { ISSUE_CATEGORIES, ISSUE_STATUSES } from '../../constants/status';
import { useAuth } from '../../providers/AuthProvider';
import { addComment, listComments } from '../../services/commentsService';
import { getIssueById, setIssueStatus } from '../../services/issuesService';
import { formatRelativeTime } from '../../src/utils/date';

const CATEGORY_LABELS = Object.fromEntries(
  ISSUE_CATEGORIES.map((item) => [item.value, item.label])
);

export default function IssueDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { profile } = useAuth();

  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState(null);
  const [commentBody, setCommentBody] = useState('');
  const [commentFieldError, setCommentFieldError] = useState(null);
  const [commentSendError, setCommentSendError] = useState(null);
  const [sendingComment, setSendingComment] = useState(false);

  const fetchAll = useCallback(async () => {
    const [issueData, commentsData] = await Promise.all([
      getIssueById(id),
      listComments(id),
    ]);
    return { issueData, commentsData };
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchAll()
        .then(({ issueData, commentsData }) => {
          if (!active) return;
          setIssue(issueData);
          setComments(commentsData);
          setLoadError(null);
        })
        .catch((err) => {
          if (!active) return;
          setLoadError(err.message || 'Unable to load issue.');
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, [fetchAll])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setLoadError(null);
    try {
      const { issueData, commentsData } = await fetchAll();
      setIssue(issueData);
      setComments(commentsData);
    } catch (err) {
      setLoadError(err.message || 'Unable to refresh issue.');
    } finally {
      setRefreshing(false);
    }
  }, [fetchAll]);

  const handleRetryLoad = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { issueData, commentsData } = await fetchAll();
      setIssue(issueData);
      setComments(commentsData);
    } catch (err) {
      setLoadError(err.message || 'Unable to load issue.');
    } finally {
      setLoading(false);
    }
  }, [fetchAll]);

  async function handleStatusChange(nextStatus) {
    if (!issue || nextStatus === issue.status || savingStatus) return;
    setSavingStatus(true);
    setStatusError(null);

    try {
      await setIssueStatus(issue.id, nextStatus);
      const refreshed = await getIssueById(issue.id);
      setIssue(refreshed);
    } catch (err) {
      setStatusError(err.message || 'Unable to update status.');
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleSendComment() {
    if (!issue || sendingComment) return;
    const trimmed = commentBody.trim();
    setCommentSendError(null);

    if (!trimmed) {
      setCommentFieldError('Comment cannot be empty.');
      return;
    }
    if (trimmed.length > 2000) {
      setCommentFieldError('Comment must be 2,000 characters or fewer.');
      return;
    }

    setCommentFieldError(null);
    setSendingComment(true);

    try {
      await addComment(issue.id, trimmed);
      const updatedComments = await listComments(issue.id);
      setComments(updatedComments);
      setCommentBody('');
    } catch (err) {
      setCommentSendError(err.message || 'Unable to post comment.');
    } finally {
      setSendingComment(false);
    }
  }

  if (loading) {
    return <LoadingState message="Loading issue..." />;
  }

  if (loadError && !issue) {
    return (
      <ErrorState
        title="Could not load issue"
        message={loadError}
        onRetry={handleRetryLoad}
      />
    );
  }

  if (!issue) {
    return (
      <EmptyState
        title="Issue not found"
        message="This issue is unavailable or no longer exists."
        actionLabel="Go back"
        onAction={() => router.back()}
      />
    );
  }

  const canEdit = profile?.role === 'admin' || issue.reporter_id === profile?.id;
  const categoryLabel = CATEGORY_LABELS[issue.category] || issue.category;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {loadError ? (
            <FormErrorBanner message={loadError} onRetry={handleRefresh} />
          ) : null}

          <View style={styles.card}>
            <Text style={styles.title}>{issue.title}</Text>

            <View style={styles.badgesRow}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{categoryLabel}</Text>
              </View>
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
            </View>

            <View style={styles.metaBlock}>
              <Text style={styles.metaText}>Reported by {issue.reporter_name}</Text>
              <Text style={styles.metaText}>
                Created {formatRelativeTime(issue.created_at)}
              </Text>
              {issue.resolved_at ? (
                <Text style={styles.metaText}>
                  Resolved {formatRelativeTime(issue.resolved_at)}
                </Text>
              ) : null}
            </View>

            <Text style={styles.description}>{issue.description}</Text>

            {canEdit ? (
              <AppButton
                title="Edit issue"
                variant="secondary"
                onPress={() => router.push(`/issues/edit/${issue.id}`)}
              />
            ) : null}
          </View>

          <View style={styles.card}>
            <FormErrorBanner message={statusError} disabled={savingStatus} />
            <OptionPicker
              label="Status"
              options={ISSUE_STATUSES}
              value={issue.status}
              onChange={handleStatusChange}
              disabled={savingStatus}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Comments ({comments.length})</Text>

            {comments.length === 0 ? (
              <Text style={styles.emptyComments}>
                No comments yet. Share an update or ask a question below.
              </Text>
            ) : (
              <View style={styles.commentsList}>
                {comments.map((comment) => (
                  <View key={comment.id} style={styles.commentItem}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.commentAuthor}>{comment.author_name}</Text>
                      <Text style={styles.commentTime}>
                        {formatRelativeTime(comment.created_at)}
                      </Text>
                    </View>
                    <Text style={styles.commentBody}>{comment.body}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.commentComposer}>
              <FormErrorBanner
                message={commentSendError}
                onRetry={handleSendComment}
                disabled={sendingComment}
              />
              <AppInput
                label="Add a comment"
                value={commentBody}
                onChangeText={(text) => {
                  setCommentBody(text);
                  if (commentFieldError) {
                    setCommentFieldError(null);
                  }
                }}
                placeholder="Write a comment..."
                multiline
                editable={!sendingComment}
                error={commentFieldError}
              />
              <AppButton
                title="Post comment"
                onPress={handleSendComment}
                loading={sendingComment}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 26,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  categoryBadge: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  metaBlock: {
    gap: 2,
  },
  metaText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  description: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  emptyComments: {
    fontSize: 14,
    color: colors.textMuted,
  },
  commentsList: {
    gap: spacing.md,
  },
  commentItem: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  commentTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  commentBody: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  commentComposer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
});
