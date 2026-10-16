import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import { ContestFormData, Checkpoint, computeDifficulty } from '@/types/contest';
import { generateHuntSuggestions, fetchPlaceName } from '@/lib/huntSuggestions';

interface StepReviewProps {
  formData: Partial<ContestFormData>;
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
  setValue: (name: keyof ContestFormData, value: any, options?: any) => void;
  watch: (name?: keyof ContestFormData) => any;
}

const DIFFICULTY_META = {
  easy:   { label: 'Easy',   emoji: '🟢', color: '#34C759' },
  medium: { label: 'Medium', emoji: '🟠', color: '#FF9500' },
  hard:   { label: 'Hard',   emoji: '🔴', color: '#FF3B30' },
};

const GAME_TYPE_META = {
  direct:     { label: 'Direct Hunt',     emoji: '🏴‍☠️', color: '#FF6B35' },
  checkpoint: { label: 'Checkpoint Hunt', emoji: '🗺️',  color: '#34C759' },
};

export function StepReview({ formData, control, errors, setValue, watch }: StepReviewProps) {
  const isDark = useColorScheme() === 'dark';

  const [placeName, setPlaceName] = useState<string | null>(null);
  const [seed, setSeed] = useState(0);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const currentName = watch('name') || '';

  // Reverse geocode GPS coordinates to obtain neighborhood/city/street name
  useEffect(() => {
    let isMounted = true;
    async function resolveLocationName() {
      if (formData.latitude && formData.longitude) {
        const place = await fetchPlaceName(formData.latitude, formData.longitude);
        if (isMounted && place) {
          setPlaceName(place);
        }
      }
    }
    resolveLocationName();
    return () => {
      isMounted = false;
    };
  }, [formData.latitude, formData.longitude]);

  // Compute name suggestions based on all selections (location, game mode, clues, checkpoints)
  useEffect(() => {
    const list = generateHuntSuggestions(formData, placeName, seed);
    setSuggestions(list);

    // Auto-prefill the top suggested name if the form has no name yet
    const existingName = watch('name');
    if ((!existingName || !existingName.trim()) && list.length > 0) {
      setValue('name', list[0], { shouldValidate: true });
    }
  }, [placeName, seed, formData.game_type, formData.clue, formData.validationType, formData.checkpoints]);

  const handleSelectSuggestion = (suggestion: string) => {
    setValue('name', suggestion, { shouldValidate: true, shouldDirty: true });
  };

  const handleShuffle = () => {
    setSeed((prev) => prev + 1);
  };

  const difficulty = computeDifficulty(formData as ContestFormData);
  const diff = DIFFICULTY_META[difficulty];
  const gt = GAME_TYPE_META[formData.game_type || 'direct'] || GAME_TYPE_META.direct;
  const isCheckpoint = formData.game_type === 'checkpoint';
  const checkpoints: Checkpoint[] = formData.checkpoints || [];

  return (
    <View style={styles.container}>
      {/* Hero */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🏆</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Name & Review
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Choose a catchy name and confirm your hunt details before publishing
        </Text>
      </View>

      {/* Hunt Name Card with AI/Smart Suggestions */}
      <View style={[styles.nameCard, isDark ? styles.cardDark : styles.cardLight]}>
        <View style={styles.nameHeaderRow}>
          <View style={styles.nameHeaderLeft}>
            <Text style={styles.nameHeaderEmoji}>🏷️</Text>
            <Text style={[styles.nameHeaderTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Hunt Name <Text style={styles.required}>*</Text>
            </Text>
          </View>
          <Text style={[styles.charCount, isDark ? styles.textMuted : styles.textMutedLight]}>
            {currentName.length}/50
          </Text>
        </View>

        <Controller
          control={control}
          name="name"
          rules={{
            required: 'Hunt name is required',
            minLength: { value: 3, message: 'Hunt name must be at least 3 characters' },
            maxLength: { value: 50, message: 'Maximum 50 characters' },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, isDark ? styles.inputWrapperDark : styles.inputWrapperLight]}>
              <TextInput
                style={[styles.input, isDark ? styles.textWhite : styles.textBlack]}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                placeholder="e.g. Downtown Mystery Cache"
                placeholderTextColor={isDark ? '#555' : '#AAA'}
                maxLength={50}
              />
              {value ? (
                <TouchableOpacity onPress={() => onChange('')} style={styles.clearBtn} activeOpacity={0.7}>
                  <Ionicons name="close-circle" size={18} color={isDark ? '#777' : '#AAA'} />
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        />
        {errors.name && (
          <Text style={styles.error}>{(errors.name.message as string)}</Text>
        )}

        {/* Suggestions Header */}
        <View style={styles.suggestionsHeader}>
          <View style={styles.suggestionsTitleRow}>
            <Ionicons name="sparkles" size={15} color="#FF6B35" />
            <Text style={[styles.suggestionsTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Suggested Names
            </Text>
            {placeName && (
              <View style={[styles.geoBadge, isDark ? styles.geoBadgeDark : styles.geoBadgeLight]}>
                <Ionicons name="location" size={11} color="#FF6B35" />
                <Text style={styles.geoBadgeText} numberOfLines={1}>{placeName}</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.shuffleBtn, isDark ? styles.shuffleBtnDark : styles.shuffleBtnLight]}
            onPress={handleShuffle}
            activeOpacity={0.7}
          >
            <Ionicons name="shuffle" size={14} color="#FF6B35" />
            <Text style={styles.shuffleText}>Shuffle</Text>
          </TouchableOpacity>
        </View>

        {/* Suggestion Chips */}
        <View style={styles.chipsWrap}>
          {suggestions.map((suggestion, index) => {
            const isSelected = currentName.trim().toLowerCase() === suggestion.trim().toLowerCase();
            return (
              <TouchableOpacity
                key={`${suggestion}-${index}`}
                style={[
                  styles.suggestionChip,
                  isDark ? styles.chipDark : styles.chipLight,
                  isSelected && styles.suggestionChipActive,
                ]}
                onPress={() => handleSelectSuggestion(suggestion)}
                activeOpacity={0.7}
              >
                <Text style={styles.chipEmoji}>{isSelected ? '✓' : '💡'}</Text>
                <Text
                  style={[
                    styles.chipText,
                    isSelected ? styles.chipTextActive : (isDark ? styles.textWhite : styles.textBlack),
                  ]}
                  numberOfLines={1}
                >
                  {suggestion}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Review Card */}
      <View style={[styles.reviewCard, isDark ? styles.cardDark : styles.cardLight]}>
        {/* Treasure Photo */}
        {formData.treasurePhotoUri && (
          <View style={styles.photoContainer}>
            <Image source={{ uri: formData.treasurePhotoUri }} style={styles.treasurePhoto} resizeMode="cover" />
          </View>
        )}

        {/* Live Hunt Name Preview */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Hunt Name</Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]} numberOfLines={2}>
            {currentName || 'Untitled Hunt'}
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Game Type */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Game Type</Text>
          <View style={[styles.badge, { backgroundColor: gt.color + '1A', borderColor: gt.color + '44' }]}>
            <Text style={{ fontSize: 12 }}>{gt.emoji}</Text>
            <Text style={[styles.badgeText, { color: gt.color }]}>{gt.label}</Text>
          </View>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Auto-computed Difficulty */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Auto Difficulty
          </Text>
          <View style={[styles.badge, { backgroundColor: diff.color + '1A', borderColor: diff.color + '44' }]}>
            <Text style={{ fontSize: 12 }}>{diff.emoji}</Text>
            <Text style={[styles.badgeText, { color: diff.color }]}>{diff.label}</Text>
          </View>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Participants */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Max Players</Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
            {formData.maxParticipants} participants
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Starting Clue */}
        <View style={styles.rowVertical}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            {isCheckpoint ? 'Starting Clue' : 'Clue for Hunters'}
          </Text>
          <Text style={[styles.clueText, isDark ? styles.textWhite : styles.textBlack]}>
            "{formData.clue}"
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Checkpoint summary (checkpoint mode only) */}
        {isCheckpoint && checkpoints.length > 0 && (
          <View>
            <View style={styles.row}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
                Traversal
              </Text>
              <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
                {formData.checkpointOrder === 'any' ? '🔀 Free Roam' : '➡️ Sequential'}
              </Text>
            </View>
            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />
            <View style={styles.rowVertical}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight, { marginBottom: 10 }]}>
                Checkpoints ({checkpoints.length})
              </Text>
              {checkpoints.map((cp) => (
                <View key={cp.order} style={[styles.cpRow, isDark ? styles.cpRowDark : styles.cpRowLight]}>
                  <View style={styles.cpBadge}>
                    <Text style={styles.cpBadgeText}>{cp.order}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.cpTopRow}>
                      <Text style={[styles.cpLabel, isDark ? styles.textWhite : styles.textBlack]}>
                        {cp.label}
                      </Text>
                      <View style={[styles.verifyTag, cp.verificationType === 'ar' ? styles.verifyTagAr : styles.verifyTagAuto]}>
                        <Ionicons
                          name={cp.verificationType === 'ar' ? 'scan-outline' : 'radio-outline'}
                          size={10}
                          color={cp.verificationType === 'ar' ? '#2B78FF' : '#34C759'}
                        />
                        <Text style={[styles.verifyTagText, { color: cp.verificationType === 'ar' ? '#2B78FF' : '#34C759' }]}>
                          {cp.verificationType === 'ar' ? 'AR Scan' : 'Auto'}
                        </Text>
                      </View>
                    </View>
                    {cp.clue ? (
                      <Text style={[styles.cpCluePreview, isDark ? styles.textMuted : styles.textMutedLight]} numberOfLines={1}>
                        "{cp.clue}"
                      </Text>
                    ) : (
                      <Text style={styles.cpClueEmpty}>No clue set</Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />
          </View>
        )}

        {/* Proximity clue count (direct mode) */}
        {!isCheckpoint && formData.proximityClues && formData.proximityClues.length > 0 && (
          <View>
            <View style={styles.row}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Proximity Clues</Text>
              <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
                {formData.proximityClues.length} clue{formData.proximityClues.length > 1 ? 's' : ''} set
              </Text>
            </View>
            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />
          </View>
        )}

        {/* Verification method */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Treasure Verify</Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
            {formData.validationType === 'code' ? '🔑 Secret Code' : '🚀 AR Image Scan'}
          </Text>
        </View>

        {formData.validationType === 'code' && (
          <>
            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />
            <View style={styles.row}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Secret Code</Text>
              <View style={styles.codeBadge}>
                <Text style={styles.codeText}>{formData.secretCode}</Text>
              </View>
            </View>
          </>
        )}

        {formData.validationType === 'ar' && formData.arAnchorImageUri && (
          <>
            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />
            <View style={styles.rowVertical}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight, { marginBottom: 8 }]}>
                Scan Target Photo
              </Text>
              <View style={styles.arAnchorContainer}>
                <Image source={{ uri: formData.arAnchorImageUri }} style={styles.arAnchorImage} />
              </View>
            </View>
          </>
        )}
      </View>

      {/* Note */}
      <View style={[styles.noteBox, isDark ? styles.noteBoxDark : styles.noteBoxLight]}>
        <Text style={styles.noteEmoji}>📝</Text>
        <Text style={[styles.noteText, isDark ? styles.textMuted : styles.textMutedLight]}>
          {isCheckpoint
            ? `Players will navigate ${checkpoints.length} checkpoint${checkpoints.length > 1 ? 's' : ''} before reaching the treasure. Make sure all checkpoint locations are physically accessible!`
            : formData.validationType === 'code'
              ? 'Make sure your secret code is clearly written at the treasure location!'
              : 'Hunters must point their camera at the image target to verify the treasure spot!'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroSection: { alignItems: 'center', marginBottom: 20, paddingTop: 4 },
  heroEmoji: { fontSize: 44, marginBottom: 10 },
  heroTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  heroSub: { fontSize: 13, textAlign: 'center', lineHeight: 18, paddingHorizontal: 20 },
  // Name & Suggestions Card
  nameCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    marginBottom: 16,
    borderColor: '#FF6B3533',
  },
  nameHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nameHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameHeaderEmoji: {
    fontSize: 16,
  },
  nameHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  charCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  required: {
    color: '#FF3B30',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  inputWrapperDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  inputWrapperLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  clearBtn: {
    padding: 4,
    marginLeft: 6,
  },
  error: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 10,
  },
  suggestionsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  suggestionsTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  geoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 120,
  },
  geoBadgeDark: {
    backgroundColor: '#FF6B3514',
    borderColor: '#FF6B3533',
  },
  geoBadgeLight: {
    backgroundColor: '#FF6B3510',
    borderColor: '#FF6B352A',
  },
  geoBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FF6B35',
  },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  shuffleBtnDark: {
    backgroundColor: '#242424',
    borderColor: '#333333',
  },
  shuffleBtnLight: {
    backgroundColor: '#F0F0F0',
    borderColor: '#E2E2E2',
  },
  shuffleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF6B35',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    maxWidth: '100%',
  },
  chipDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#2E2E2E',
  },
  chipLight: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E8E8E8',
  },
  suggestionChipActive: {
    borderColor: '#FF6B35',
    backgroundColor: '#FF6B351F',
  },
  chipEmoji: {
    fontSize: 12,
    color: '#FF6B35',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FF6B35',
    fontWeight: '700',
  },
  // Main Review Card
  reviewCard: { borderRadius: 20, padding: 20, borderWidth: 1, marginBottom: 16 },
  cardDark: { backgroundColor: '#161616', borderColor: '#222222' },
  cardLight: {
    backgroundColor: '#FFFFFF', borderColor: '#E5E5E5',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  photoContainer: { borderRadius: 14, overflow: 'hidden', marginBottom: 16 },
  treasurePhoto: { width: '100%', height: 160, borderRadius: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  rowVertical: { paddingVertical: 6 },
  rowLabel: { fontSize: 13, fontWeight: '500' },
  rowValue: { fontSize: 14, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  separator: { height: 1, marginVertical: 10 },
  sepDark: { backgroundColor: '#222222' },
  sepLight: { backgroundColor: '#F0F0F0' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  clueText: { fontSize: 13, fontStyle: 'italic', lineHeight: 20, marginTop: 6 },
  codeBadge: { backgroundColor: '#FF6B351A', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#FF6B3533' },
  codeText: { color: '#FF6B35', fontWeight: 'bold', fontSize: 13, letterSpacing: 1 },
  arAnchorContainer: { height: 100, borderRadius: 10, overflow: 'hidden', marginTop: 4 },
  arAnchorImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  noteBox: { flexDirection: 'row', padding: 14, borderRadius: 14, gap: 10, alignItems: 'flex-start', marginBottom: 20 },
  noteBoxDark: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#222222' },
  noteBoxLight: { backgroundColor: '#F8F8F8', borderWidth: 1, borderColor: '#E5E5E5' },
  noteEmoji: { fontSize: 16, marginTop: 1 },
  noteText: { flex: 1, fontSize: 12, lineHeight: 18 },
  // Checkpoint list
  cpRow: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 10, padding: 10, marginBottom: 8, borderWidth: 1, gap: 10 },
  cpRowDark: { backgroundColor: '#1E1E1E', borderColor: '#2A2A2A' },
  cpRowLight: { backgroundColor: '#F5F5F5', borderColor: '#E8E8E8' },
  cpBadge: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' },
  cpBadgeText: { color: '#FFF', fontWeight: 'bold', fontSize: 11 },
  cpTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  cpLabel: { fontSize: 13, fontWeight: '600' },
  cpCluePreview: { fontSize: 11, fontStyle: 'italic' },
  cpClueEmpty: { fontSize: 11, color: '#FF9500', fontStyle: 'italic' },
  verifyTag: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  verifyTagAr: { borderColor: '#2B78FF33', backgroundColor: '#2B78FF0F' },
  verifyTagAuto: { borderColor: '#34C75933', backgroundColor: '#34C7590F' },
  verifyTagText: { fontSize: 9, fontWeight: 'bold' },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
