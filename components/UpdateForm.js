import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '../constants/colors';
import { PROGRESS_STATUSES } from '../constants/status';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { FormErrorBanner } from './FormErrorBanner';
import { OptionPicker } from './OptionPicker';

export function UpdateForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [projectName, setProjectName] = useState(initialValues?.project_name || '');
  const [workingOn, setWorkingOn] = useState(initialValues?.working_on || '');
  const [completedText, setCompletedText] = useState(initialValues?.completed_text || '');
  const [blockerText, setBlockerText] = useState(initialValues?.blocker_text || '');
  const [status, setStatus] = useState(initialValues?.status || 'in_progress');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  const showBlockerHint = blockerText.trim().length > 0 && status !== 'blocked';

  function clearFieldError(key) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function validate() {
    const errors = {};
    const trimmedProject = projectName.trim();
    const trimmedWorking = workingOn.trim();
    const trimmedCompleted = completedText.trim();
    const trimmedBlocker = blockerText.trim();

    if (!trimmedProject) {
      errors.project_name = 'Project or task name is required.';
    } else if (trimmedProject.length > 100) {
      errors.project_name = 'Project name must be 100 characters or fewer.';
    }

    if (!trimmedWorking) {
      errors.working_on = 'Describe what you are currently working on.';
    } else if (trimmedWorking.length > 2000) {
      errors.working_on = 'Current work must be 2,000 characters or fewer.';
    }

    if (trimmedCompleted.length > 2000) {
      errors.completed_text = 'Completed work must be 2,000 characters or fewer.';
    }

    if (trimmedBlocker.length > 2000) {
      errors.blocker_text = 'Blocker text must be 2,000 characters or fewer.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSave() {
    if (saving) return;
    setSaveError(null);

    if (!validate()) {
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        project_name: projectName,
        working_on: workingOn,
        completed_text: completedText,
        blocker_text: blockerText,
        status,
      });
    } catch (error) {
      setSaveError(error.message || 'Unable to save update. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <FormErrorBanner message={saveError} onRetry={handleSave} disabled={saving} />

          <AppInput
            label="Project / Task *"
            value={projectName}
            onChangeText={(text) => {
              setProjectName(text);
              clearFieldError('project_name');
            }}
            placeholder="e.g. Pulse Android Auth"
            maxLength={120}
            editable={!saving}
            error={fieldErrors.project_name}
          />

          <AppInput
            label="Working on *"
            value={workingOn}
            onChangeText={(text) => {
              setWorkingOn(text);
              clearFieldError('working_on');
            }}
            placeholder="What are you actively working on?"
            multiline
            editable={!saving}
            error={fieldErrors.working_on}
          />

          <AppInput
            label="Completed (optional)"
            value={completedText}
            onChangeText={(text) => {
              setCompletedText(text);
              clearFieldError('completed_text');
            }}
            placeholder="What did you finish since your last update?"
            multiline
            editable={!saving}
            error={fieldErrors.completed_text}
          />

          <AppInput
            label="Blocker (optional)"
            value={blockerText}
            onChangeText={(text) => {
              setBlockerText(text);
              clearFieldError('blocker_text');
            }}
            placeholder="Anything slowing you down or needing help?"
            multiline
            editable={!saving}
            error={fieldErrors.blocker_text}
          />

          {showBlockerHint ? (
            <View style={styles.hintBanner}>
              <Text style={styles.hintText}>
                You added a blocker. Switch status to Blocked?
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={() => setStatus('blocked')}
                style={({ pressed }) => [styles.hintButton, pressed && styles.hintButtonPressed]}
              >
                <Text style={styles.hintButtonText}>Switch to Blocked</Text>
              </Pressable>
            </View>
          ) : null}

          <OptionPicker
            label="Status"
            options={PROGRESS_STATUSES}
            value={status}
            onChange={setStatus}
            disabled={saving}
          />

          <View style={styles.actions}>
            <AppButton
              title={submitLabel}
              onPress={handleSave}
              loading={saving}
            />
            <AppButton
              title="Cancel"
              variant="secondary"
              disabled={saving}
              onPress={onCancel}
            />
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
  },
  hintBanner: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: '#FEDF89',
    borderRadius: radii.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    color: colors.warning,
    lineHeight: 18,
  },
  hintButton: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: radii.sm,
    justifyContent: 'center',
  },
  hintButtonPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  hintButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.warning,
  },
  actions: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
});
