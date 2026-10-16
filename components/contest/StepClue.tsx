import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import { ContestFormData } from '@/types/contest';

interface StepClueProps {
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
  setValue: (name: keyof ContestFormData, value: any, options?: any) => void;
  watch: (name?: keyof ContestFormData) => any;
}

export function StepClue({ control, errors, setValue, watch }: StepClueProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [newClueDistance, setNewClueDistance] = useState('');
  const [newClueText, setNewClueText] = useState('');
  const proximityClues = watch('proximityClues') || [];

  const clueValue = watch('clue') || '';
  const clueLength = clueValue.trim().length;
  const isMinLengthMet = clueLength >= 10;

  const handleAddProximityClue = () => {
    const dist = parseInt(newClueDistance);
    if (isNaN(dist) || dist <= 0) {
      alert('Please enter a valid positive distance in meters.');
      return;
    }
    if (!newClueText.trim()) {
      alert('Please enter a clue hint.');
      return;
    }
    const updated = [...proximityClues, { distance: dist, clue: newClueText.trim() }];
    updated.sort((a, b) => b.distance - a.distance);
    setValue('proximityClues', updated, { shouldDirty: true });
    setNewClueDistance('');
    setNewClueText('');
  };

  const handleRemoveProximityClue = (index: number) => {
    const updated = proximityClues.filter((_: any, i: number) => i !== index);
    setValue('proximityClues', updated, { shouldDirty: true });
  };

  return (
    <View style={styles.container}>
      {/* Hero Section */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🔑</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Hunters' Clues
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Write clues and proximity hints to guide explorers to the treasure spot
        </Text>
      </View>

      {/* Main Clue Text */}
      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
            Starting Clue <Text style={styles.required}>*</Text>
          </Text>
          <View
            style={[
              styles.counterBadge,
              isMinLengthMet
                ? styles.counterBadgeValid
                : clueLength > 0
                  ? styles.counterBadgeTyping
                  : (isDark ? styles.counterBadgeDark : styles.counterBadgeLight),
            ]}
          >
            <Ionicons
              name={isMinLengthMet ? 'checkmark-circle' : 'create-outline'}
              size={12}
              color={isMinLengthMet ? '#34C759' : clueLength > 0 ? '#FF9500' : (isDark ? '#888' : '#999')}
            />
            <Text
              style={[
                styles.counterText,
                isMinLengthMet
                  ? styles.counterTextValid
                  : clueLength > 0
                    ? styles.counterTextTyping
                    : (isDark ? styles.textMuted : styles.textMutedLight),
              ]}
            >
              {clueLength}/10 min
            </Text>
          </View>
        </View>

        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          The main puzzle or riddle explorers see when they start searching the area.
        </Text>

        <Controller
          control={control}
          name="clue"
          rules={{
            required: 'A starting clue is required',
            minLength: { value: 10, message: 'At least 10 characters required' },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <TextInput
                style={[
                  styles.textArea,
                  isDark ? styles.inputDark : styles.inputLight,
                  isMinLengthMet && styles.textAreaValid,
                  clueLength > 0 && !isMinLengthMet && styles.textAreaTyping,
                ]}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                placeholder="e.g. Look beneath the ancient weeping willow near the stone fountain..."
                placeholderTextColor={isDark ? '#555' : '#AAA'}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              {/* Progress bar towards 10 characters */}
              <View style={[styles.progressTrack, isDark ? styles.progressTrackDark : styles.progressTrackLight]}>
                <View
                  style={[
                    styles.progressBar,
                    isMinLengthMet ? styles.progressBarValid : styles.progressBarTyping,
                    { width: `${Math.min(100, (clueLength / 10) * 100)}%` },
                  ]}
                />
              </View>
            </View>
          )}
        />

        {/* Live Helper & Feedback */}
        <View style={styles.helperRow}>
          {isMinLengthMet ? (
            <View style={styles.feedbackRow}>
              <Ionicons name="checkmark-circle" size={14} color="#34C759" />
              <Text style={styles.feedbackSuccessText}>
                Minimum length reached! You can now proceed.
              </Text>
            </View>
          ) : (
            <View style={styles.feedbackRow}>
              <Ionicons
                name="information-circle-outline"
                size={14}
                color={clueLength > 0 ? '#FF9500' : (isDark ? '#888' : '#999')}
              />
              <Text
                style={[
                  styles.feedbackPendingText,
                  clueLength > 0 ? { color: '#FF9500' } : (isDark ? styles.textMuted : styles.textMutedLight),
                ]}
              >
                {clueLength === 0
                  ? 'Minimum 10 characters required to enable Continue button.'
                  : `Type ${10 - clueLength} more character${10 - clueLength === 1 ? '' : 's'} to enable Continue.`}
              </Text>
            </View>
          )}
        </View>

        {errors.clue && (
          <Text style={styles.error}>{(errors.clue.message as string)}</Text>
        )}
      </View>

      {/* Distance-Locked Proximity Clues */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Distance-Locked Clues (Optional)
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Add extra clues that automatically reveal themselves as explorers get closer to the treasure coordinates.
        </Text>

        {/* Existing Clues List */}
        {proximityClues.length > 0 && (
          <View style={styles.cluesListContainer}>
            {proximityClues.map((item: any, idx: number) => (
              <View key={idx} style={[styles.clueItemCard, isDark ? styles.clueCardDark : styles.clueCardLight]}>
                <View style={styles.clueItemInfo}>
                  <Text style={styles.clueDistanceTag}>🔑 Unlocks within {item.distance}m</Text>
                  <Text style={[styles.clueItemText, isDark ? styles.textWhite : styles.textBlack]}>
                    "{item.clue}"
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleRemoveProximityClue(idx)}
                  style={styles.deleteClueBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Add New Clue Inputs */}
        <View style={[styles.addClueForm, isDark ? styles.addFormDark : styles.addFormLight]}>
          <View style={styles.addClueRow}>
            <TextInput
              style={[styles.addClueDistInput, isDark ? styles.inputDark : styles.inputLight]}
              placeholder="Distance (e.g. 50)"
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              value={newClueDistance}
              onChangeText={setNewClueDistance}
              keyboardType="number-pad"
            />
            <Text style={[styles.addClueMetersText, isDark ? styles.textWhite : styles.textBlack]}>
              meters
            </Text>
          </View>
          <TextInput
            style={[styles.addClueTextArea, isDark ? styles.inputDark : styles.inputLight]}
            placeholder="Clue message (e.g. Check under the loose red brick on the east wall)"
            placeholderTextColor={isDark ? '#555' : '#AAA'}
            value={newClueText}
            onChangeText={setNewClueText}
            multiline
            numberOfLines={2}
          />
          <TouchableOpacity
            style={styles.addClueSubmitBtn}
            onPress={handleAddProximityClue}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={18} color="#0F0F0F" style={{ marginRight: 6 }} />
            <Text style={styles.addClueSubmitBtnText}>Add Proximity Clue</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Helpful Tip */}
      <View style={[styles.infoBox, isDark ? styles.infoBoxDark : styles.infoBoxLight]}>
        <Text style={styles.infoEmoji}>💡</Text>
        <Text style={[styles.infoText, isDark ? styles.textMuted : styles.textMutedLight]}>
          Proximity clues reward explorers as they close in on the treasure. You can add multiple distance milestones (e.g., 50m, 25m, 10m).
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
    marginBottom: 24,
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
    paddingHorizontal: 16,
  },
  fieldGroup: {
    marginBottom: 20,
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
  cluesListContainer: {
    gap: 8,
    marginBottom: 12,
  },
  clueItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  clueCardDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  clueCardLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
  },
  clueItemInfo: {
    flex: 1,
    marginRight: 10,
  },
  clueDistanceTag: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 2,
  },
  clueItemText: {
    fontSize: 13,
    lineHeight: 18,
  },
  deleteClueBtn: {
    padding: 6,
  },
  addClueForm: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  addFormDark: {
    backgroundColor: '#FF6B3508',
    borderColor: '#FF6B3520',
  },
  addFormLight: {
    backgroundColor: '#FFF8F5',
    borderColor: '#FFE0D0',
  },
  addClueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addClueDistInput: {
    width: 140,
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  addClueMetersText: {
    fontSize: 13,
    fontWeight: '500',
  },
  addClueTextArea: {
    height: 60,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  addClueSubmitBtn: {
    backgroundColor: '#FF6B35',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 8,
  },
  addClueSubmitBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: 'bold',
  },
  // Character counter & progress styles
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  counterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  counterBadgeDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  counterBadgeLight: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E5E5E5',
  },
  counterBadgeTyping: {
    backgroundColor: '#FF950014',
    borderColor: '#FF950033',
  },
  counterBadgeValid: {
    backgroundColor: '#34C75914',
    borderColor: '#34C75933',
  },
  counterText: {
    fontSize: 11,
    fontWeight: '600',
  },
  counterTextTyping: {
    color: '#FF9500',
    fontWeight: '700',
  },
  counterTextValid: {
    color: '#34C759',
    fontWeight: '700',
  },
  textAreaTyping: {
    borderColor: '#FF950066',
  },
  textAreaValid: {
    borderColor: '#34C75966',
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  progressTrackDark: {
    backgroundColor: '#262626',
  },
  progressTrackLight: {
    backgroundColor: '#EBEBEB',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  progressBarTyping: {
    backgroundColor: '#FF9500',
  },
  progressBarValid: {
    backgroundColor: '#34C759',
  },
  helperRow: {
    marginTop: 6,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  feedbackPendingText: {
    fontSize: 11,
    fontWeight: '600',
  },
  feedbackSuccessText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#34C759',
  },
});
