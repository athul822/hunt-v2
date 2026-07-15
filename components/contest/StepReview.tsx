import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  useColorScheme,
} from 'react-native';

interface StepReviewProps {
  formData: {
    name: string;
    difficulty: string;
    maxParticipants: number;
    clue: string;
    validationType: 'code' | 'ar';
    secretCode?: string;
    arAnchorImageUri?: string;
    arText?: string;
    treasurePhotoUri?: string;
    proximityClues?: { distance: number; clue: string }[];
  };
}

const DIFFICULTY_MAP: Record<string, { label: string; emoji: string; color: string }> = {
  easy: { label: 'Easy', emoji: '🟢', color: '#34C759' },
  medium: { label: 'Medium', emoji: '🟠', color: '#FF9500' },
  hard: { label: 'Hard', emoji: '🔴', color: '#FF3B30' },
};

export function StepReview({ formData }: StepReviewProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const diff = DIFFICULTY_MAP[formData.difficulty] || DIFFICULTY_MAP.medium;

  return (
    <View style={styles.container}>
      {/* Hero */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🎉</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Ready to Publish!
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Review your treasure hunt details before going live
        </Text>
      </View>

      {/* Review Card */}
      <View style={[styles.reviewCard, isDark ? styles.cardDark : styles.cardLight]}>
        {/* Treasure Photo */}
        {formData.treasurePhotoUri && (
          <View style={styles.photoContainer}>
            <Image
              source={{ uri: formData.treasurePhotoUri }}
              style={styles.treasurePhoto}
              resizeMode="cover"
            />
          </View>
        )}

        {/* Hunt Name */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Hunt Name
          </Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]} numberOfLines={2}>
            {formData.name}
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Difficulty */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Difficulty
          </Text>
          <View style={[styles.diffBadge, { backgroundColor: diff.color + '1A', borderColor: diff.color + '44' }]}>
            <Text style={{ fontSize: 12 }}>{diff.emoji}</Text>
            <Text style={[styles.diffText, { color: diff.color }]}>{diff.label}</Text>
          </View>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Participants */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Max Players
          </Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
            {formData.maxParticipants} participants
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Clue */}
        <View style={styles.rowVertical}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Clue for Hunters
          </Text>
          <Text style={[styles.clueText, isDark ? styles.textWhite : styles.textBlack]}>
            "{formData.clue}"
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Proximity Clues count */}
        {formData.proximityClues && formData.proximityClues.length > 0 && (
          <View>
            <View style={styles.row}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
                Proximity Clues
              </Text>
              <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
                {formData.proximityClues.length} clue{formData.proximityClues.length > 1 ? 's' : ''} set
              </Text>
            </View>
            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />
          </View>
        )}

        {/* Validation Method Row */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Verification
          </Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]}>
            {formData.validationType === 'code' ? '🔑 Secret Code' : '🚀 Image Scan'}
          </Text>
        </View>

        <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

        {/* Validation Details */}
        {formData.validationType === 'code' ? (
          <View style={styles.row}>
            <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
              Secret Code
            </Text>
            <View style={styles.codeBadge}>
              <Text style={styles.codeText}>{formData.secretCode}</Text>
            </View>
          </View>
        ) : (
          <View>
            <View style={styles.rowVertical}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight, { marginBottom: 8 }]}>
                Scan Target Photo
              </Text>
              {formData.arAnchorImageUri ? (
                <View style={styles.arAnchorReviewContainer}>
                  <Image source={{ uri: formData.arAnchorImageUri }} style={styles.arAnchorReviewImage} />
                </View>
              ) : (
                <Text style={[styles.clueText, { color: '#FF3B30' }]}>No Target Photo Selected</Text>
              )}
            </View>

            <View style={[styles.separator, isDark ? styles.sepDark : styles.sepLight]} />

            <View style={styles.rowVertical}>
              <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
                Overlay Success Message
              </Text>
              <Text style={[styles.clueText, isDark ? styles.textWhite : styles.textBlack]}>
                "{formData.arText}"
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Note */}
      <View style={[styles.noteBox, isDark ? styles.noteBoxDark : styles.noteBoxLight]}>
        <Text style={styles.noteEmoji}>📝</Text>
        <Text style={[styles.noteText, isDark ? styles.textMuted : styles.textMutedLight]}>
          {formData.validationType === 'code'
            ? 'Once published, your hunt will go live. Make sure your secret code is clearly written at the treasure location!'
            : 'Once published, hunters will need to point their camera at the image target to trigger the success message and finish the hunt!'}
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
    paddingHorizontal: 20,
  },
  reviewCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  cardDark: {
    backgroundColor: '#161616',
    borderColor: '#222222',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  photoContainer: {
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
  },
  treasurePhoto: {
    width: '100%',
    height: 160,
    borderRadius: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  rowVertical: {
    paddingVertical: 6,
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
    maxWidth: '60%',
    textAlign: 'right',
  },
  separator: {
    height: 1,
    marginVertical: 10,
  },
  sepDark: {
    backgroundColor: '#222222',
  },
  sepLight: {
    backgroundColor: '#F0F0F0',
  },
  diffBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  diffText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  clueText: {
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
    marginTop: 6,
  },
  codeBadge: {
    backgroundColor: '#FF6B351A',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF6B3533',
  },
  codeText: {
    color: '#FF6B35',
    fontWeight: 'bold',
    fontSize: 13,
    letterSpacing: 1,
  },
  arAnchorReviewContainer: {
    height: 100,
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 4,
  },
  arAnchorReviewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  noteBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    gap: 10,
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  noteBoxDark: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#222222',
  },
  noteBoxLight: {
    backgroundColor: '#F8F8F8',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  noteEmoji: {
    fontSize: 16,
    marginTop: 1,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
