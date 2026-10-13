import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ImageBackground,
  TextInput,
  Alert,
  useColorScheme,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  Platform,
  Vibration,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Circle, Polyline, Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import {
  ViroARScene,
  ViroARSceneNavigator,
  ViroText,
  ViroARImageMarker,
  ViroAmbientLight,
  ViroARTrackingTargets,
} from '@reactvision/react-viro';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_HEIGHT = SCREEN_HEIGHT * 0.65;

// Haversine formula to compute distance in meters
function calculateHaversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number
): number {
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
}

interface TemperatureConfig {
  color: string;
  gradient: string[];
  text: string;
  icon: any;
  pulseDuration: number;
  description: string;
}

export const getTemperatureConfig = (distToTreasure: number | null, maxRadius: number): TemperatureConfig => {
  if (distToTreasure === null) {
    return {
      color: '#8E8E93',
      gradient: ['#2C2C2E', '#1C1C1E'],
      text: 'Searching...',
      icon: 'sync-outline',
      pulseDuration: 2000,
      description: 'Acquiring signal...',
    };
  }

  const maxReference = maxRadius * 2;
  const percentage = (distToTreasure / maxReference) * 100;

  if (percentage > 40) {
    return {
      color: '#2B78FF',
      gradient: ['#1A365D', '#0F172A'],
      text: 'Very Cold ❄️',
      icon: 'snow-outline',
      pulseDuration: 2500,
      description: 'You are very far away. Keep moving!',
    };
  } else if (percentage <= 40 && percentage > 15) {
    return {
      color: '#34C759',
      gradient: ['#064E3B', '#022C22'],
      text: 'Cold 🍃',
      icon: 'leaf-outline',
      pulseDuration: 1800,
      description: 'Getting warmer. Follow the clues!',
    };
  } else if (percentage <= 15 && percentage > 5) {
    return {
      color: '#FF9500',
      gradient: ['#7C2D12', '#451A03'],
      text: 'Hot 🔥',
      icon: 'flame-outline',
      pulseDuration: 1000,
      description: 'Very close! The treasure is nearby.',
    };
  } else {
    return {
      color: '#FF3B30',
      gradient: ['#991B1B', '#450A0A'],
      text: 'Very Hot 🌋',
      icon: 'flame',
      pulseDuration: 400,
      description: 'Right on top of it! Scan or verify now!',
    };
  }
};

