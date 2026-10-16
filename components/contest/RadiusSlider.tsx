import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface RadiusSliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

const PRESETS = [100, 250, 500, 1000];

export function RadiusSlider({
  value = 500,
  onChange,
  min = 100,
  max = 1000,
  step = 50,
}: RadiusSliderProps) {
  const isDark = useColorScheme() === 'dark';
  const trackRef = useRef<View>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  const clampAndStep = (val: number) => {
    const stepped = Math.round(val / step) * step;
    return Math.max(min, Math.min(max, stepped));
  };

  const handleTouchAtPageX = (pageX: number) => {
    trackRef.current?.measure((_x, _y, width, _height, trackPageX) => {
      if (width > 0) {
        setTrackWidth(width);
        const touchX = pageX - trackPageX;
        const ratio = Math.max(0, Math.min(1, touchX / width));
        const raw = min + ratio * (max - min);
        onChange(clampAndStep(raw));
      }
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        handleTouchAtPageX(evt.nativeEvent.pageX);
      },
      onPanResponderMove: (evt) => {
        handleTouchAtPageX(evt.nativeEvent.pageX);
      },
    })
  ).current;

  // Fraction for progress bar (0 to 1)
  const progressRatio = Math.max(0, Math.min(1, (value - min) / (max - min)));

  const formatDistance = (dist: number) => {
    if (dist >= 1000) return `${(dist / 1000).toFixed(dist % 1000 === 0 ? 0 : 1)}km`;
    return `${dist}m`;
  };

  const getDifficultyLabel = (dist: number) => {
    if (dist <= 200) return '🎯 Focused & Easy to Find';
    if (dist <= 500) return '⚖️ Balanced Search Zone';
    return '🌲 Wide Area Challenge';
  };

  const handleStepChange = (delta: number) => {
    onChange(clampAndStep(value + delta));
  };

  return (
    <View style={styles.container}>
      {/* Top Header with Live Badge */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, isDark ? styles.textWhite : styles.textBlack]}>
            Search Area Radius
          </Text>
          <Text style={[styles.sublabel, isDark ? styles.textMuted : styles.textMutedLight]}>
            {getDifficultyLabel(value)}
          </Text>
        </View>

        <View style={styles.valueBadge}>
          <Text style={styles.valueText}>{formatDistance(value)}</Text>
        </View>
      </View>

      {/* Slider Interactive Area */}
      <View style={styles.sliderControlRow}>
        {/* Step Down Button */}
        <TouchableOpacity
          style={[styles.stepBtn, isDark ? styles.stepBtnDark : styles.stepBtnLight]}
          onPress={() => handleStepChange(-step)}
          disabled={value <= min}
          activeOpacity={0.7}
        >
          <Ionicons
            name="remove"
            size={18}
            color={value <= min ? (isDark ? '#444' : '#CCC') : '#FF6B35'}
          />
        </TouchableOpacity>

        {/* Track and Thumb */}
        <View
          ref={trackRef}
          style={styles.trackContainer}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          {...panResponder.panHandlers}
        >
          {/* Background Track */}
          <View style={[styles.trackBg, isDark ? styles.trackBgDark : styles.trackBgLight]} />

          {/* Active Fill Track */}
          <View style={[styles.trackFill, { width: `${progressRatio * 100}%` }]} />

          {/* Thumb */}
          {trackWidth > 0 && (
            <View
              style={[
                styles.thumb,
                { left: Math.max(0, Math.min(trackWidth - 26, progressRatio * trackWidth - 13)) },
              ]}
            >
              <View style={styles.thumbCenter} />
            </View>
          )}
        </View>

        {/* Step Up Button */}
        <TouchableOpacity
          style={[styles.stepBtn, isDark ? styles.stepBtnDark : styles.stepBtnLight]}
          onPress={() => handleStepChange(step)}
          disabled={value >= max}
          activeOpacity={0.7}
        >
          <Ionicons
            name="add"
            size={18}
            color={value >= max ? (isDark ? '#444' : '#CCC') : '#FF6B35'}
          />
        </TouchableOpacity>
      </View>

      {/* Min / Max Labels */}
      <View style={styles.rangeLabelsRow}>
        <Text style={[styles.rangeLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
          100m (Min)
        </Text>
        <Text style={[styles.rangeLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
          500m
        </Text>
        <Text style={[styles.rangeLabel, isDark ? styles.textMuted : styles.textMutedLight]}>
          1km (Max)
        </Text>
      </View>

      {/* Quick Presets */}
      <View style={styles.presetsRow}>
        {PRESETS.map((p) => {
          const isSelected = value === p;
          return (
            <TouchableOpacity
              key={p}
              style={[
                styles.presetChip,
                isDark ? styles.presetDark : styles.presetLight,
                isSelected && styles.presetChipSelected,
              ]}
              onPress={() => onChange(p)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.presetText,
                  isSelected
                    ? styles.presetTextSelected
                    : (isDark ? styles.textMuted : styles.textMutedLight),
                ]}
              >
                {formatDistance(p)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  sublabel: {
    fontSize: 11,
    marginTop: 2,
  },
  valueBadge: {
    backgroundColor: '#FF6B3518',
    borderColor: '#FF6B3533',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  valueText: {
    color: '#FF6B35',
    fontWeight: '800',
    fontSize: 14,
  },
  sliderControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  stepBtnLight: {
    backgroundColor: '#F0F0F0',
    borderColor: '#E0E0E0',
  },
  trackContainer: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 8,
    borderRadius: 4,
    width: '100%',
  },
  trackBgDark: {
    backgroundColor: '#2A2A2A',
  },
  trackBgLight: {
    backgroundColor: '#E5E5E5',
  },
  trackFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B35',
    position: 'absolute',
    left: 0,
  },
  thumb: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  thumbCenter: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B35',
  },
  rangeLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 48,
    marginTop: 2,
    marginBottom: 10,
  },
  rangeLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  presetChip: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#2A2A2A',
  },
  presetLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E5E5E5',
  },
  presetChipSelected: {
    borderColor: '#FF6B35',
    backgroundColor: '#FF6B3514',
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  presetTextSelected: {
    color: '#FF6B35',
    fontWeight: '800',
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
