import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  useColorScheme,
  Dimensions,
  Platform,
  Modal,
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

const getDistanceInMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

const getRandomCoordinateWithinRadius = (lat: number, lng: number, radiusMeters: number) => {
  // Generate a random distance between 15% and 85% of the radius to keep it inside but distinct
  const minRange = radiusMeters * 0.15;
  const maxRange = radiusMeters * 0.85;
  const distance = minRange + Math.random() * (maxRange - minRange);
  const bearing = Math.random() * 2 * Math.PI;

  const dx = distance * Math.cos(bearing);
  const dy = distance * Math.sin(bearing);

  const deltaLat = dy / 111111;
  const deltaLng = dx / (111111 * Math.cos((lat * Math.PI) / 180));

  return {
    latitude: lat + deltaLat,
    longitude: lng + deltaLng,
  };
};

const projectToCircle = (
  centerLat: number,
  centerLng: number,
  targetLat: number,
  targetLng: number,
  maxDistanceMeters: number
) => {
  const distance = getDistanceInMeters(centerLat, centerLng, targetLat, targetLng);
  if (distance <= maxDistanceMeters) {
    return { latitude: targetLat, longitude: targetLng };
  }
  const ratio = maxDistanceMeters / distance;
  const lat = centerLat + (targetLat - centerLat) * ratio;
  const lng = centerLng + (targetLng - centerLng) * ratio;
  return { latitude: lat, longitude: lng };
};

