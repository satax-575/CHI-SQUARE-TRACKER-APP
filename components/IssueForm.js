import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../constants/colors';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES } from '../constants/status';
import { AppButton } from './AppButton';
import { AppInput } from './AppInput';
import { FormErrorBanner } from './FormErrorBanner';
import { OptionPicker } from './OptionPicker';

export function IssueForm({ initialValues, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initialValues?.title || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [category, setCategory] = useState(initialValues?.category || '');
  const [priority, setPriority] = useState(initialValues?.priority || 'medium');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  function clearFieldError(key) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function validate() {
    const errors = {};
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3) {
      errors.title = 'Title must be at least 3 characters.';
    } else if (trimmedTitle.length > 100) {
      errors.title = 'Title must be 100 characters or fewer.';
    }

    if (!trimmedDescription) {
      errors.description = 'Description is required.';
    } else if (trimmedDescription.length > 2000) {
      errors.description = 'Description must be 2,000 characters or fewer.';
    }

    if (!category) {
      errors.category = 'Select a category.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit() {
    if (saving) return;
    setSaveError(null);

    if (!validate()) {
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title,
        description,
        category,
        priority,
      });
    } catch (error) {
      setSaveError(error.message || 'Unable to save issue. Please try again.');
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
          <FormErrorBanner message={saveError} onRetry={handleSubmit} disabled={saving} />

          <AppInput
            label="Title *"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              clearFieldError('title');
            }}
            placeholder="Short summary of the issue"
            maxLength={120}
            editable={!saving}
            error={fieldErrors.title}
          />

          <AppInput
            label="Description *"
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              clearFieldError('description');
            }}
            placeholder="What is blocked or broken, and what help is needed?"
            multiline
            editable={!saving}
            error={fieldErrors.description}
          />

          <OptionPicker
            label="Category *"
            options={ISSUE_CATEGORIES}
            value={category}
            onChange={(value) => {
              setCategory(value);
              clearFieldError('category');
            }}
            disabled={saving}
            error={fieldErrors.category}
          />

          <OptionPicker
            label="Priority"
            options={ISSUE_PRIORITIES}
            value={priority}
            onChange={setPriority}
            disabled={saving}
          />

          <View style={styles.actions}>
            <AppButton
              title={submitLabel}
              onPress={handleSubmit}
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
  actions: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
});
