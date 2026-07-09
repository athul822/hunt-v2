import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  useColorScheme,
  Dimensions,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import MapView, { Marker, Circle } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { ContestFormData } from '@/types/contest';

interface StepLocationProps {
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
  setValue: (name: keyof ContestFormData, value: any) => void;
  watch: (name?: keyof ContestFormData) => any;
}

const DEFAULT_LATITUDE = 37.78825;
const DEFAULT_LONGITUDE = -122.4324;

export function StepLocation({ control, errors, setValue, watch }: StepLocationProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const latitude = watch('latitude');
  const longitude = watch('longitude');
  const radius = watch('radius') || 500;
  const treasurePhotoUri = watch('treasurePhotoUri');

  const [mapReady, setMapReady] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [region, setRegion] = useState({
    latitude: latitude || DEFAULT_LATITUDE,
    longitude: longitude || DEFAULT_LONGITUDE,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  });

  // Request location on mount to center the map
  useEffect(() => {
    if (!latitude || !longitude) {
      (async () => {
        setLoadingLocation(true);
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const loc = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            const newLat = loc.coords.latitude;
            const newLng = loc.coords.longitude;
            setValue('latitude', newLat);
            setValue('longitude', newLng);
            setRegion({
              latitude: newLat,
              longitude: newLng,
              latitudeDelta: 0.012,
              longitudeDelta: 0.012,
            });
          }
        } catch (err) {
          console.log('Error getting location:', err);
        } finally {
          setLoadingLocation(false);
        }
      })();
    }
  }, []);

  const handlePickImage = async (useCamera: boolean) => {
    try {
      let result;
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          alert('Camera permission is required to take a photo.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
        });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          alert('Gallery permission is required to select a photo.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setValue('treasurePhotoUri', result.assets[0].uri);
      }
    } catch (err) {
      console.log('Image picker error:', err);
    }
  };

  const handleMapPress = (e: any) => {
    const { latitude: lat, longitude: lng } = e.nativeEvent.coordinate;
    setValue('latitude', lat);
    setValue('longitude', lng);
  };

  return (
    <View style={styles.container}>
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>📍</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Location & Treasure
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Mark the secret spot on the map and upload a reference photo for validation.
        </Text>
      </View>

      {/* Map View Section */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Treasure Location <Text style={styles.required}>*</Text>
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Tap on the map to place the treasure pin.
        </Text>

        <View style={[styles.mapContainer, isDark ? styles.mapBorderDark : styles.mapBorderLight]}>
          {loadingLocation && (
            <View style={styles.mapLoading}>
              <ActivityIndicator size="large" color="#FF6B35" />
              <Text style={[styles.loadingText, { color: isDark ? '#CCC' : '#555' }]}>
                Locating you...
              </Text>
            </View>
          )}
          <MapView
            style={styles.map}
            region={region}
            onRegionChangeComplete={(r) => setRegion(r)}
            onPress={handleMapPress}
            onMapReady={() => setMapReady(true)}
            showsUserLocation
            showsMyLocationButton
            userInterfaceStyle={isDark ? 'dark' : 'light'}
          >
            {latitude && longitude && (
              <>
                <Marker
                  coordinate={{ latitude, longitude }}
                  draggable
                  onDragEnd={(e) => {
                    setValue('latitude', e.nativeEvent.coordinate.latitude);
                    setValue('longitude', e.nativeEvent.coordinate.longitude);
                  }}
                  title="Treasure Spot"
                  description="This is where the treasure is hidden"
                >
                  <View style={styles.markerContainer}>
                    <View style={styles.markerPin}>
                      <Ionicons name="gift" size={20} color="#FFFFFF" />
                    </View>
                    <View style={styles.markerArrow} />
                  </View>
                </Marker>
                <Circle
                  center={{ latitude, longitude }}
                  radius={radius}
                  strokeColor="rgba(255, 107, 53, 0.6)"
                  fillColor="rgba(255, 107, 53, 0.12)"
                />
              </>
            )}
          </MapView>
        </View>
        {errors.latitude && (
          <Text style={styles.error}>Please place a pin on the map</Text>
        )}
      </View>

      {/* Radius Selection */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Search Area Radius: <Text style={styles.radiusValue}>{radius}m</Text>
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Hunters will be given a randomized search circle of this size.
        </Text>
        <View style={styles.radiusChips}>
          {[100, 250, 500, 1000].map((val) => {
            const isSelected = radius === val;
            return (
              <TouchableOpacity
                key={val}
                style={[
                  styles.radiusChip,
                  isDark ? styles.chipDark : styles.chipLight,
                  isSelected && styles.radiusChipSelected,
                ]}
                onPress={() => setValue('radius', val)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.radiusChipText,
                    isSelected ? styles.radiusChipTextSelected : (isDark ? styles.textMuted : styles.textMutedLight),
                  ]}
                >
                  {val >= 1000 ? `${val / 1000}km` : `${val}m`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Image Picker Section */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Treasure Photo <Text style={styles.required}>*</Text>
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          A picture of the physical spot where the treasure/code is hidden.
        </Text>

        {treasurePhotoUri ? (
          <View style={styles.photoPreviewContainer}>
            <Image source={{ uri: treasurePhotoUri }} style={styles.photoPreview} />
            <TouchableOpacity
              style={styles.removePhotoBtn}
              onPress={() => setValue('treasurePhotoUri', undefined)}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.photoButtonsRow}>
            <TouchableOpacity
              style={[styles.photoButton, isDark ? styles.photoBtnDark : styles.photoBtnLight]}
              onPress={() => handlePickImage(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="camera" size={24} color="#FF6B35" />
              <Text style={[styles.photoBtnText, isDark ? styles.textWhite : styles.textBlack]}>
                Take Photo
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.photoButton, isDark ? styles.photoBtnDark : styles.photoBtnLight]}
              onPress={() => handlePickImage(false)}
              activeOpacity={0.7}
            >
              <Ionicons name="images" size={24} color="#FF6B35" />
              <Text style={[styles.photoBtnText, isDark ? styles.textWhite : styles.textBlack]}>
                From Gallery
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {errors.treasurePhotoUri && (
          <Text style={styles.error}>Treasure photo is required</Text>
        )}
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
    marginBottom: 28,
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
    paddingHorizontal: 16,
  },
  fieldGroup: {
    marginBottom: 22,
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
  mapContainer: {
    height: 220,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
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
  mapLoading: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
  },
  markerContainer: {
    alignItems: 'center',
  },
  markerPin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: 'transparent',
    borderRightWidth: 6,
    borderRightColor: 'transparent',
    borderTopWidth: 8,
    borderTopColor: '#FF6B35',
    marginTop: -1,
  },
  radiusValue: {
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  radiusChips: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  radiusChip: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  chipLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
  },
  radiusChipSelected: {
    borderColor: '#FF6B35',
    backgroundColor: '#FF6B3512',
  },
  radiusChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  radiusChipTextSelected: {
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  photoPreviewContainer: {
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  photoButton: {
    flex: 1,
    height: 72,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoBtnDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  photoBtnLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
  },
  photoBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  error: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
