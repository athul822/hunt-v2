import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import { GameTypePicker } from './GameTypePicker';
import { ContestFormData } from '@/types/contest';

interface StepBasicsProps {
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
}

export function StepBasics({ control, errors }: StepBasicsProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View style={styles.container}>
      {/* Hero Emoji */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🏴‍☠️</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Name Your Hunt
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Give your treasure hunt a catchy name and set the challenge level
        </Text>
      </View>

      {/* Contest Name */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Hunt Name <Text style={styles.required}>*</Text>
        </Text>
        <Controller
          control={control}
          name="name"
          rules={{
            required: 'Hunt name is required',
            minLength: { value: 3, message: 'At least 3 characters' },
            maxLength: { value: 50, message: 'Maximum 50 characters' },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="e.g. Downtown Mystery Cache"
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              maxLength={50}
            />
          )}
        />
        {errors.name && (
          <Text style={styles.error}>{(errors.name.message as string)}</Text>
        )}
      </View>

      {/* Game Type */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Game Type <Text style={styles.required}>*</Text>
        </Text>
        <Text style={[styles.sublabel, isDark ? styles.textMuted : styles.textMutedLight]}>
          Choose how players find the treasure
        </Text>
        <Controller
          control={control}
          name="game_type"
          rules={{ required: 'Select a game type' }}
          render={({ field: { onChange, value } }) => (
            <GameTypePicker value={value as 'direct' | 'checkpoint'} onChange={onChange} />
          )}
        />
        {errors.game_type && (
          <Text style={styles.error}>{(errors.game_type.message as string)}</Text>
        )}
      </View>

      {/* Max Participants */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Max Participants <Text style={styles.required}>*</Text>
        </Text>
        <View style={styles.counterRow}>
          <Controller
            control={control}
            name="maxParticipants"
            rules={{
              required: 'Required',
              min: { value: 2, message: 'At least 2' },
              max: { value: 100, message: 'Max 100' },
            }}
            render={({ field: { onChange, value } }) => (
              <>
                <TouchableOpacity
                  style={[styles.counterBtn, isDark ? styles.counterBtnDark : styles.counterBtnLight]}
                  onPress={() => onChange(Math.max(2, (value || 10) - 1))}
                  activeOpacity={0.6}
                >
                  <Text style={styles.counterBtnText}>−</Text>
                </TouchableOpacity>
                <View style={[styles.counterDisplay, isDark ? styles.inputDark : styles.inputLight]}>
                  <Text style={[styles.counterValue, isDark ? styles.textWhite : styles.textBlack]}>
                    {value || 10}
                  </Text>
                  <Text style={[styles.counterUnit, isDark ? styles.textMuted : styles.textMutedLight]}>
                    players
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.counterBtn, styles.counterBtnAdd]}
                  onPress={() => onChange(Math.min(100, (value || 10) + 1))}
                  activeOpacity={0.6}
                >
                  <Text style={[styles.counterBtnText, { color: '#FFF' }]}>+</Text>
                </TouchableOpacity>
              </>
            )}
          />
        </View>
        {errors.maxParticipants && (
          <Text style={styles.error}>{(errors.maxParticipants.message as string)}</Text>
        )}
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
    paddingHorizontal: 20,
  },
  fieldGroup: {
    marginBottom: 22,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  sublabel: {
    fontSize: 11,
    marginBottom: 10,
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
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  counterBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnDark: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#333333',
  },
  counterBtnLight: {
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  counterBtnAdd: {
    backgroundColor: '#FF6B35',
  },
  counterBtnText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#8E8E93',
  },
  counterDisplay: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  counterValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  counterUnit: {
    fontSize: 13,
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});

