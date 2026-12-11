import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { FormErrorBanner } from '../../components/FormErrorBanner';
import { OptionPicker } from '../../components/OptionPicker';
import { colors, spacing } from '../../constants/colors';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES } from '../../constants/status';
import { createIssue } from '../../services/issuesService';

export default function CreateIssueScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('medium');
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
      await createIssue({
        title,
        description,
        category,
        priority,
      });
      router.back();
    } catch (error) {
      setSaveError(error.message || 'Unable to report issue. Please try again.');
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
              title="Submit issue"
              onPress={handleSubmit}
              loading={saving}
            />
            <AppButton
              title="Cancel"
              variant="secondary"
              disabled={saving}
              onPress={() => router.back()}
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