export default function ContestPlayScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();

  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [participant, setParticipant] = useState<any>(null);
  const [isBlinking, setIsBlinking] = useState(true);

  // Geolocation states
  const [userCoords, setUserCoords] = useState<Location.LocationObjectCoords | null>(null);
  const [distanceToTreasure, setDistanceToTreasure] = useState<number | null>(null);
  const [distanceToEdge, setDistanceToEdge] = useState<number | null>(null);
  const [heading, setHeading] = useState<number>(0);
  const [region, setRegion] = useState<any>(null);

  // Drawers and verification states
  const [showMetalDetector, setShowMetalDetector] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [secretCodeInput, setSecretCodeInput] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [arModalVisible, setArModalVisible] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);

  // ── Checkpoint Hunt state ─────────────────────────────────────────────
  const [checkpointProgress, setCheckpointProgress] = useState<number[]>([]); // completed order numbers
  const [allCheckpointsDone, setAllCheckpointsDone] = useState(false);         // unlocks treasure phase
  const [cpUnlockModal, setCpUnlockModal] = useState(false);                   // clue reveal popup
  const [cpUnlockedClue, setCpUnlockedClue] = useState('');                    // text shown in popup
  const [cpArModalVisible, setCpArModalVisible] = useState(false);             // AR scanner for checkpoint
  const [cpArTarget, setCpArTarget] = useState<any>(null);                     // checkpoint being AR-scanned
  const cpUnlockTriggered = useRef<Set<number>>(new Set());                    // prevent double-trigger

  // Animated shared values for bottom sheets
  const detectorTranslateY = useSharedValue(SCREEN_HEIGHT);
  const journalTranslateY = useSharedValue(SCREEN_HEIGHT);
  const pulseValue = useSharedValue(1);

  // Blinking effect for AR button
  useEffect(() => {
    const interval = setInterval(() => {
      setIsBlinking((prev) => !prev);
    }, 700);
    return () => clearInterval(interval);
  }, []);

  // Fetch contest details & verify joined status
  const loadPlayData = useCallback(async () => {
    if (!id || !profile?.id) return;
    try {
      const { data: contestData, error: contestError } = await supabase
        .from('contests')
        .select('*')
        .eq('id', id)
        .single();

      if (contestError) throw contestError;
      setContest(contestData);

      // Register AR anchor target
      if (contestData.validation_type === 'ar' && contestData.ar_anchor_image_url) {
        try {
          ViroARTrackingTargets.createTargets({
            anchorImage: {
              source: { uri: contestData.ar_anchor_image_url },
              orientation: 'Up',
              physicalWidth: 0.2,
            },
          });
        } catch (arErr) {
          console.log('Error registering AR target in play screen:', arErr);
        }
      }

      // Check registration
      const { data: partData, error: partError } = await supabase
        .from('contest_participants')
        .select('*')
        .eq('contest_id', id)
        .eq('user_id', profile.id)
        .maybeSingle();

      if (partError) throw partError;
      if (!partData) {
        Alert.alert('Join Required', 'You must join this hunt before you can play.');
        router.replace(`/contest/${id}`);
        return;
      }

      setParticipant(partData);
      // Hydrate checkpoint progress from participant record
      const progress: number[] = partData.checkpoint_progress || [];
      setCheckpointProgress(progress);
      const allCps: any[] = contestData?.checkpoints || [];
      if (allCps.length > 0 && allCps.every((cp: any) => progress.includes(cp.order))) {
        setAllCheckpointsDone(true);
      }

      // Auto update status to 'playing' if currently 'joined'
      if (partData.status === 'joined') {
        const { error: updateError } = await supabase
          .from('contest_participants')
          .update({ status: 'playing' })
          .eq('contest_id', id)
          .eq('user_id', profile.id);

        if (!updateError) {
          setParticipant((prev: any) => ({ ...prev, status: 'playing' }));
        }
      }
    } catch (err: any) {
      console.error('Error fetching play data:', err);
      Alert.alert('Error', 'Failed to initialize active game screen.');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, profile?.id]);

  useEffect(() => {
    loadPlayData();
  }, [loadPlayData]);

  // Request permissions & set up location watching
  useEffect(() => {
    let positionSubscription: Location.LocationSubscription | null = null;
    let headingSubscription: Location.LocationSubscription | null = null;

    const setupTracking = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Permission Required', 'This game needs your location to track distance to target.');
        router.back();
        return;
      }

      // Watch position updates
      positionSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 1,
          timeInterval: 1000,
        },
        (location) => {
          const coords = location.coords;
          setUserCoords(coords);

          // Update initial map region once
          setRegion((prev: any) => {
            if (prev) return prev;
            return {
              latitude: coords.latitude,
              longitude: coords.longitude,
              latitudeDelta: 0.006,
              longitudeDelta: 0.006,
            };
          });
        }
      );

      // Watch device heading
      headingSubscription = await Location.watchHeadingAsync((headingData) => {
        const h = headingData.trueHeading !== -1 ? headingData.trueHeading : headingData.magHeading;
        setHeading(h);
      });
    };

    setupTracking();

    return () => {
      if (positionSubscription) positionSubscription.remove();
      if (headingSubscription) headingSubscription.remove();
    };
  }, []);

  // Compute live distance, warning, and pulse radar rate
  useEffect(() => {
    if (!userCoords || !contest) return;

    // 1. Distance to hidden treasure
    const distToTreasure = calculateHaversineDistance(
      userCoords.latitude, userCoords.longitude,
      contest.latitude, contest.longitude
    );
    setDistanceToTreasure(distToTreasure);

    // 2. Distance to search zone boundary
    const distToCenter = calculateHaversineDistance(
      userCoords.latitude, userCoords.longitude,
      contest.search_latitude, contest.search_longitude
    );
    const distToEdge = Math.max(0, distToCenter - contest.radius);
    setDistanceToEdge(distToEdge);

    // 3. Dynamic Sonar Pulse Animation & Haptics (based on effective target)
    const effectiveDist = distToTreasure;
    const config = getTemperatureConfig(effectiveDist, contest.radius);

    const maxReference = contest.radius * 2;
    const distancePercentage = (distToTreasure / maxReference) * 100;
    if (distancePercentage <= 15) {
      Vibration.vibrate(distancePercentage <= 5 ? [0, 80] : 40);
    }

    pulseValue.value = 1;
    pulseValue.value = withRepeat(
      withTiming(1.4, { duration: config.pulseDuration, easing: Easing.out(Easing.ease) }),
      -1, false
    );
  }, [userCoords, contest, pulseValue]);

  // ── Checkpoint proximity detection ─────────────────────────────────────
  useEffect(() => {
    if (!userCoords || !contest || contest.game_type !== 'checkpoint' || allCheckpointsDone) return;

    const checkpoints: any[] = contest.checkpoints || [];
    const isSequential = contest.checkpoint_order !== 'any';

    // Determine which checkpoints are currently reachable
    const reachable = isSequential
      ? checkpoints.filter(cp => !checkpointProgress.includes(cp.order)).slice(0, 1) // only next one
      : checkpoints.filter(cp => !checkpointProgress.includes(cp.order)); // all uncompleted

    for (const cp of reachable) {
      if (cpUnlockTriggered.current.has(cp.order)) continue;
      const dist = calculateHaversineDistance(
        userCoords.latitude, userCoords.longitude, cp.latitude, cp.longitude
      );
      if (dist <= cp.radius) {
        cpUnlockTriggered.current.add(cp.order);
        if (cp.verificationType === 'ar') {
          // Register AR target for this checkpoint and prompt user
          try {
            ViroARTrackingTargets.createTargets({
              cpAnchorImage: {
                source: { uri: cp.arAnchorImageUrl },
                orientation: 'Up',
                physicalWidth: 0.2,
              },
            });
          } catch (e) { console.log('CP AR target registration error', e); }
          setCpArTarget(cp);
          // Show small nudge — user must tap HUD button to open AR
          Vibration.vibrate([0, 120, 80, 120]);
        } else {
          // Auto-unlock
          Vibration.vibrate([0, 100, 80, 100]);
          setCpUnlockedClue(cp.clue);
          setCpUnlockModal(true);
          markCheckpointComplete(cp.order);
        }
        break; // process one at a time
      }
    }
  }, [userCoords, contest, checkpointProgress, allCheckpointsDone]);

  // ── markCheckpointComplete ─────────────────────────────────────────────
  const markCheckpointComplete = async (order: number) => {
    const updated = [...checkpointProgress, order];
    setCheckpointProgress(updated);
    const allCps: any[] = contest?.checkpoints || [];
    if (allCps.length > 0 && allCps.every(cp => updated.includes(cp.order))) {
      setAllCheckpointsDone(true);
    }
    // Persist progress to Supabase
    try {
      await supabase
        .from('contest_participants')
        .update({ checkpoint_progress: updated })
        .eq('contest_id', id)
        .eq('user_id', profile?.id);
    } catch (e) {
      console.error('Failed to save checkpoint progress', e);
    }
  };

  // Metal Detector Drawer controls
  const handleOpenMetalDetector = () => {
    setShowMetalDetector(true);
    detectorTranslateY.value = withTiming(SCREEN_HEIGHT - DRAWER_HEIGHT, {
      duration: 500,
      easing: Easing.out(Easing.exp),
    });
  };

  const handleCloseMetalDetector = () => {
    detectorTranslateY.value = withTiming(SCREEN_HEIGHT, {
      duration: 500,
      easing: Easing.in(Easing.exp),
    });
    setTimeout(() => setShowMetalDetector(false), 500);
  };

  // Journal Drawer controls
  const handleOpenJournal = () => {
    setShowJournal(true);
    journalTranslateY.value = withTiming(SCREEN_HEIGHT - DRAWER_HEIGHT, {
      duration: 500,
      easing: Easing.out(Easing.exp),
    });
  };

  const handleCloseJournal = () => {
    journalTranslateY.value = withTiming(SCREEN_HEIGHT, {
      duration: 500,
      easing: Easing.in(Easing.exp),
    });
    setTimeout(() => setShowJournal(false), 500);
  };

  // Code verification handler
  const handleVerifyCode = async () => {
    if (!secretCodeInput.trim()) {
      Alert.alert('Error', 'Please enter the secret code.');
      return;
    }
    setVerifyingCode(true);
    try {
      if (secretCodeInput.trim().toLowerCase() === contest.secret_code?.trim().toLowerCase()) {
        const { error } = await supabase
          .from('contest_participants')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
          })
          .eq('contest_id', id)
          .eq('user_id', profile?.id);

        if (error) throw error;

        setParticipant((prev: any) => ({
          ...prev,
          status: 'completed',
          completed_at: new Date().toISOString(),
        }));
        setSuccessModalVisible(true);
      } else {
        Alert.alert('Incorrect Code ❌', 'Try scanning the target image or getting closer!');
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', 'Failed to verify code.');
    } finally {
      setVerifyingCode(false);
    }
  };

  // AR Scene verification
  const ARVerificationScene = () => {
    const [statusText, setStatusText] = useState('Aim camera at the Target image...');

    const handleAnchorFound = async () => {
      setStatusText('✓ Target Found! Verifying spot...');
      try {
        const { error } = await supabase
          .from('contest_participants')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
          })
          .eq('contest_id', id)
          .eq('user_id', profile?.id);

        if (error) throw error;

        setTimeout(() => {
          setArModalVisible(false);
          setParticipant((prev: any) => ({
            ...prev,
            status: 'completed',
            completed_at: new Date().toISOString(),
          }));
          setSuccessModalVisible(true);
        }, 1200);
      } catch (err) {
        console.error('Error updating AR completion status:', err);
        setStatusText('Error verifying completion.');
      }
    };

    return (
      <ViroARScene>
        <ViroARImageMarker target="anchorImage" onAnchorFound={handleAnchorFound}>
          <ViroAmbientLight color="#ffffff" intensity={200} />
          <ViroText
            text="VERIFIED"
            scale={[0.15, 0.15, 0.15]}
            position={[0, 0.05, 0]}
            style={{ fontSize: 24, color: '#34C759', textAlign: 'center' }}
          />
        </ViroARImageMarker>
        <ViroText
          text={statusText}
          position={[0, 0, -1]}
          style={{ fontSize: 18, color: '#ffffff', textAlign: 'center' }}
        />
      </ViroARScene>
    );
  };

  // Checkpoint AR Scene — scans the checkpoint's anchor image
  const CpARScene = () => {
    const [cpStatusText, setCpStatusText] = useState('Aim camera at the checkpoint target...');

    const handleCpAnchorFound = async () => {
      setCpStatusText('✓ Checkpoint Found!');
      if (cpArTarget) {
        markCheckpointComplete(cpArTarget.order);
        setTimeout(() => {
          setCpArModalVisible(false);
          setCpArTarget(null);
          setCpUnlockedClue(cpArTarget.clue);
          setCpUnlockModal(true);
        }, 1000);
      }
    };

    return (
      <ViroARScene>
        <ViroARImageMarker target="cpAnchorImage" onAnchorFound={handleCpAnchorFound}>
          <ViroAmbientLight color="#ffffff" intensity={200} />
          <ViroText
            text="CHECKPOINT ✓"
            scale={[0.15, 0.15, 0.15]}
            position={[0, 0.05, 0]}
            style={{ fontSize: 24, color: '#34C759', textAlign: 'center' }}
          />
        </ViroARImageMarker>
        <ViroText
          text={cpStatusText}
          position={[0, 0, -1]}
          style={{ fontSize: 18, color: '#ffffff', textAlign: 'center' }}
        />
      </ViroARScene>
    );
  };

  // Helper values
  const isOutOfZone = !!(distanceToEdge && distanceToEdge > 0);
  const isNearTarget = !!(distanceToTreasure && distanceToTreasure <= (contest?.radius * 0.15)); // Within 15% distance
  const isArEnabled = contest?.validation_type === 'ar';
  const isCompleted = participant?.status === 'completed';

  // Animated styles for radar pulse
  const animatedRadarStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseValue.value }],
      opacity: 1 - (pulseValue.value - 1) / 0.4,
    };
  });

  const animatedDetectorStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: detectorTranslateY.value }],
    };
  });

  const animatedJournalStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: journalTranslateY.value }],
    };
  });

  if (loading) {
    return (
      <View style={[styles.loadingContainer, isDark ? styles.bgDark : styles.bgLight]}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={[styles.loadingText, isDark ? styles.textWhite : styles.textBlack]}>
          Starting tracking map...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Header Bar */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="close" size={24} color={isDark ? '#FFF' : '#000'} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerTitle, isDark ? styles.textWhite : styles.textBlack]} numberOfLines={1}>
            {contest.name}
          </Text>
          {distanceToTreasure !== null && (
            <Text style={styles.headerSub}>
              {isOutOfZone ? 'Searching Area...' : `Distance: ${Math.round(distanceToTreasure)}m`}
            </Text>
          )}
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Map View */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={region}
          region={region}
          showsUserLocation
          showsMyLocationButton
          showsCompass
        >
          {/* Main Play Circle Area */}
          <Circle
            center={{
              latitude: contest.search_latitude,
              longitude: contest.search_longitude,
            }}
            radius={contest.radius}
            strokeColor="#FF6B35"
            fillColor="rgba(255, 107, 53, 0.12)"
            strokeWidth={2}
          />

          {/* Dotted Connection line to center if user leaves play area */}
          {isOutOfZone && userCoords && (
            <Polyline
              coordinates={[
                { latitude: userCoords.latitude, longitude: userCoords.longitude },
                { latitude: contest.search_latitude, longitude: contest.search_longitude },
              ]}
              strokeColor="#FF3B30"
              strokeWidth={2.5}
              lineDashPattern={[6, 6]}
            />
          )}

          {/* Optional: Add marker for target if Completed (already found) */}
          {isCompleted && (
            <Marker
              coordinate={{ latitude: contest.latitude, longitude: contest.longitude }}
              title="Found Spot!"
              description="You unlocked this treasure location"
            >
              <View style={styles.completedMarker}>
                <Ionicons name="trophy" size={20} color="#0F0F0F" />
              </View>
            </Marker>
          )}

          {/* Checkpoint Hunt: numbered checkpoint markers */}
          {contest.game_type === 'checkpoint' && (contest.checkpoints || []).map((cp: any) => {
            const isDone = checkpointProgress.includes(cp.order);
            const isActive = !isDone && (
              contest.checkpoint_order === 'any' ||
              (contest.checkpoints || []).findIndex((c: any) => !checkpointProgress.includes(c.order)) === (contest.checkpoints || []).indexOf(cp)
            );
            return (
              <Marker key={cp.order} coordinate={{ latitude: cp.latitude, longitude: cp.longitude }} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={[
                  styles.cpMapPin,
                  isDone ? styles.cpPinDone : isActive ? styles.cpPinActive : styles.cpPinLocked,
                ]}>
                  {isDone
                    ? <Ionicons name="checkmark" size={14} color="#FFF" />
                    : <Text style={styles.cpMapPinText}>{cp.order}</Text>
                  }
                </View>
              </Marker>
            );
          })}

          {/* Checkpoint Hunt: treasure pin visible only after all checkpoints done */}
          {contest.game_type === 'checkpoint' && allCheckpointsDone && isCompleted && (
            <Marker coordinate={{ latitude: contest.latitude, longitude: contest.longitude }} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={styles.completedMarker}>
                <Ionicons name="trophy" size={20} color="#0F0F0F" />
              </View>
            </Marker>
          )}
        </MapView>

        {/* Warning Toast (Out of Play Zone) */}
        {isOutOfZone && distanceToEdge && (
          <View style={styles.warningCard}>
            <Ionicons name="warning" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.warningTitle}>Out of Play Zone</Text>
              <Text style={styles.warningDesc}>
                You are {Math.round(distanceToEdge)}m outside the search boundary. Follow the dashed line back.
              </Text>
            </View>
          </View>
        )}

        {/* HUD Overlay Action Buttons */}
        <View style={styles.hudContainer}>
          {/* 0. Checkpoint AR scan button — shown when player is near an AR checkpoint */}
          {!isCompleted && !isOutOfZone && cpArTarget && (
            <TouchableOpacity
              onPress={() => setCpArModalVisible(true)}
              style={[styles.hudBtnCircle, { backgroundColor: isBlinking ? '#34C759' : '#28A747', marginBottom: 14 }]}
              activeOpacity={0.8}
            >
              <Ionicons name="scan-circle-outline" size={28} color="#FFF" />
            </TouchableOpacity>
          )}

          {/* 1. AR scanner verification trigger button */}
          {!isCompleted && !isOutOfZone && isNearTarget && isArEnabled && (allCheckpointsDone || contest.game_type === 'direct') && (
            <TouchableOpacity
              onPress={() => setArModalVisible(true)}
              style={[styles.hudBtnCircle, { backgroundColor: isBlinking ? '#FF6B35' : '#E0531D', marginBottom: 14 }]}
              activeOpacity={0.8}
            >
              <Ionicons name="scan" size={28} color="#0F0F0F" />
            </TouchableOpacity>
          )}

          {/* 2. Metal detector trigger button */}
          {!isCompleted && !isOutOfZone && (
            <TouchableOpacity
              onPress={handleOpenMetalDetector}
              style={[styles.hudBtnCircle, isDark ? styles.wtDark : styles.wtLight]}
              activeOpacity={0.8}
            >
              <Ionicons name="compass-outline" size={28} color="#FF6B35" />
            </TouchableOpacity>
          )}

          {/* 3. Journal trigger button */}
          <TouchableOpacity
            onPress={handleOpenJournal}
            style={[styles.hudBtnCircle, isDark ? styles.wtDark : styles.wtLight, { marginTop: 14 }]}
            activeOpacity={0.8}
          >
            <Ionicons name="book-outline" size={26} color="#FF6B35" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 1. Metal Detector Bottom Drawer */}
      {showMetalDetector && (
        <Animated.View style={[styles.bottomDrawer, animatedDetectorStyle]}>
          <View style={[styles.drawerHeader, isDark ? styles.wtDarkBorder : styles.wtLightBorder]}>
            <Text style={[styles.drawerTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Proximity Tracker
            </Text>
            <TouchableOpacity onPress={handleCloseMetalDetector} style={styles.drawerClose}>
              <Ionicons name="close" size={22} color={isDark ? '#FFF' : '#000'} />
            </TouchableOpacity>
          </View>

          <View style={styles.detectorContent}>
            {/* Proximity Config Info */}
            {(() => {
              const tempConfig = getTemperatureConfig(distanceToTreasure, contest.radius);
              return (
                <View style={styles.radarWrapper}>
                  {/* Outer Pulsing Sonar Ring */}
                  <Animated.View
                    style={[
                      styles.sonarRingOuter,
                      { borderColor: tempConfig.color + '33', backgroundColor: tempConfig.color + '0C' },
                      animatedRadarStyle,
                    ]}
                  />

                  {/* Inner Static/Pulse Ring */}
                  <View
                    style={[
                      styles.sonarRingInner,
                      { borderColor: tempConfig.color + '66', backgroundColor: tempConfig.color + '1A' },
                    ]}
                  >
                    {/* Glowing Core Hub */}
                    <View
                      style={[
                        styles.sonarHub,
                        { backgroundColor: tempConfig.color, shadowColor: tempConfig.color },
                      ]}
                    >
                      <Ionicons name={tempConfig.icon} size={48} color="#0F0F0F" />
                    </View>
                  </View>

                  {/* Distance & Description Info */}
                  <Text style={[styles.radarStateText, { color: tempConfig.color }]}>
                    {tempConfig.text}
                  </Text>
                  
                  {distanceToTreasure !== null ? (
                    <Text style={[styles.radarDistanceVal, isDark ? styles.textWhite : styles.textBlack]}>
                      {Math.round(distanceToTreasure)} meters away
                    </Text>
                  ) : (
                    <Text style={[styles.radarDistanceVal, isDark ? styles.textWhite : styles.textBlack]}>
                      Searching...
                    </Text>
                  )}

                  <Text style={[styles.radarDescText, isDark ? styles.textMuted : styles.textMutedLight]}>
                    {tempConfig.description}
                  </Text>
                </View>
              );
            })()}

            {/* Bottom Code Verification field inside metal detector view (if validation_type is code) */}
            {!isCompleted && !isOutOfZone && isNearTarget && !isArEnabled && (
              <View style={styles.drawerCodeWrapper}>
                <TextInput
                  style={[styles.drawerCodeInput, isDark ? styles.inputDark : styles.inputLight]}
                  placeholder="Enter Secret Verification Code"
                  placeholderTextColor={isDark ? '#666' : '#AAA'}
                  value={secretCodeInput}
                  onChangeText={setSecretCodeInput}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.drawerVerifyBtn}
                  onPress={handleVerifyCode}
                  disabled={verifyingCode}
                  activeOpacity={0.8}
                >
                  {verifyingCode ? (
                    <ActivityIndicator color="#0F0F0F" />
                  ) : (
                    <Text style={styles.drawerVerifyBtnText}>Submit Code</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Animated.View>
      )}

      {/* 2. Journal Clues Bottom Drawer */}
      {showJournal && (
        <Animated.View style={[styles.bottomDrawer, animatedJournalStyle]}>
          <View style={[styles.drawerHeader, isDark ? styles.wtDarkBorder : styles.wtLightBorder]}>
            <Text style={[styles.drawerTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Journal of Clues
            </Text>
            <TouchableOpacity onPress={handleCloseJournal} style={styles.drawerClose}>
              <Ionicons name="close" size={22} color={isDark ? '#FFF' : '#000'} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.journalScrollView} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Lined notebook decoration layout */}
            <View style={styles.journalPaperSheet}>
              {/* Vertical red margin line */}
              <View style={styles.journalMarginLine} />

              <View style={styles.journalPaperContent}>
                {/* Initial Clue Section */}
                <View style={styles.journalSection}>
                  <Text style={styles.journalSectionHeading}>🗺️ Initial Clue</Text>
                  {(() => {
                    const isZoneEntered = distanceToEdge !== null && distanceToEdge === 0;
                    if (isZoneEntered) {
                      return (
                        <Text style={styles.journalText}>
                          {contest.clue}
                        </Text>
                      );
                    } else {
                      return (
                        <View style={styles.initialClueLockedContainer}>
                          <Ionicons name="lock-closed" size={18} color="#FF9500" style={{ marginRight: 6 }} />
                          <Text style={styles.initialClueLockedText}>
                            Locked: Enter the play zone boundary to unlock this clue!
                          </Text>
                        </View>
                      );
                    }
                  })()}
                </View>

                {/* Checkpoint Trail (checkpoint mode) */}
                {contest.game_type === 'checkpoint' && (
                  <View style={[styles.journalSection, { marginTop: 24 }]}>
                    <Text style={styles.journalSectionHeading}>📍 Checkpoint Trail</Text>
                    {(contest.checkpoints || []).map((cp: any) => {
                      const isDone = checkpointProgress.includes(cp.order);
                      const isSequential = contest.checkpoint_order !== 'any';
                      const completedCount = checkpointProgress.length;
                      const isAccessible = !isSequential || cp.order === completedCount + 1;
                      return (
                        <View key={cp.order} style={[styles.proximityClueCard,
                          isDone ? styles.pClueUnlocked : isAccessible ? styles.pClueActive : styles.pClueLocked
                        ]}>
                          <View style={styles.proximityClueHeader}>
                            <Ionicons
                              name={isDone ? 'checkmark-circle' : isAccessible ? 'radio-button-on' : 'lock-closed'}
                              size={16}
                              color={isDone ? '#34C759' : isAccessible ? '#FF6B35' : '#8E8E93'}
                            />
                            <Text style={[styles.proximityDistanceText,
                              { color: isDone ? '#34C759' : isAccessible ? '#FF6B35' : '#8E8E93' }
                            ]}>
                              {cp.label} {cp.verificationType === 'ar' ? '· AR Scan' : '· Auto'}
                            </Text>
                          </View>
                          <Text style={[styles.proximityClueContentText,
                            isDone ? { color: '#5D2906' } : { color: '#8E8E93', fontStyle: 'italic' }
                          ]}>
                            {isDone ? cp.clue : isAccessible ? 'Get within ' + cp.radius + 'm to unlock this clue...' : '🔒 Complete previous checkpoints first'}
                          </Text>
                        </View>
                      );
                    })}
                    {/* Final treasure row */}
                    <View style={[styles.proximityClueCard, allCheckpointsDone ? styles.pClueUnlocked : styles.pClueLocked]}>
                      <View style={styles.proximityClueHeader}>
                        <Ionicons name={allCheckpointsDone ? 'trophy' : 'lock-closed'} size={16} color={allCheckpointsDone ? '#FFD700' : '#8E8E93'} />
                        <Text style={[styles.proximityDistanceText, { color: allCheckpointsDone ? '#FFD700' : '#8E8E93' }]}>
                          Final Treasure 🏴‍☠️
                        </Text>
                      </View>
                      <Text style={[styles.proximityClueContentText, { color: allCheckpointsDone ? '#5D2906' : '#8E8E93', fontStyle: allCheckpointsDone ? 'normal' : 'italic' }]}>
                        {allCheckpointsDone ? 'All checkpoints cleared! Find the treasure and verify it!' : 'Complete all checkpoints to unlock the treasure location.'}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Proximity Clues List (direct mode only) */}
                {contest.game_type !== 'checkpoint' && contest.proximity_clues && contest.proximity_clues.length > 0 && (
                  <View style={[styles.journalSection, { marginTop: 24 }]}>
                    <Text style={styles.journalSectionHeading}>📍 Proximity Updates</Text>
                    {contest.proximity_clues.map((item: any, idx: number) => {
                      const isUnlocked = distanceToTreasure !== null && distanceToTreasure <= item.distance;
                      return (
                        <View key={idx} style={[styles.proximityClueCard, isUnlocked ? styles.pClueUnlocked : styles.pClueLocked]}>
                          <View style={styles.proximityClueHeader}>
                            <Ionicons
                              name={isUnlocked ? 'lock-open-outline' : 'lock-closed'}
                              size={16}
                              color={isUnlocked ? '#34C759' : '#8E8E93'}
                            />
                            <Text style={[styles.proximityDistanceText, isUnlocked ? { color: '#34C759' } : { color: '#8E8E93' }]}>
                              Distance Trigger: {item.distance}m
                            </Text>
                          </View>
                          <Text style={[styles.proximityClueContentText, isUnlocked ? { color: '#1A1A1A' } : { color: '#8E8E93', fontStyle: 'italic' }]}>
                            {isUnlocked ? item.clue : 'Get closer to this distance to unlock the next update...'}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      )}

      {/* AR Scene Scanning Modal */}
      {arModalVisible && (
        <Modal
          animationType="slide"
          transparent={false}
          visible={arModalVisible}
          onRequestClose={() => setArModalVisible(false)}
        >
          <SafeAreaView style={styles.arModalContainer}>
            <ViroARSceneNavigator
              autofocus={true}
              initialScene={{ scene: ARVerificationScene }}
              style={{ flex: 1 }}
            />
            <TouchableOpacity
              style={styles.arCloseBtn}
              onPress={() => setArModalVisible(false)}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}

      {/* Checkpoint Clue Unlock Modal */}
      <Modal animationType="fade" transparent visible={cpUnlockModal} onRequestClose={() => setCpUnlockModal(false)}>
        <View style={styles.successOverlay}>
          <View style={[styles.successContent, isDark ? styles.wtDark : styles.wtLight]}>
            <View style={[styles.trophyWrapper, { backgroundColor: '#34C75920' }]}>
              <Ionicons name="checkmark-circle" size={56} color="#34C759" />
            </View>
            <Text style={[styles.successTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Checkpoint Unlocked! 🎉
            </Text>
            <Text style={[styles.successDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
              {cpUnlockedClue}
            </Text>
            <TouchableOpacity
              style={[styles.successActionBtn, { backgroundColor: '#34C759' }]}
              onPress={() => setCpUnlockModal(false)}
              activeOpacity={0.7}
            >
              <Text style={styles.successActionBtnText}>Got It — Keep Going!</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Checkpoint AR Scanner Modal */}
      {cpArModalVisible && cpArTarget && (
        <Modal animationType="slide" transparent={false} visible={cpArModalVisible} onRequestClose={() => setCpArModalVisible(false)}>
          <SafeAreaView style={styles.arModalContainer}>
            <ViroARSceneNavigator autofocus initialScene={{ scene: CpARScene }} style={{ flex: 1 }} />
            <TouchableOpacity style={styles.arCloseBtn} onPress={() => setCpArModalVisible(false)} activeOpacity={0.7}>
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}

      {/* Trophy Success Celebration Modal */}
      {successModalVisible && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={successModalVisible}
          onRequestClose={() => setSuccessModalVisible(false)}
        >
          <View style={styles.successOverlay}>
            <View style={[styles.successContent, isDark ? styles.wtDark : styles.wtLight]}>
              <View style={styles.trophyWrapper}>
                <Ionicons name="trophy" size={60} color="#FFD700" />
              </View>
              <Text style={[styles.successTitle, isDark ? styles.textWhite : styles.textBlack]}>
                Treasure Unlocked! 🏆
              </Text>
              <Text style={[styles.successDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                Sensational tracking skills! You successfully navigated to the treasure and verified the spot. Keep exploring to find more treasures!
              </Text>
              <TouchableOpacity
                style={styles.successActionBtn}
                onPress={() => {
                  setSuccessModalVisible(false);
                  router.replace('/(tabs)');
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.successActionBtnText}>Back to Map Feed</Text>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  bgDark: {
    backgroundColor: '#0F0F0F',
  },
  bgLight: {
    backgroundColor: '#FAFAF8',
  },
  textWhite: {
    color: '#FFFFFF',
  },
  textBlack: {
    color: '#1A1A1A',
  },
  textMuted: {
    color: '#8E8E93',
  },
  textMutedLight: {
    color: '#666666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerSub: {
    fontSize: 11,
    color: '#FF6B35',
    fontWeight: '600',
    marginTop: 2,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  completedMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFD700',
    borderWidth: 2,
    borderColor: '#0F0F0F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCard: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF3B30E6',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 99,
  },
  warningTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  warningDesc: {
    color: '#FFFDFD',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  hudContainer: {
    position: 'absolute',
    bottom: 24,
    right: 16,
    alignItems: 'center',
    zIndex: 99,
  },
  hudBtnCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  wtDark: {
    backgroundColor: '#161616',
    borderColor: '#222222',
    borderWidth: 1,
  },
  wtLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
    borderWidth: 1,
  },
  bottomDrawer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: DRAWER_HEIGHT,
    backgroundColor: '#FAFAF8',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 20,
    zIndex: 100,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  wtDarkBorder: {
    borderColor: '#E5E5E5',
    backgroundColor: '#161616',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  wtLightBorder: {
    borderColor: '#E5E5E5',
    backgroundColor: '#FAFAF8',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  drawerClose: {
    padding: 4,
  },
  detectorContent: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#FAFAF8',
    paddingTop: 16,
  },
  radarWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  sonarRingOuter: {
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
  },
  sonarRingInner: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  sonarHub: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8,
  },
  radarStateText: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 8,
  },
  radarDistanceVal: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  radarDescText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 32,
    lineHeight: 18,
  },
  drawerCodeWrapper: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerCodeInput: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginRight: 10,
  },
  drawerVerifyBtn: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 20,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerVerifyBtnText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 14,
  },
  inputDark: {
    backgroundColor: '#161616',
    borderColor: '#222222',
    color: '#FFF',
  },
  inputLight: {
    backgroundColor: '#FFF',
    borderColor: '#E5E5E5',
    color: '#000',
  },
  journalScrollView: {
    flex: 1,
    backgroundColor: '#F5F5DC', // Ivory color
  },
  journalPaperSheet: {
    padding: 24,
    position: 'relative',
  },
  journalMarginLine: {
    position: 'absolute',
    left: 32,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(255, 59, 48, 0.25)', // Red margin line
  },
  journalPaperContent: {
    paddingLeft: 20,
  },
  journalSection: {
    marginBottom: 16,
  },
  journalSectionHeading: {
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: 'bold',
    color: '#5D2906',
    marginBottom: 8,
    textDecorationLine: 'underline',
  },
  journalText: {
    fontSize: 15,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#5D2906',
    lineHeight: 24,
  },
  proximityClueCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  pClueUnlocked: {
    backgroundColor: '#FFFBF0',
    borderColor: '#DAA520',
  },
  pClueActive: {
    backgroundColor: '#FFF4EE',
    borderColor: '#FF6B35',
  },
  pClueLocked: {
    backgroundColor: '#ECE7DB',
    borderColor: '#D3D3A4',
    opacity: 0.8,
  },
  // Checkpoint map pins
  cpMapPin: {
    width: 30, height: 30, borderRadius: 15,
    borderWidth: 2, borderColor: '#FFF',
    alignItems: 'center', justifyContent: 'center',
  },
  cpPinActive: { backgroundColor: '#FF6B35' },
  cpPinDone: { backgroundColor: '#34C759' },
  cpPinLocked: { backgroundColor: '#8E8E93' },
  cpMapPinText: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  proximityClueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  proximityDistanceText: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  proximityClueContentText: {
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    lineHeight: 20,
  },
  arModalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  arCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  successContent: {
    width: SCREEN_WIDTH - 48,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  trophyWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FF6B351F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  successActionBtn: {
    backgroundColor: '#FF6B35',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  successActionBtnText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 14,
  },
  initialClueLockedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECE7DB',
    borderColor: '#D3D3A4',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  initialClueLockedText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#8E8E93',
    fontStyle: 'italic',
    lineHeight: 18,
  },
});
