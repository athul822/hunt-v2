import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  useColorScheme,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import { ContestFormData } from '@/types/contest';

interface StepClueProps {
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
}

export function StepClue({ control, errors }: StepClueProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View style={styles.container}>
      {/* Hero Emoji */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🔑</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Set the Clue & Code
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Write a clue to guide hunters and set a secret code they'll enter when they find it
        </Text>
      </View>

      {/* Clue Text */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Clue for Hunters <Text style={styles.required}>*</Text>
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          This is what participants will see to find the treasure
        </Text>
        <Controller
          control={control}
          name="clue"
          rules={{
            required: 'A clue is required',
            minLength: { value: 10, message: 'At least 10 characters' },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.textArea, isDark ? styles.inputDark : styles.inputLight]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="e.g. Look near the old oak tree by the fountain in the park..."
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          )}
        />
        {errors.clue && (
          <Text style={styles.error}>{(errors.clue.message as string)}</Text>
        )}
      </View>

      {/* Secret Code */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Secret Code <Text style={styles.required}>*</Text>
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Write this code on a note and place it at the treasure location
        </Text>
        <Controller
          control={control}
          name="secretCode"
          rules={{
            required: 'Secret code is required',
            minLength: { value: 3, message: 'At least 3 characters' },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="e.g. GOLDEN-KEY-42"
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          )}
        />
        {errors.secretCode && (
          <Text style={styles.error}>{(errors.secretCode.message as string)}</Text>
        )}
      </View>

      {/* Confirm Secret Code */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Confirm Secret Code <Text style={styles.required}>*</Text>
        </Text>
        <Controller
          control={control}
          name="secretCodeConfirm"
          rules={{
            required: 'Please confirm the code',
            validate: (val: string, formValues: any) =>
              val === formValues.secretCode || 'Codes do not match',
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="Re-enter the secret code"
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          )}
        />
        {errors.secretCodeConfirm && (
          <Text style={styles.error}>{(errors.secretCodeConfirm.message as string)}</Text>
        )}
      </View>

      {/* Info Box */}
      <View style={[styles.infoBox, isDark ? styles.infoBoxDark : styles.infoBoxLight]}>
        <Text style={styles.infoEmoji}>💡</Text>
        <Text style={[styles.infoText, isDark ? styles.textMuted : styles.textMutedLight]}>
          The secret code should be unique and written clearly at the treasure location. 
          Hunters will enter this code to prove they found it.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 28,
    paddingTop: 8,
  },
  heroEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  heroSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 10,
  },
  fieldGroup: {
    marginBottom: 22,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  hint: {
    fontSize: 12,
    marginBottom: 8,
  },
  required: {
    color: '#FF3B30',
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  textArea: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    fontSize: 15,
    lineHeight: 22,
  },
  inputDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
    color: '#FFFFFF',
  },
  inputLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
    color: '#1A1A1A',
  },
  error: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  infoBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    gap: 10,
    alignItems: 'flex-start',
    marginTop: 4,
  },
  infoBoxDark: {
    backgroundColor: '#FF6B350D',
    borderWidth: 1,
    borderColor: '#FF6B3520',
  },
  infoBoxLight: {
    backgroundColor: '#FFF8F5',
    borderWidth: 1,
    borderColor: '#FFE0D0',
  },
  infoEmoji: {
    fontSize: 16,
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
