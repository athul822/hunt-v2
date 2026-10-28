import React from 'react';
import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DifficultyLevel, DIFFICULTY_CONFIG } from '@/types/contest';

interface DifficultyBadgeProps {
  difficulty?: DifficultyLevel;
  disabled?: boolean;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export function DifficultyBadge({
  difficulty = 'easy',
  disabled = false,
  size = 'sm',
  showLabel = true,
}: DifficultyBadgeProps) {
  const isDark = useColorScheme() === 'dark';
  const config = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.easy;
  const starCount = disabled ? 0 : config.stars;
  const activeColor = disabled
    ? (isDark ? '#777777' : '#999999')
    : config.color;

  const starSize = size === 'sm' ? 12 : 14;

  return (
    <View
      style={[
        styles.badge,
        size === 'sm' ? styles.badgeSm : styles.badgeMd,
        disabled
          ? (isDark ? styles.disabledDark : styles.disabledLight)
          : {
              backgroundColor: isDark ? `${config.color}22` : `${config.color}15`,
              borderColor: isDark ? `${config.color}55` : `${config.color}40`,
            },
      ]}
    >
      <View style={styles.starsRow}>
        {[1, 2, 3].map((starIndex) => {
          const isFilled = starIndex <= starCount;
          return (
            <Ionicons
              key={starIndex}
              name={isFilled ? 'star' : 'star-outline'}
              size={starSize}
              color={
                isFilled
                  ? activeColor
                  : isDark
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(0, 0, 0, 0.22)'
              }
              style={styles.starIcon}
            />
          );
        })}
      </View>
      {showLabel && (
        <Text
          style={[
            styles.label,
            size === 'sm' ? styles.labelSm : styles.labelMd,
            { color: activeColor },
          ]}
        >
          {disabled ? '—' : config.label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1.5,
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 5,
  },
  badgeMd: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 7,
  },
  disabledDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  disabledLight: {
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
    borderColor: 'rgba(0, 0, 0, 0.10)',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5,
  },
  starIcon: {
    marginHorizontal: 0.5,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  labelSm: {
    fontSize: 11,
  },
  labelMd: {
    fontSize: 13,
  },
});
