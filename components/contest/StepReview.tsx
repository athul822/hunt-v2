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
    secretCode: string;
    treasurePhotoUri?: string;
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

        {/* Secret Code */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            Secret Code
          </Text>
          <View style={styles.codeBadge}>
            <Text style={styles.codeText}>{formData.secretCode}</Text>
          </View>
        </View>
      </View>

      {/* Note */}
      <View style={[styles.noteBox, isDark ? styles.noteBoxDark : styles.noteBoxLight]}>
        <Text style={styles.noteEmoji}>📝</Text>
        <Text style={[styles.noteText, isDark ? styles.textMuted : styles.textMutedLight]}>
          Once published, your hunt will be visible to all nearby explorers. 
          Make sure your secret code is written at the treasure location!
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
  noteBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    gap: 10,
    alignItems: 'flex-start',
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
