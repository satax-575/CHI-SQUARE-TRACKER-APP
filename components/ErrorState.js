import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/colors';
import { AppButton } from './AppButton';

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load data. Please try again.',
  retryLabel = 'Try again',
  onRetry,
  style,
}) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        {onRetry ? (
          <AppButton
            title={retryLabel}
            variant="secondary"
            onPress={onRetry}
            style={styles.button}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  card: {
    width: '100%',
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.danger,
  },
  message: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  button: {
    marginTop: spacing.sm,
  },
});
