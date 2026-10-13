import React from 'react';
import { View, Text, StyleSheet, Image, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ContestFormData, Checkpoint, computeDifficulty } from '@/types/contest';

interface StepReviewProps {
  formData: Partial<ContestFormData> & {
    name: string;
    maxParticipants: number;
    clue: string;
    validationType: 'code' | 'ar';
    game_type: 'direct' | 'checkpoint';
  };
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

export function StepReview({ formData }: StepReviewProps) {
  const isDark = useColorScheme() === 'dark';

  const difficulty = computeDifficulty(formData as ContestFormData);
  const diff = DIFFICULTY_META[difficulty];
  const gt = GAME_TYPE_META[formData.game_type] || GAME_TYPE_META.direct;
  const isCheckpoint = formData.game_type === 'checkpoint';
  const checkpoints: Checkpoint[] = formData.checkpoints || [];

  return (
    <View style={styles.container}>
      {/* Hero */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🎉</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Ready to Publish!
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Review your hunt before going live
        </Text>
      </View>

      {/* Main Review Card */}
      <View style={[styles.reviewCard, isDark ? styles.cardDark : styles.cardLight]}>
        {/* Treasure Photo */}
        {formData.treasurePhotoUri && (
          <View style={styles.photoContainer}>
            <Image source={{ uri: formData.treasurePhotoUri }} style={styles.treasurePhoto} resizeMode="cover" />
          </View>
        )}

        {/* Hunt Name */}
        <View style={styles.row}>
          <Text style={[styles.rowLabel, isDark ? styles.textMuted : styles.textMutedLight]}>Hunt Name</Text>
          <Text style={[styles.rowValue, isDark ? styles.textWhite : styles.textBlack]} numberOfLines={2}>
            {formData.name}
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
  heroSection: { alignItems: 'center', marginBottom: 24, paddingTop: 8 },
  heroEmoji: { fontSize: 48, marginBottom: 12 },
  heroTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 6 },
  heroSub: { fontSize: 13, textAlign: 'center', lineHeight: 18, paddingHorizontal: 20 },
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
