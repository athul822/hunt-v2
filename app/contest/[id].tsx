import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  TextInput,
  Alert,
  useColorScheme,
  Dimensions,
  Modal,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Circle } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

const { width } = Dimensions.get('window');

export default function ContestDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const { profile } = useAuthStore();

  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [participant, setParticipant] = useState<any>(null);

  // Verification states
  const [secretCodeInput, setSecretCodeInput] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [arModalVisible, setArModalVisible] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);

  // 1. Fetch contest and participant status
  const fetchContestData = useCallback(async () => {
    if (!id) return;
    try {
      // Fetch contest details
      const { data: contestData, error: contestError } = await supabase
        .from('contests')
        .select(`
          *,
          creator:profiles(username)
        `)
        .eq('id', id)
        .single();

      if (contestError) throw contestError;
      setContest(contestData);

      // Register AR target if available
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
          console.log('Error registering AR target in detail screen:', arErr);
        }
      }

      // Check if logged in user is a participant
      if (profile?.id) {
        const { data: partData, error: partError } = await supabase
          .from('contest_participants')
          .select('*')
          .eq('contest_id', id)
          .eq('user_id', profile.id)
          .maybeSingle();

        if (!partError) {
          setParticipant(partData);
        }
      }
    } catch (err: any) {
      console.error('Error fetching contest details:', err);
      Alert.alert('Error', 'Failed to load contest details.');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, profile?.id]);

  useEffect(() => {
    fetchContestData();
  }, [fetchContestData]);

  // 2. Join Contest Action
  const handleJoinContest = async () => {
    if (!profile?.id) {
      Alert.alert('Authentication Required', 'Please log in to join this treasure hunt.');
      return;
    }
    setJoining(true);
    try {
      const { data, error } = await supabase
        .from('contest_participants')
        .insert([
          {
            contest_id: id,
            user_id: profile.id,
            status: 'joined',
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setParticipant(data);
      Alert.alert('Success 🎉', 'You have joined the hunt! Good luck finding the treasure.');
    } catch (err: any) {
      console.error('Error joining contest:', err);
      Alert.alert('Join Failed', err.message || 'An error occurred while joining the contest.');
    } finally {
      setJoining(false);
    }
  };

  // 3. Verify Code Action
  const handleVerifyCode = async () => {
    if (!secretCodeInput.trim()) {
      Alert.alert('Error', 'Please enter the secret code.');
      return;
    }
    setVerifyingCode(true);
    try {
      // Check if it matches
      if (secretCodeInput.trim().toLowerCase() === contest.secret_code?.trim().toLowerCase()) {
        // Update database participation status to 'completed'
        const { error } = await supabase
          .from('contest_participants')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
          })
          .eq('contest_id', id)
          .eq('user_id', profile?.id);

        if (error) throw error;

        // Refresh participant status
        setParticipant((prev: any) => ({
          ...prev,
          status: 'completed',
          completed_at: new Date().toISOString(),
        }));
        setSuccessModalVisible(true);
      } else {
        Alert.alert('Incorrect Code ❌', 'The secret code you entered is incorrect. Try scanning the area or looking closer!');
      }
    } catch (err: any) {
      console.error('Error verifying code:', err);
      Alert.alert('Verification Error', 'Failed to verify the secret code.');
    } finally {
      setVerifyingCode(false);
    }
  };

  // 4. AR Scene Verification Component
  const ARVerificationScene = () => {
    const [statusText, setStatusText] = useState('Point camera at the target...');

    const handleAnchorFound = async () => {
      setStatusText('✓ Target Found! Verifying...');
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

  if (loading) {
    return (
      <View style={[styles.loadingContainer, isDark ? styles.bgDark : styles.bgLight]}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={[styles.loadingText, isDark ? styles.textWhite : styles.textBlack]}>
          Loading hunt details...
        </Text>
      </View>
    );
  }

  const getCreatorUsername = (creator: any) => {
    if (!creator) return 'Unknown';
    if (Array.isArray(creator)) return creator[0]?.username || 'Unknown';
    return creator.username || 'Unknown';
  };

  const formatRadius = (radiusInMeters: number) => {
    if (!radiusInMeters) return '0m';
    if (radiusInMeters >= 1000) {
      return `${(radiusInMeters / 1000).toFixed(1)}km`;
    }
    return `${radiusInMeters}m`;
  };

  const isJoined = !!participant;
  const isCompleted = participant?.status === 'completed';

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Header Bar */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={isDark ? '#FFF' : '#000'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Hunt Details
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {/* Map Circle View */}
        <View style={styles.mapWrapper}>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: contest.search_latitude,
              longitude: contest.search_longitude,
              latitudeDelta: 0.015,
              longitudeDelta: 0.015,
            }}
          >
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
          </MapView>
          <View style={styles.mapOverlayBadge}>
            <Ionicons name="location" size={12} color="#FFFFFF" />
            <Text style={styles.mapOverlayBadgeText}>Approx. Search Boundary</Text>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoWrapper}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, isDark ? styles.textWhite : styles.textBlack]}>
              {contest.name}
            </Text>
            <View style={[
              styles.difficultyBadge,
              contest.difficulty === 'easy' ? styles.diffEasy :
              contest.difficulty === 'medium' ? styles.diffMedium : styles.diffHard
            ]}>
              <Text style={[styles.diffText,
                contest.difficulty === 'easy' ? { color: '#34C759' } :
                contest.difficulty === 'medium' ? { color: '#FF9500' } : { color: '#FF3B30' }
              ]}>
                {contest.difficulty?.toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={[styles.creatorText, isDark ? styles.textMuted : styles.textMutedLight]}>
            Created by <Text style={styles.highlightText}>@{getCreatorUsername(contest.creator)}</Text>
          </Text>

          {/* Stats details */}
          <View style={styles.statsRow}>
            <View style={[styles.statItem, isDark ? styles.cardDark : styles.cardLight]}>
              <Ionicons name="resize" size={20} color="#FF6B35" />
              <Text style={[styles.statVal, isDark ? styles.textWhite : styles.textBlack]}>
                {formatRadius(contest.radius)}
              </Text>
              <Text style={styles.statLabel}>Search Radius</Text>
            </View>

            <View style={[styles.statItem, isDark ? styles.cardDark : styles.cardLight]}>
              <Ionicons name="checkmark-circle" size={20} color="#FF6B35" />
              <Text style={[styles.statVal, isDark ? styles.textWhite : styles.textBlack]}>
                {contest.validation_type === 'ar' ? 'AR Scanner' : 'Secret Code'}
              </Text>
              <Text style={styles.statLabel}>Verification</Text>
            </View>
          </View>

          {/* Clue and details */}
          {isJoined ? (
            <View style={[styles.clueCard, isDark ? styles.cardDark : styles.cardLight]}>
              <View style={styles.clueHeader}>
                <Ionicons name="key" size={20} color="#FF6B35" />
                <Text style={[styles.clueTitle, isDark ? styles.textWhite : styles.textBlack]}>
                  Your Clue
                </Text>
              </View>
              <Text style={[styles.clueText, isDark ? styles.textWhite : styles.textBlack]}>
                {contest.clue}
              </Text>
            </View>
          ) : (
            <View style={[styles.lockCard, isDark ? styles.cardDark : styles.cardLight]}>
              <Ionicons name="lock-closed" size={32} color="#FF6B35" />
              <Text style={[styles.lockTitle, isDark ? styles.textWhite : styles.textBlack]}>
                Clue is Locked
              </Text>
              <Text style={styles.lockDesc}>
                Join this hunt to unlock the initial clue and start tracking the hidden treasure.
              </Text>
            </View>
          )}

          {/* Treasure photo preview (once joined) */}
          {isJoined && contest.treasure_photo_url && (
            <View style={styles.photoContainer}>
              <Text style={[styles.sectionTitle, isDark ? styles.textWhite : styles.textBlack]}>
                Treasure Preview
              </Text>
              <Image source={{ uri: contest.treasure_photo_url }} style={styles.treasureImage} />
              <Text style={styles.photoHint}>
                Look for this target in the real-world within the search boundary.
              </Text>
            </View>
          )}

          {/* Participation workflow buttons */}
          {!isJoined ? (
            <TouchableOpacity
              style={styles.joinBtnAction}
              onPress={handleJoinContest}
              disabled={joining}
              activeOpacity={0.8}
            >
              {joining ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.joinBtnText}>Join Hunt</Text>
              )}
            </TouchableOpacity>
          ) : isCompleted ? (
            <View style={styles.completedBanner}>
              <Ionicons name="trophy" size={24} color="#FFD700" style={{ marginBottom: 6 }} />
              <Text style={styles.completedText}>Hunt Completed Successfully!</Text>
              <Text style={styles.completedSub}>
                You found the treasure and verified it. Keep exploring for more hunts!
              </Text>
            </View>
          ) : (
            <View style={styles.playSection}>
              <Text style={[styles.sectionTitle, isDark ? styles.textWhite : styles.textBlack, { marginBottom: 12 }]}>
                Verify Your Discovery
              </Text>

              {contest.validation_type === 'code' ? (
                <View style={styles.codeVerifyWrapper}>
                  <TextInput
                    style={[styles.codeInput, isDark ? styles.inputDark : styles.inputLight]}
                    placeholder="Enter Secret Code"
                    placeholderTextColor={isDark ? '#666' : '#AAA'}
                    value={secretCodeInput}
                    onChangeText={setSecretCodeInput}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    style={styles.verifyBtn}
                    onPress={handleVerifyCode}
                    disabled={verifyingCode}
                    activeOpacity={0.8}
                  >
                    {verifyingCode ? (
                      <ActivityIndicator color="#0F0F0F" />
                    ) : (
                      <Text style={styles.verifyBtnText}>Verify Code</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.arVerifyWrapper}>
                  {contest.ar_text && (
                    <Text style={[styles.arHintText, isDark ? styles.textMuted : styles.textMutedLight]}>
                      Verify by scanning the AR Target image. Text prompt: <Text style={{fontWeight: 'bold', color: '#FF6B35'}}>{contest.ar_text}</Text>
                    </Text>
                  )}
                  <TouchableOpacity
                    style={styles.arBtn}
                    onPress={() => setArModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="scan" size={20} color="#0F0F0F" style={{ marginRight: 8 }} />
                    <Text style={styles.arBtnText}>Scan with AR Camera</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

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
            {/* Close Button on top of AR view */}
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

      {/* Success Modal */}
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
                Congratulations! 🎉
              </Text>
              <Text style={[styles.successDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                You have successfully solved the clues, located the secret spot, and verified the treasure!
              </Text>
              <TouchableOpacity
                style={styles.successActionBtn}
                onPress={() => setSuccessModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.successActionBtnText}>Awesome</Text>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  mapWrapper: {
    height: 240,
    width: '100%',
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  mapOverlayBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B35E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  mapOverlayBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  infoWrapper: {
    padding: 20,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 12,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  diffEasy: {
    backgroundColor: '#34C75920',
  },
  diffMedium: {
    backgroundColor: '#FF950020',
  },
  diffHard: {
    backgroundColor: '#FF3B3020',
  },
  diffText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  creatorText: {
    fontSize: 13,
    marginBottom: 20,
  },
  highlightText: {
    color: '#FF6B35',
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statItem: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  cardDark: {
    backgroundColor: '#161616',
    borderColor: '#222222',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
  },
  statVal: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 6,
  },
  statLabel: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 2,
  },
  clueCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  clueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  clueTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  clueText: {
    fontSize: 14,
    lineHeight: 20,
  },
  lockCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  lockTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 6,
  },
  lockDesc: {
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  photoContainer: {
    marginBottom: 24,
  },
  treasureImage: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    backgroundColor: '#161616',
    resizeMode: 'cover',
  },
  photoHint: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 6,
    textAlign: 'center',
  },
  joinBtnAction: {
    backgroundColor: '#FF6B35',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 16,
  },
  completedBanner: {
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.2)',
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedText: {
    color: '#34C759',
    fontSize: 16,
    fontWeight: 'bold',
  },
  completedSub: {
    color: '#8E8E93',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  playSection: {
    marginTop: 12,
  },
  codeVerifyWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  codeInput: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    marginRight: 10,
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
  verifyBtn: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 20,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 14,
  },
  arVerifyWrapper: {
    alignItems: 'center',
  },
  arHintText: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 18,
  },
  arBtn: {
    backgroundColor: '#FF6B35',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  arBtnText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 14,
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
    width: width - 48,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  wtDark: {
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: '#222222',
  },
  wtLight: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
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
});
