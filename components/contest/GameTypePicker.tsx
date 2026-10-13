import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface GameTypePickerProps {
  value: 'direct' | 'checkpoint';
  onChange: (value: 'direct' | 'checkpoint') => void;
}

const GAME_TYPES = [
  {
    key: 'direct' as const,
    emoji: '🏴‍☠️',
    title: 'Direct Hunt',
    tagline: 'Chase a single hidden treasure',
    features: ['Proximity temperature tracker', 'Unlock clues on entry', 'Code or AR verification'],
    accentColor: '#FF6B35',
  },
  {
    key: 'checkpoint' as const,
    emoji: '🗺️',
    title: 'Checkpoint Hunt',
    tagline: 'Follow a trail of checkpoints',
    features: ['Multiple geo-tagged waypoints', 'Auto or AR unlock per stop', 'Sequential or free roam'],
    accentColor: '#34C759',
  },
];

export function GameTypePicker({ value, onChange }: GameTypePickerProps) {
  const isDark = useColorScheme() === 'dark';

  return (
    <View style={styles.container}>
      {GAME_TYPES.map((gt) => {
        const isSelected = value === gt.key;
        return (
          <TouchableOpacity
            key={gt.key}
            style={[
              styles.card,
              isDark ? styles.cardDark : styles.cardLight,
              isSelected && { borderColor: gt.accentColor, borderWidth: 2 },
            ]}
            onPress={() => onChange(gt.key)}
            activeOpacity={0.75}
          >
            {/* Selection indicator */}
            <View style={[
              styles.radioRing,
              isSelected ? { borderColor: gt.accentColor } : (isDark ? styles.radioRingDark : styles.radioRingLight),
            ]}>
              {isSelected && <View style={[styles.radioDot, { backgroundColor: gt.accentColor }]} />}
            </View>

            <Text style={styles.emoji}>{gt.emoji}</Text>
            <Text style={[styles.title, isDark ? styles.textWhite : styles.textBlack]}>
              {gt.title}
            </Text>
            <Text style={[styles.tagline, isDark ? styles.textMuted : styles.textMutedLight]}>
              {gt.tagline}
            </Text>

            <View style={styles.featureList}>
              {gt.features.map((f) => (
                <View key={f} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={13} color={gt.accentColor} style={{ marginTop: 1 }} />
                  <Text style={[styles.featureText, isDark ? styles.textMuted : styles.textMutedLight]}>
                    {f}
                  </Text>
                </View>
              ))}
            </View>

            {isSelected && (
              <View style={[styles.selectedBadge, { backgroundColor: gt.accentColor }]}>
                <Text style={styles.selectedBadgeText}>Selected</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    position: 'relative',
    paddingTop: 20,
    paddingBottom: 18,
  },
  cardDark: {
    backgroundColor: '#1A1A1A',
    borderColor: '#2A2A2A',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  radioRing: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioRingDark: { borderColor: '#444' },
  radioRingLight: { borderColor: '#CCC' },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  emoji: { fontSize: 32, marginBottom: 8 },
  title: { fontSize: 15, fontWeight: 'bold', marginBottom: 4, textAlign: 'center' },
  tagline: { fontSize: 11, textAlign: 'center', lineHeight: 15, marginBottom: 12 },
  featureList: { width: '100%', gap: 6 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  featureText: { fontSize: 11, flex: 1, lineHeight: 16 },
  selectedBadge: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  selectedBadgeText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