export function StepLocation({ control, errors, setValue, watch }: StepLocationProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const latitude = watch('latitude');
  const longitude = watch('longitude');
  const searchLatitude = watch('searchLatitude');
  const searchLongitude = watch('searchLongitude');
  const radius = watch('radius') || 500;
  const treasurePhotoUri = watch('treasurePhotoUri');

  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [walkthroughVisible, setWalkthroughVisible] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);

  // Auto-sliding interval for walkthrough instructions
  useEffect(() => {
    if (!walkthroughVisible) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev < 2 ? prev + 1 : 0));
    }, 4500);
    return () => clearInterval(interval);
  }, [walkthroughVisible]);

  const [region, setRegion] = useState({
    latitude: latitude || DEFAULT_LATITUDE,
    longitude: longitude || DEFAULT_LONGITUDE,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  });

  const fetchLocation = async () => {
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
        });
        const newLat = loc.coords.latitude;
        const newLng = loc.coords.longitude;
        setValue('latitude', newLat);
        setValue('longitude', newLng);
        
        // Also set search latitude/longitude if not set to a random offset
        if (!searchLatitude || !searchLongitude) {
          const randomCoord = getRandomCoordinateWithinRadius(newLat, newLng, radius);
          setValue('searchLatitude', randomCoord.latitude);
          setValue('searchLongitude', randomCoord.longitude);
        }

        const targetRegion = {
          latitude: newLat,
          longitude: newLng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        };
        setRegion(targetRegion);
        mapRef.current?.animateToRegion(targetRegion, 800);
      } else {
        alert('Permission to access location was denied');
      }
    } catch (err) {
      console.log('Error getting location:', err);
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleMapReady = () => {
    setMapReady(true);
    if (latitude && longitude) {
      mapRef.current?.animateToRegion({
        latitude,
        longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }, 500);
    }
  };

  const updateSearchCenter = (lat: number, lng: number) => {
    if (latitude && longitude) {
      const projected = projectToCircle(latitude, longitude, lat, lng, radius);
      setValue('searchLatitude', projected.latitude);
      setValue('searchLongitude', projected.longitude);
    } else {
      setValue('searchLatitude', lat);
      setValue('searchLongitude', lng);
    }
  };

  const handleRadiusChange = (newRadius: number) => {
    setValue('radius', newRadius);
    const sLat = watch('searchLatitude');
    const sLng = watch('searchLongitude');
    if (latitude && longitude && sLat && sLng) {
      const projected = projectToCircle(latitude, longitude, sLat, sLng, newRadius);
      setValue('searchLatitude', projected.latitude);
      setValue('searchLongitude', projected.longitude);
    }
  };

  // Request location on mount to lock to user's location
  useEffect(() => {
    if (!latitude || !longitude) {
      fetchLocation();
    }
  }, []);

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        alert('Camera permission is required to take a photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setValue('treasurePhotoUri', result.assets[0].uri);
        setValue('treasurePhotoBase64', result.assets[0].base64 || undefined);
      }
    } catch (err) {
      console.log('Camera error:', err);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>📍</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Location & Treasure
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Your treasure location is locked to your current physical GPS position.
        </Text>
      </View>

      {/* Map View Section */}
      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
            Treasure Location <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity onPress={fetchLocation} style={styles.refreshBtn} activeOpacity={0.7}>
            <Ionicons name="refresh" size={14} color="#FF6B35" />
            <Text style={styles.refreshText}>Refresh GPS</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Walk to the exact spot where the treasure is placed to sync coordinates.
        </Text>

        <View style={[styles.mapContainer, isDark ? styles.mapBorderDark : styles.mapBorderLight]}>
          {loadingLocation && (
            <View style={styles.mapLoading}>
              <ActivityIndicator size="large" color="#FF6B35" />
              <Text style={[styles.loadingText, { color: '#FFF' }]}>
                Updating GPS lock...
              </Text>
            </View>
          )}
          <MapView
            ref={mapRef}
            style={styles.map}
            region={region}
            onRegionChangeComplete={(r) => setRegion(r)}
            onMapReady={handleMapReady}
            showsUserLocation
            showsMyLocationButton
            userInterfaceStyle={isDark ? 'dark' : 'light'}
            scrollEnabled={true}
            zoomEnabled={true}
            pitchEnabled={true}
            rotateEnabled={true}
          >
            {latitude && longitude && (
              <>
                {/* Treasure Spot (Fixed User Location) */}
                <Marker
                  coordinate={{ latitude, longitude }}
                  title="Treasure Spot"
                  description="Where the treasure is hidden (your locked location)"
                >
                  <View style={styles.markerContainer}>
                    <View style={styles.markerPin}>
                      <Ionicons name="gift" size={20} color="#FFFFFF" />
                    </View>
                    <View style={styles.markerArrow} />
                  </View>
                </Marker>

                {/* Search Area Center (Draggable) */}
                <Marker
                  coordinate={{
                    latitude: searchLatitude || latitude,
                    longitude: searchLongitude || longitude,
                  }}
                  draggable
                  onDragEnd={(e) =>
                    updateSearchCenter(
                      e.nativeEvent.coordinate.latitude,
                      e.nativeEvent.coordinate.longitude
                    )
                  }
                  title="Search Circle Center"
                  description="Drag to reposition search circle (treasure must remain inside)"
                >
                  <View style={styles.markerContainer}>
                    <View style={[styles.markerPin, styles.searchCenterPin]}>
                      <Ionicons name="search" size={20} color="#FFFFFF" />
                    </View>
                    <View style={[styles.markerArrow, styles.searchCenterArrow]} />
                  </View>
                </Marker>

                {/* Search Area Radius Circle */}
                <Circle
                  center={{
                    latitude: searchLatitude || latitude,
                    longitude: searchLongitude || longitude,
                  }}
                  radius={radius}
                  strokeColor="rgba(255, 107, 53, 0.6)"
                  fillColor="rgba(255, 107, 53, 0.12)"
                />
              </>
            )}
          </MapView>
        </View>

        {latitude && longitude && (
          <View style={[styles.coordsContainer, isDark ? styles.coordsDark : styles.coordsLight]}>
            <Ionicons name="location" size={16} color="#FF6B35" />
            <Text style={[styles.coordsText, isDark ? styles.textWhite : styles.textBlack]}>
              Treasure GPS: {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </Text>
          </View>
        )}

        {errors.latitude && (
          <Text style={styles.error}>Unable to acquire GPS coordinates</Text>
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
                onPress={() => handleRadiusChange(val)}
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
          <TouchableOpacity
            style={[styles.singlePhotoButton, isDark ? styles.photoBtnDark : styles.photoBtnLight]}
            onPress={handleTakePhoto}
            activeOpacity={0.7}
          >
            <Ionicons name="camera" size={28} color="#FF6B35" />
            <Text style={[styles.singlePhotoBtnText, isDark ? styles.textWhite : styles.textBlack]}>
              Launch Camera
            </Text>
            <Text style={[styles.singlePhotoBtnSub, isDark ? styles.textMuted : styles.textMutedLight]}>
              Take a live photo of the hidden treasure spot
            </Text>
          </TouchableOpacity>
        )}
        {errors.treasurePhotoUri && (
          <Text style={styles.error}>Treasure photo is required</Text>
        )}
      </View>

      {/* Walkthrough Instructions Modal */}
      {walkthroughVisible && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={walkthroughVisible}
          onRequestClose={() => setWalkthroughVisible(false)}
        >
          <View style={styles.walkthroughOverlay}>
            <View style={[styles.walkthroughContent, isDark ? styles.wtDark : styles.wtLight]}>
              
              {/* Skip button in top right */}
              <TouchableOpacity
                style={styles.wtSkipBtn}
                onPress={() => setWalkthroughVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={[styles.wtSkipText, isDark ? styles.textMuted : styles.textMutedLight]}>
                  Skip
                </Text>
              </TouchableOpacity>

              {/* Active Slide Content */}
              {activeSlide === 0 && (
                <View style={styles.wtSlide}>
                  <View style={[styles.markerContainer, { transform: [{ scale: 1.4 }], marginBottom: 24, marginTop: 10 }]}>
                    <View style={styles.markerPin}>
                      <Ionicons name="gift" size={20} color="#FFFFFF" />
                    </View>
                    <View style={styles.markerArrow} />
                  </View>
                  <Text style={[styles.wtTitle, isDark ? styles.textWhite : styles.textBlack]}>
                    Locked Treasure Pin
                  </Text>
                  <Text style={[styles.wtDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                    To prevent spoofing, the treasure is pinned directly to your real-time GPS location. Use <Text style={{fontWeight: 'bold', color: '#FF6B35'}}>Refresh GPS</Text> if you change positions.
                  </Text>
                </View>
              )}

              {activeSlide === 1 && (
                <View style={styles.wtSlide}>
                  <View style={[styles.markerContainer, { transform: [{ scale: 1.4 }], marginBottom: 24, marginTop: 10 }]}>
                    <View style={[styles.markerPin, styles.searchCenterPin]}>
                      <Ionicons name="search" size={20} color="#FFFFFF" />
                    </View>
                    <View style={[styles.markerArrow, styles.searchCenterArrow]} />
                  </View>
                  <Text style={[styles.wtTitle, isDark ? styles.textWhite : styles.textBlack]}>
                    Drag Search Area
                  </Text>
                  <Text style={[styles.wtDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                    Configure the search boundary circle by dragging its center. The locked treasure pin <Text style={{fontWeight: 'bold', color: '#FF6B35'}}>must always</Text> remain inside this range.
                  </Text>
                </View>
              )}

              {activeSlide === 2 && (
                <View style={styles.wtSlide}>
                  <View style={{ transform: [{ scale: 1.4 }], marginBottom: 24, marginTop: 10 }}>
                    <Ionicons name="camera" size={36} color="#FF6B35" />
                  </View>
                  <Text style={[styles.wtTitle, isDark ? styles.textWhite : styles.textBlack]}>
                    Live Camera Verification
                  </Text>
                  <Text style={[styles.wtDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                    You must snap a live photo of the hidden treasure spot using your camera. Photos from the gallery are not allowed.
                  </Text>
                </View>
              )}

              {/* Pagination Dots */}
              <View style={styles.wtDotsRow}>
                {[0, 1, 2].map((i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.wtDot,
                      activeSlide === i ? styles.wtDotActive : (isDark ? styles.wtDotDark : styles.wtDotLight),
                    ]}
                    onPress={() => setActiveSlide(i)}
                    activeOpacity={0.7}
                  />
                ))}
              </View>

              {/* Bottom Action Button */}
              <TouchableOpacity
                style={styles.wtActionBtn}
                onPress={() => {
                  if (activeSlide < 2) {
                    setActiveSlide((prev) => prev + 1);
                  } else {
                    setWalkthroughVisible(false);
                  }
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.wtActionBtnText}>
                  {activeSlide === 2 ? "Let's Go!" : "Next"}
                </Text>
              </TouchableOpacity>

            </View>
          </View>
        </Modal>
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
    height: 340,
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
  searchCenterPin: {
    backgroundColor: '#007AFF',
  },
  searchCenterArrow: {
    borderTopColor: '#007AFF',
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
  singlePhotoButton: {
    paddingVertical: 20,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    gap: 4,
  },
  singlePhotoBtnText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 6,
  },
  singlePhotoBtnSub: {
    fontSize: 11,
    marginTop: 2,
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
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FF6B3512',
  },
  refreshText: {
    color: '#FF6B35',
    fontSize: 11,
    fontWeight: 'bold',
  },
  coordsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  coordsDark: {
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: '#222222',
  },
  coordsLight: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  coordsText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  error: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
  walkthroughOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  walkthroughContent: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
  },
  wtDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  wtLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
  },
  wtSkipBtn: {
    position: 'absolute',
    top: 20,
    right: 20,
    padding: 4,
  },
  wtSkipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  wtSlide: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 20,
  },
  wtEmoji: {
    fontSize: 54,
    marginBottom: 16,
  },
  wtTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  wtDesc: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  wtDotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  wtDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  wtDotActive: {
    backgroundColor: '#FF6B35',
    width: 20,
  },
  wtDotDark: {
    backgroundColor: '#333333',
  },
  wtDotLight: {
    backgroundColor: '#E0E0E0',
  },
  wtActionBtn: {
    width: '100%',
    height: 48,
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wtActionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
});
