import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';

interface DifficultyPickerProps {
  value: string;
  onChange: (value: string) => void;
}

const DIFFICULTIES = [
  { key: 'easy', label: 'Easy', emoji: '🟢', color: '#34C759' },
  { key: 'medium', label: 'Medium', emoji: '🟠', color: '#FF9500' },
  { key: 'hard', label: 'Hard', emoji: '🔴', color: '#FF3B30' },
];

export function DifficultyPicker({ value, onChange }: DifficultyPickerProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View style={styles.container}>
      {DIFFICULTIES.map((diff) => {
        const isSelected = value === diff.key;
        return (
          <TouchableOpacity
            key={diff.key}
            style={[
              styles.chip,
              isDark ? styles.chipDark : styles.chipLight,
              isSelected && { backgroundColor: diff.color + '22', borderColor: diff.color },
            ]}
            onPress={() => onChange(diff.key)}
            activeOpacity={0.7}
          >
            <Text style={styles.chipEmoji}>{diff.emoji}</Text>
            <Text
              style={[
                styles.chipLabel,
                { color: isSelected ? diff.color : (isDark ? '#AAAAAA' : '#666666') },
                isSelected && { fontWeight: 'bold' },
              ]}
            >
              {diff.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 6,
  },
  chipDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  chipLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
});
