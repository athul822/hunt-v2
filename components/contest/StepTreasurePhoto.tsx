import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  useColorScheme,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { FieldErrors } from 'react-hook-form';
import { ContestFormData } from '@/types/contest';

interface StepTreasurePhotoProps {
  setValue: (name: keyof ContestFormData, value: any, options?: any) => void;
  watch: (name?: keyof ContestFormData) => any;
  errors: FieldErrors<ContestFormData>;
}

export function StepTreasurePhoto({ setValue, watch, errors }: StepTreasurePhotoProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [isLaunchingCamera, setIsLaunchingCamera] = useState(false);

  const treasurePhotoUri = watch('treasurePhotoUri');
  const latitude = watch('latitude');
  const longitude = watch('longitude');

  const handleTakePhoto = async () => {
    try {
      setIsLaunchingCamera(true);
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'Camera access is required to take a live photo of the treasure spot.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setValue('treasurePhotoUri', result.assets[0].uri, { shouldValidate: true, shouldDirty: true });
        setValue('treasurePhotoBase64', result.assets[0].base64 || undefined, { shouldDirty: true });
      }
    } catch (err) {
      console.error('Camera launch error:', err);
      Alert.alert('Camera Error', 'Could not access the camera. Please try again.');
    } finally {
      setIsLaunchingCamera(false);
    }
  };

  const handleRemovePhoto = () => {
    setValue('treasurePhotoUri', undefined, { shouldValidate: true, shouldDirty: true });
    setValue('treasurePhotoBase64', undefined, { shouldDirty: true });
  };

  return (
    <View style={styles.container}>
      {/* Hero Header */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>📸</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Treasure Spot Photo
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Take a live photo of the physical spot where your treasure is hidden
        </Text>
      </View>

      {/* GPS Location Confirmation Badge */}
      {latitude && longitude ? (
        <View style={[styles.gpsBadge, isDark ? styles.gpsBadgeDark : styles.gpsBadgeLight]}>
          <Ionicons name="location" size={15} color="#FF6B35" />
          <Text style={[styles.gpsBadgeText, isDark ? styles.textWhite : styles.textBlack]}>
            Locked Coordinates: {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </Text>
        </View>
      ) : null}

      {/* Main Photo Card */}
      <View style={[styles.photoCard, isDark ? styles.cardDark : styles.cardLight]}>
        {treasurePhotoUri ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: treasurePhotoUri }} style={styles.photoPreview} />

            {/* Verified Live Badge */}
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={14} color="#34C759" />
              <Text style={styles.verifiedText}>Live Capture Verified</Text>
            </View>

            {/* Top Right Remove Button */}
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={handleRemovePhoto}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Retake Button Overlay */}
            <TouchableOpacity
              style={styles.retakeBtn}
              onPress={handleTakePhoto}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-reverse" size={16} color="#FFFFFF" />
              <Text style={styles.retakeText}>Retake Photo</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.cameraActionBox, isDark ? styles.cameraBoxDark : styles.cameraBoxLight]}
            onPress={handleTakePhoto}
            activeOpacity={0.7}
            disabled={isLaunchingCamera}
          >
            {isLaunchingCamera ? (
              <ActivityIndicator size="large" color="#FF6B35" />
            ) : (
              <>
                <View style={styles.cameraIconCircle}>
                  <Ionicons name="camera" size={32} color="#FFFFFF" />
                </View>
                <Text style={[styles.cameraActionTitle, isDark ? styles.textWhite : styles.textBlack]}>
                  Launch Camera
                </Text>
                <Text style={[styles.cameraActionSub, isDark ? styles.textMuted : styles.textMutedLight]}>
                  Tap to capture the hiding spot
                </Text>
                <View style={styles.liveOnlyPill}>
                  <Ionicons name="shield-checkmark" size={12} color="#FF6B35" />
                  <Text style={styles.liveOnlyText}>Live Camera Only • No Gallery</Text>
                </View>
              </>
            )}
          </TouchableOpacity>
        )}

        {errors.treasurePhotoUri && (
          <Text style={styles.errorText}>
            A live treasure photo is required before proceeding.
          </Text>
        )}
      </View>

      {/* Best Practices & Photo Tips Card */}
      <View style={[styles.tipsCard, isDark ? styles.tipsCardDark : styles.tipsCardLight]}>
        <View style={styles.tipsHeaderRow}>
          <Text style={styles.tipsEmoji}>💡</Text>
          <Text style={[styles.tipsHeaderTitle, isDark ? styles.textWhite : styles.textBlack]}>
            Hiding Spot Photo Tips
          </Text>
        </View>

        <View style={styles.tipItem}>
          <Ionicons name="eye-outline" size={16} color="#FF6B35" style={styles.tipIcon} />
          <Text style={[styles.tipText, isDark ? styles.textMuted : styles.textMutedLight]}>
            <Text style={{ fontWeight: '700', color: isDark ? '#FFFFFF' : '#1A1A1A' }}>Show Context: </Text>
            Capture some nearby surroundings (like a tree trunk, bench, or brick pattern) so hunters can recognize the exact place.
          </Text>
        </View>

        <View style={styles.tipItem}>
          <Ionicons name="sunny-outline" size={16} color="#FF6B35" style={styles.tipIcon} />
          <Text style={[styles.tipText, isDark ? styles.textMuted : styles.textMutedLight]}>
            <Text style={{ fontWeight: '700', color: isDark ? '#FFFFFF' : '#1A1A1A' }}>Clear Lighting: </Text>
            Ensure the spot is well-lit and not blurry so hunters can match it against their real surroundings.
          </Text>
        </View>

        <View style={styles.tipItem}>
          <Ionicons name="lock-closed-outline" size={16} color="#FF6B35" style={styles.tipIcon} />
          <Text style={[styles.tipText, isDark ? styles.textMuted : styles.textMutedLight]}>
            <Text style={{ fontWeight: '700', color: isDark ? '#FFFFFF' : '#1A1A1A' }}>Anti-Spoofing: </Text>
            Photos must be taken directly on location with your camera.
          </Text>
        </View>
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
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    alignSelf: 'center',
  },
  gpsBadgeDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#2A2A2A',
  },
  gpsBadgeLight: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E8E8E8',
  },
  gpsBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  photoCard: {
    borderRadius: 20,
    padding: 16,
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
  previewContainer: {
    height: 280,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  verifiedBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  verifiedText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  removeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retakeBtn: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  retakeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  cameraActionBox: {
    height: 240,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 20,
  },
  cameraBoxDark: {
    backgroundColor: '#1A1A1A',
    borderColor: '#333333',
  },
  cameraBoxLight: {
    backgroundColor: '#FAFAF8',
    borderColor: '#D5D5D5',
  },
  cameraIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  cameraActionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  cameraActionSub: {
    fontSize: 12,
    textAlign: 'center',
  },
  liveOnlyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FF6B3512',
  },
  liveOnlyText: {
    color: '#FF6B35',
    fontSize: 11,
    fontWeight: '700',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 10,
    marginLeft: 4,
    fontWeight: '600',
  },
  tipsCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  tipsCardDark: {
    backgroundColor: '#1A1A1A',
    borderColor: '#222222',
  },
  tipsCardLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E5E5E5',
  },
  tipsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  tipsEmoji: {
    fontSize: 18,
  },
  tipsHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  tipIcon: {
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
