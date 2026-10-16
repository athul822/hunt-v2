import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  Switch,
  Alert,
  PanResponder,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import MapView, { Marker, Circle } from 'react-native-maps';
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

  const proximityClues = watch('proximityClues') || [];
  const [isProximityEnabled, setIsProximityEnabled] = useState(
    Boolean(proximityClues && proximityClues.length > 0)
  );

  const latitude = watch('latitude') || 37.78825;
  const longitude = watch('longitude') || -122.4324;
  const searchLatitude = watch('searchLatitude') || latitude;
  const searchLongitude = watch('searchLongitude') || longitude;
  const searchRadius = watch('radius') || 500;

  // Clue distance slider state (clamped to searchRadius)
  const minDistance = 10;
  const maxDistance = Math.max(50, searchRadius);
  const distanceStep = searchRadius >= 500 ? 25 : 10;
  const defaultDistance = Math.min(maxDistance, Math.max(minDistance, Math.round((searchRadius * 0.3) / 10) * 10));

  const [selectedDistance, setSelectedDistance] = useState(defaultDistance);
  const [newClueText, setNewClueText] = useState('');

  const mapRef = useRef<MapView>(null);
  const clueValue = watch('clue') || '';
  const clueLength = clueValue.trim().length;
  const isMinLengthMet = clueLength >= 10;

  const handleToggleProximity = (value: boolean) => {
    if (!value && proximityClues.length > 0) {
      Alert.alert(
        'Disable Proximity Clues?',
        'Turning this off will remove your saved proximity clues.',
        [
          { text: 'Keep Enabled', style: 'cancel' },
          {
            text: 'Disable & Clear',
            style: 'destructive',
            onPress: () => {
              setIsProximityEnabled(false);
              setValue('proximityClues', [], { shouldDirty: true });
            },
          },
        ]
      );
    } else {
      setIsProximityEnabled(value);
    }
  };

  const handleAddProximityClue = () => {
    if (!newClueText.trim()) {
      Alert.alert('Missing Clue Text', 'Please enter a clue hint message before adding.');
      return;
    }
    const updated = [...proximityClues, { distance: selectedDistance, clue: newClueText.trim() }];
    updated.sort((a, b) => b.distance - a.distance);
    setValue('proximityClues', updated, { shouldDirty: true });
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

      {/* Main Starting Clue Text */}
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

      {/* Distance-Locked Proximity Clues Section with Switch Toggle */}
      <View style={[styles.proximitySectionCard, isDark ? styles.cardDark : styles.cardLight]}>
        <View style={styles.proximityHeaderRow}>
          <View style={styles.proximityHeaderLeft}>
            <Text style={styles.proximityIcon}>🎯</Text>
            <View>
              <Text style={[styles.proximityTitle, isDark ? styles.textWhite : styles.textBlack]}>
                Distance-Based Clues
              </Text>
              <Text style={[styles.proximitySub, isDark ? styles.textMuted : styles.textMutedLight]}>
                Progressive hints unlocking as seekers get closer
              </Text>
            </View>
          </View>

          <Switch
            value={isProximityEnabled}
            onValueChange={handleToggleProximity}
            trackColor={{ false: isDark ? '#333333' : '#E0E0E0', true: '#FF6B35' }}
            thumbColor="#FFFFFF"
          />
        </View>

        {isProximityEnabled && (
          <View style={styles.proximityContent}>
            <View style={styles.divider} />

            {/* Interactive Map View */}
            <Text style={[styles.subSectionTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Search Zone & Clue Unlock Ring
            </Text>
            <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
              The bright orange ring marks where this clue will unlock.
            </Text>

            <View style={[styles.mapWrapper, isDark ? styles.mapBorderDark : styles.mapBorderLight]}>
              <MapView
                ref={mapRef}
                style={styles.map}
                initialRegion={{
                  latitude,
                  longitude,
                  latitudeDelta: 0.012,
                  longitudeDelta: 0.012,
                }}
                userInterfaceStyle={isDark ? 'dark' : 'light'}
                scrollEnabled={true}
                zoomEnabled={true}
              >
                {/* Search Boundary Circle */}
                <Circle
                  center={{ latitude: searchLatitude, longitude: searchLongitude }}
                  radius={searchRadius}
                  strokeColor="rgba(255, 107, 53, 0.45)"
                  fillColor="rgba(255, 107, 53, 0.06)"
                  strokeWidth={1.5}
                />

                {/* Existing Saved Clues Circles */}
                {proximityClues.map((item: any, idx: number) => (
                  <Circle
                    key={idx}
                    center={{ latitude, longitude }}
                    radius={item.distance}
                    strokeColor="rgba(52, 199, 89, 0.7)"
                    fillColor="rgba(52, 199, 89, 0.08)"
                    strokeWidth={1.5}
                  />
                ))}

                {/* Active Slider Distance Circle (Live Preview) */}
                <Circle
                  center={{ latitude, longitude }}
                  radius={selectedDistance}
                  strokeColor="#FF6B35"
                  fillColor="rgba(255, 107, 53, 0.22)"
                  strokeWidth={2.5}
                />

                {/* Treasure Marker */}
                <Marker coordinate={{ latitude, longitude }} title="Treasure Spot">
                  <View style={styles.markerPin}>
                    <Ionicons name="gift" size={16} color="#FFFFFF" />
                  </View>
                </Marker>

                {/* Search Area Center Marker */}
                {(searchLatitude !== latitude || searchLongitude !== longitude) && (
                  <Marker coordinate={{ latitude: searchLatitude, longitude: searchLongitude }} title="Search Center">
                    <View style={[styles.markerPin, styles.searchCenterPin]}>
                      <Ionicons name="search" size={16} color="#FFFFFF" />
                    </View>
                  </Marker>
                )}
              </MapView>

              {/* Map Floating Legend */}
              <View style={[styles.mapLegend, isDark ? styles.legendDark : styles.legendLight]}>
                <View style={styles.legendDotActive} />
                <Text style={[styles.legendText, isDark ? styles.textWhite : styles.textBlack]}>
                  Unlocks at {selectedDistance}m from treasure
                </Text>
              </View>
            </View>

            {/* Distance Slider Under Map */}
            <ProximityDistanceSlider
              value={selectedDistance}
              onChange={setSelectedDistance}
              min={minDistance}
              max={maxDistance}
              step={distanceStep}
              isDark={isDark}
            />

            {/* Clue Text Input */}
            <View style={styles.addClueBox}>
              <Text style={[styles.addClueLabel, isDark ? styles.textWhite : styles.textBlack]}>
                Clue Message for {selectedDistance}m
              </Text>
              <TextInput
                style={[styles.addClueInput, isDark ? styles.inputDark : styles.inputLight]}
                placeholder="e.g. Check under the loose red brick on the east wall..."
                placeholderTextColor={isDark ? '#555' : '#AAA'}
                value={newClueText}
                onChangeText={setNewClueText}
                multiline
                numberOfLines={2}
              />
              <TouchableOpacity
                style={styles.addClueBtn}
                onPress={handleAddProximityClue}
                activeOpacity={0.8}
              >
                <Ionicons name="add-circle" size={18} color="#FFFFFF" />
                <Text style={styles.addClueBtnText}>
                  Add Proximity Clue ({selectedDistance}m)
                </Text>
              </TouchableOpacity>
            </View>

            {/* List of Configured Proximity Clues */}
            {proximityClues.length > 0 && (
              <View style={styles.cluesListSection}>
                <Text style={[styles.savedCluesTitle, isDark ? styles.textWhite : styles.textBlack]}>
                  Configured Proximity Clues ({proximityClues.length})
                </Text>
                {proximityClues.map((item: any, idx: number) => (
                  <View key={idx} style={[styles.clueCard, isDark ? styles.clueCardDark : styles.clueCardLight]}>
                    <View style={styles.clueCardInfo}>
                      <View style={styles.distanceTag}>
                        <Ionicons name="radio-outline" size={12} color="#FF6B35" />
                        <Text style={styles.distanceTagText}>Unlocks at {item.distance}m</Text>
                      </View>
                      <Text style={[styles.clueCardText, isDark ? styles.textWhite : styles.textBlack]}>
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
          </View>
        )}
      </View>
    </View>
  );
}

/** Distance Slider sub-component */
function ProximityDistanceSlider({
  value,
  onChange,
  min,
  max,
  step,
  isDark,
}: {
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step: number;
  isDark: boolean;
}) {
  const trackRef = useRef<View>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  const clamp = (val: number) => {
    const stepped = Math.round(val / step) * step;
    return Math.max(min, Math.min(max, stepped));
  };

  const handleTouch = (pageX: number) => {
    trackRef.current?.measure((_x, _y, width, _h, trackPageX) => {
      if (width > 0) {
        setTrackWidth(width);
        const touchX = pageX - trackPageX;
        const ratio = Math.max(0, Math.min(1, touchX / width));
        const raw = min + ratio * (max - min);
        onChange(clamp(raw));
      }
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => handleTouch(evt.nativeEvent.pageX),
      onPanResponderMove: (evt) => handleTouch(evt.nativeEvent.pageX),
    })
  ).current;

  const progress = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const presets = [25, 50, 100, 200, 300, 500].filter((p) => p <= max && p >= min);

  return (
    <View style={styles.sliderContainer}>
      <View style={styles.sliderHeaderRow}>
        <Text style={[styles.sliderLabel, isDark ? styles.textWhite : styles.textBlack]}>
          Unlock Distance
        </Text>
        <View style={styles.sliderBadge}>
          <Text style={styles.sliderBadgeText}>{value}m</Text>
        </View>
      </View>

      <View style={styles.sliderControls}>
        <TouchableOpacity
          style={[styles.stepperBtn, isDark ? styles.stepperDark : styles.stepperLight]}
          onPress={() => onChange(clamp(value - step))}
          disabled={value <= min}
          activeOpacity={0.7}
        >
          <Ionicons name="remove" size={16} color={value <= min ? (isDark ? '#444' : '#CCC') : '#FF6B35'} />
        </TouchableOpacity>

        <View
          ref={trackRef}
          style={styles.sliderTrackWrapper}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          {...panResponder.panHandlers}
        >
          <View style={[styles.sliderTrackBg, isDark ? styles.trackBgDark : styles.trackBgLight]} />
          <View style={[styles.sliderTrackFill, { width: `${progress * 100}%` }]} />
          {trackWidth > 0 && (
            <View
              style={[
                styles.sliderThumb,
                { left: Math.max(0, Math.min(trackWidth - 24, progress * trackWidth - 12)) },
              ]}
            >
              <View style={styles.sliderThumbDot} />
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.stepperBtn, isDark ? styles.stepperDark : styles.stepperLight]}
          onPress={() => onChange(clamp(value + step))}
          disabled={value >= max}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={16} color={value >= max ? (isDark ? '#444' : '#CCC') : '#FF6B35'} />
        </TouchableOpacity>
      </View>

      <View style={styles.sliderRangeRow}>
        <Text style={[styles.sliderRangeText, isDark ? styles.textMuted : styles.textMutedLight]}>{min}m</Text>
        <Text style={[styles.sliderRangeText, isDark ? styles.textMuted : styles.textMutedLight]}>
          {Math.round((min + max) / 2)}m
        </Text>
        <Text style={[styles.sliderRangeText, isDark ? styles.textMuted : styles.textMutedLight]}>
          {max}m (Search Edge)
        </Text>
      </View>

      {presets.length > 0 && (
        <View style={styles.presetsRow}>
          {presets.map((p) => {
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
                    styles.presetChipText,
                    isSelected ? styles.presetTextSelected : (isDark ? styles.textMuted : styles.textMutedLight),
                  ]}
                >
                  {p}m
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 4,
  },
  heroEmoji: {
    fontSize: 44,
    marginBottom: 10,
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
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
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
  textArea: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 15,
    lineHeight: 22,
  },
  textAreaTyping: {
    borderColor: '#FF950066',
  },
  textAreaValid: {
    borderColor: '#34C75966',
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
  error: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  // Proximity Section Card
  proximitySectionCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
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
  proximityHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  proximityHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 12,
  },
  proximityIcon: {
    fontSize: 22,
  },
  proximityTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  proximitySub: {
    fontSize: 11,
    marginTop: 2,
  },
  proximityContent: {
    marginTop: 14,
  },
  divider: {
    height: 1,
    backgroundColor: '#FF6B3520',
    marginBottom: 14,
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  mapWrapper: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    marginBottom: 14,
    position: 'relative',
  },
  mapBorderDark: {
    borderColor: '#333333',
  },
  mapBorderLight: {
    borderColor: '#E0E0E0',
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  markerPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 3,
  },
  searchCenterPin: {
    backgroundColor: '#007AFF',
  },
  mapLegend: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  legendDark: {
    backgroundColor: 'rgba(20,20,20,0.85)',
    borderColor: '#333',
  },
  legendLight: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderColor: '#E0E0E0',
  },
  legendDotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF6B35',
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
  },
  // Slider Styles
  sliderContainer: {
    marginBottom: 16,
  },
  sliderHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sliderLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  sliderBadge: {
    backgroundColor: '#FF6B3518',
    borderColor: '#FF6B3533',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sliderBadgeText: {
    color: '#FF6B35',
    fontWeight: '800',
    fontSize: 13,
  },
  sliderControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  stepperLight: {
    backgroundColor: '#F0F0F0',
    borderColor: '#E0E0E0',
  },
  sliderTrackWrapper: {
    flex: 1,
    height: 32,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrackBg: {
    height: 6,
    borderRadius: 3,
    width: '100%',
  },
  trackBgDark: {
    backgroundColor: '#2A2A2A',
  },
  trackBgLight: {
    backgroundColor: '#E5E5E5',
  },
  sliderTrackFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF6B35',
    position: 'absolute',
    left: 0,
  },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  sliderThumbDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B35',
  },
  sliderRangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 42,
    marginTop: 2,
  },
  sliderRangeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  presetChip: {
    flex: 1,
    height: 30,
    borderRadius: 8,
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
    backgroundColor: '#FF6B3518',
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  presetTextSelected: {
    color: '#FF6B35',
    fontWeight: '800',
  },
  // Add Clue Input Box
  addClueBox: {
    gap: 8,
    marginBottom: 16,
  },
  addClueLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  addClueInput: {
    minHeight: 56,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  addClueBtn: {
    backgroundColor: '#FF6B35',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
  },
  addClueBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  // Saved Clues List
  cluesListSection: {
    gap: 8,
    marginTop: 4,
  },
  savedCluesTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  clueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  clueCardDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#2E2E2E',
  },
  clueCardLight: {
    backgroundColor: '#F9F9F9',
    borderColor: '#E8E8E8',
  },
  clueCardInfo: {
    flex: 1,
  },
  distanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  distanceTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF6B35',
  },
  clueCardText: {
    fontSize: 12,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  deleteClueBtn: {
    padding: 6,
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
