import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  useColorScheme,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Controller, Control, FieldErrors } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ContestFormData } from '@/types/contest';
import {
  ViroARScene,
  ViroARSceneNavigator,
  ViroText,
  ViroARImageMarker,
  ViroARTrackingTargets,
  ViroAmbientLight,
} from '@reactvision/react-viro';

interface StepClueProps {
  control: Control<ContestFormData>;
  errors: FieldErrors<ContestFormData>;
  setValue: (name: keyof ContestFormData, value: any) => void;
  watch: (name?: keyof ContestFormData) => any;
}

export function StepClue({ control, errors, setValue, watch }: StepClueProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const validationType = watch('validationType') || 'code';
  const arAnchorImageUri = watch('arAnchorImageUri');
  const arVerified = watch('arVerified') || false;

  const [modalVisible, setModalVisible] = useState(false);
  const [instructionsModalVisible, setInstructionsModalVisible] = useState(false);

  const [newClueDistance, setNewClueDistance] = useState('');
  const [newClueText, setNewClueText] = useState('');
  const proximityClues = watch('proximityClues') || [];

  const handleAddProximityClue = () => {
    const dist = parseInt(newClueDistance);
    if (isNaN(dist) || dist <= 0) {
      alert('Please enter a valid positive distance in meters.');
      return;
    }
    if (!newClueText.trim()) {
      alert('Please enter a clue hint.');
      return;
    }
    const updated = [...proximityClues, { distance: dist, clue: newClueText.trim() }];
    updated.sort((a, b) => b.distance - a.distance);
    setValue('proximityClues', updated);
    setNewClueDistance('');
    setNewClueText('');
  };

  const handleRemoveProximityClue = (index: number) => {
    const updated = proximityClues.filter((_: any, i: number) => i !== index);
    setValue('proximityClues', updated);
  };

  // Register AR tracking target whenever the anchor image changes
  useEffect(() => {
    if (arAnchorImageUri) {
      try {
        ViroARTrackingTargets.createTargets({
          anchorImage: {
            source: { uri: arAnchorImageUri },
            orientation: 'Up',
            physicalWidth: 0.2, // 20cm target width
          },
        });
      } catch (err) {
        console.log('Error registering AR target:', err);
      }
    }
  }, [arAnchorImageUri]);

  const handleTakeAnchorPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        alert('Camera permission is required to take a photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.9,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setValue('arAnchorImageUri', result.assets[0].uri);
        setValue('arAnchorImageBase64', result.assets[0].base64 || undefined);
        setValue('arVerified', false); // Require verification for the new target photo
      }
    } catch (err) {
      console.log('AR Anchor image camera error:', err);
    }
  };

  // AR Scene used for testing the target image detection
  const AnchorTestScene = () => {
    const [statusText, setStatusText] = useState('Looking for target image...');

    const handleAnchorFound = () => {
      setStatusText('✓ Scan Target Verified!');
      setValue('arVerified', true);
      setTimeout(() => {
        setModalVisible(false);
      }, 1500);
    };

    return (
      <ViroARScene>
        <ViroARImageMarker
          target="anchorImage"
          onAnchorFound={handleAnchorFound}
        >
          <ViroAmbientLight color="#ffffff" intensity={200} />
          <ViroText
            text="VERIFIED"
            scale={[0.15, 0.15, 0.15]}
            position={[0, 0.05, 0]}
            style={{ fontSize: 24, color: '#34C759', textAlign: 'center' }}
          />
        </ViroARImageMarker>
        
        {/* Status text locked in camera viewport */}
        <ViroText
          text={statusText}
          position={[0, 0, -1]}
          style={{ fontSize: 18, color: '#ffffff', textAlign: 'center' }}
        />
      </ViroARScene>
    );
  };

  return (
    <View style={styles.container}>
      {/* Hero Section */}
      <View style={styles.heroSection}>
        <Text style={styles.heroEmoji}>🔑</Text>
        <Text style={[styles.heroTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Set Clue & Validation
        </Text>
        <Text style={[styles.heroSub, isDark ? styles.textMuted : styles.textMutedLight]}>
          Give hunters a clue and select how they validate finding the secret spot.
        </Text>
      </View>

      {/* Clue Text */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Clue for Hunters <Text style={styles.required}>*</Text>
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Provide a hint to lead explorers to the target location.
        </Text>
        <Controller
          control={control}
          name="clue"
          rules={{
            required: 'A clue is required',
            minLength: { value: 10, message: 'At least 10 characters' },
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.textArea, isDark ? styles.inputDark : styles.inputLight]}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="e.g. Look near the old fountain under the green canopy..."
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          )}
        />
        {errors.clue && (
          <Text style={styles.error}>{(errors.clue.message as string)}</Text>
        )}
      </View>

      {/* Distance-Locked Proximity Clues */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Distance-Locked Clues (Optional)
        </Text>
        <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
          Add clues that automatically unlock as the explorer gets closer to the treasure coordinates.
        </Text>

        {/* Existing Clues List */}
        {proximityClues.length > 0 && (
          <View style={styles.cluesListContainer}>
            {proximityClues.map((item: any, idx: number) => (
              <View key={idx} style={[styles.clueItemCard, isDark ? styles.clueCardDark : styles.clueCardLight]}>
                <View style={styles.clueItemInfo}>
                  <Text style={styles.clueDistanceTag}>🔑 {item.distance}m Proximity</Text>
                  <Text style={[styles.clueItemText, isDark ? styles.textWhite : styles.textBlack]}>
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

        {/* Add New Clue Inputs */}
        <View style={[styles.addClueForm, isDark ? styles.addFormDark : styles.addFormLight]}>
          <View style={styles.addClueRow}>
            <TextInput
              style={[styles.addClueDistInput, isDark ? styles.inputDark : styles.inputLight]}
              placeholder="Distance (e.g. 50)"
              placeholderTextColor={isDark ? '#555' : '#AAA'}
              value={newClueDistance}
              onChangeText={setNewClueDistance}
              keyboardType="number-pad"
            />
            <Text style={[styles.addClueMetersText, isDark ? styles.textWhite : styles.textBlack]}>meters</Text>
          </View>
          <TextInput
            style={[styles.addClueTextArea, isDark ? styles.inputDark : styles.inputLight]}
            placeholder="Clue message (e.g. Look under the red brick wall)"
            placeholderTextColor={isDark ? '#555' : '#AAA'}
            value={newClueText}
            onChangeText={setNewClueText}
            multiline
            numberOfLines={2}
          />
          <TouchableOpacity
            style={styles.addClueSubmitBtn}
            onPress={handleAddProximityClue}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={18} color="#0F0F0F" style={{ marginRight: 6 }} />
            <Text style={styles.addClueSubmitBtnText}>Add Proximity Clue</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Validation Method Selector */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
          Validation Method <Text style={styles.required}>*</Text>
        </Text>
        <View style={[styles.segmentContainer, isDark ? styles.segmentDark : styles.segmentLight]}>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              validationType === 'code' && styles.segmentActive,
            ]}
            onPress={() => setValue('validationType', 'code')}
            activeOpacity={0.8}
          >
            <Ionicons name="key" size={16} color={validationType === 'code' ? '#FFFFFF' : '#8E8E93'} />
            <Text style={[styles.segmentText, validationType === 'code' ? styles.segmentTextActive : { color: isDark ? '#8E8E93' : '#666' }]}>
              Secret Code
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              validationType === 'ar' && styles.segmentActive,
            ]}
            onPress={() => setValue('validationType', 'ar')}
            activeOpacity={0.8}
          >
            <Ionicons name="scan-outline" size={16} color={validationType === 'ar' ? '#FFFFFF' : '#8E8E93'} />
            <Text style={[styles.segmentText, validationType === 'ar' ? styles.segmentTextActive : { color: isDark ? '#8E8E93' : '#666' }]}>
              Image Scan
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Validation Options Switch */}
      {validationType === 'code' ? (
        <View>
          {/* Secret Code Inputs */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
              Secret Code <Text style={styles.required}>*</Text>
            </Text>
            <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
              Hunters must enter this code to successfully complete the hunt.
            </Text>
            <Controller
              control={control}
              name="secretCode"
              rules={{
                required: 'Secret code is required',
                minLength: { value: 3, message: 'At least 3 characters' },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  placeholder="e.g. HIDDEN-TREASURE-99"
                  placeholderTextColor={isDark ? '#555' : '#AAA'}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
              )}
            />
            {errors.secretCode && (
              <Text style={styles.error}>{(errors.secretCode.message as string)}</Text>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
              Confirm Secret Code <Text style={styles.required}>*</Text>
            </Text>
            <Controller
              control={control}
              name="secretCodeConfirm"
              rules={{
                required: 'Please confirm the code',
                validate: (val?: string, formValues?: ContestFormData) =>
                  val === formValues?.secretCode || 'Codes do not match',
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  placeholder="Re-enter the secret code"
                  placeholderTextColor={isDark ? '#555' : '#AAA'}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
              )}
            />
            {errors.secretCodeConfirm && (
              <Text style={styles.error}>{(errors.secretCodeConfirm.message as string)}</Text>
            )}
          </View>

          {/* Info Box */}
          <View style={[styles.infoBox, isDark ? styles.infoBoxDark : styles.infoBoxLight]}>
            <Text style={styles.infoEmoji}>💡</Text>
            <Text style={[styles.infoText, isDark ? styles.textMuted : styles.textMutedLight]}>
              Hunters will physically look for the spot, find your written code, and enter it to claim victory.
            </Text>
          </View>
        </View>
      ) : (
        <View>
          {/* AR Target Image Upload */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
              Scan Target Photo <Text style={styles.required}>*</Text>
            </Text>
            <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
              Take a high-contrast, clear photo of a poster, sign, or logo to use as the scan trigger.
            </Text>

            {arAnchorImageUri ? (
              <View>
                <View style={styles.arPreviewContainer}>
                  <Image source={{ uri: arAnchorImageUri }} style={styles.arPreview} />
                  <TouchableOpacity
                    style={styles.removeArBtn}
                    onPress={() => {
                      setValue('arAnchorImageUri', undefined);
                      setValue('arVerified', false);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Verification Status Banner */}
                <View style={[styles.verificationBox, isDark ? styles.vBoxDark : styles.vBoxLight]}>
                  <View style={styles.vStatusRow}>
                    <Ionicons
                      name={arVerified ? "checkmark-circle" : "alert-circle"}
                      size={20}
                      color={arVerified ? "#34C759" : "#FF9500"}
                    />
                    <Text style={[styles.vStatusText, { color: arVerified ? "#34C759" : "#FF9500" }]}>
                      {arVerified ? "Target Photo Verified" : "Verification Required"}
                    </Text>
                  </View>
                  <Text style={[styles.vHelpText, isDark ? styles.textMuted : styles.textMutedLight]}>
                    {arVerified
                      ? "This target successfully passed camera scan check."
                      : "Point your camera at this target to verify it works as a tracker."}
                  </Text>
                  <TouchableOpacity
                    style={[styles.verifyButton, arVerified ? styles.btnVerified : styles.btnVerifyPending]}
                    onPress={() => setModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={arVerified ? "refresh-outline" : "scan-outline"} size={16} color="#FFFFFF" />
                    <Text style={styles.verifyButtonText}>
                      {arVerified ? "Re-Test Target Scan" : "Scan & Verify Target"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.singlePhotoButton, isDark ? styles.photoBtnDark : styles.photoBtnLight]}
                onPress={() => setInstructionsModalVisible(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="camera" size={28} color="#FF6B35" />
                <Text style={[styles.singlePhotoBtnText, isDark ? styles.textWhite : styles.textBlack]}>
                  Capture Target Photo
                </Text>
                <Text style={[styles.singlePhotoBtnSub, isDark ? styles.textMuted : styles.textMutedLight]}>
                  Take a live photo of the scan image trigger
                </Text>
              </TouchableOpacity>
            )}
            {errors.arAnchorImageUri && (
              <Text style={styles.error}>{(errors.arAnchorImageUri.message as string) || 'Anchor image is required'}</Text>
            )}
          </View>

          {/* Overlay Text */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, isDark ? styles.textWhite : styles.textBlack]}>
              Overlay Success Message <Text style={styles.required}>*</Text>
            </Text>
            <Text style={[styles.hint, isDark ? styles.textMuted : styles.textMutedLight]}>
              Enter the message that will hover in 3D space when the image target is scanned.
            </Text>
            <Controller
              control={control}
              name="arText"
              rules={{
                required: 'Overlay success message is required',
                minLength: { value: 3, message: 'At least 3 characters' },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  placeholder="e.g. Congratulations! You found the golden target!"
                  placeholderTextColor={isDark ? '#555' : '#AAA'}
                />
              )}
            />
            {errors.arText && (
              <Text style={styles.error}>{(errors.arText.message as string)}</Text>
            )}
          </View>

          {/* Info Box */}
          <View style={[styles.infoBox, isDark ? styles.infoBoxDark : styles.infoBoxLight]}>
            <Text style={styles.infoEmoji}>🚀</Text>
            <Text style={[styles.infoText, isDark ? styles.textMuted : styles.textMutedLight]}>
              The scanner detects the image target in the real-world and overlays the 3D text right above it!
            </Text>
          </View>
        </View>
      )}

      {/* Target Instructions Modal */}
      {instructionsModalVisible && (
        <Modal
          animationType="fade"
          transparent={true}
          visible={instructionsModalVisible}
          onRequestClose={() => setInstructionsModalVisible(false)}
        >
          <View style={styles.infoModalOverlay}>
            <View style={[styles.infoModalContent, isDark ? styles.infoModalDark : styles.infoModalLight]}>
              <Text style={[styles.infoModalTitle, isDark ? styles.textWhite : styles.textBlack]}>
                Scan Target Requirements 📸
              </Text>
              <Text style={[styles.infoModalDesc, isDark ? styles.textMuted : styles.textMutedLight]}>
                For reliable scan detection, you must take a photo of a flat 2D image. Avoid 3D objects as they will fail detection.
              </Text>

              {/* Comparison Row */}
              <View style={styles.comparisonRow}>
                <View style={styles.comparisonColumn}>
                  <Image
                    source={require('@/assets/images/ar_do_this.png')}
                    style={styles.comparisonImage}
                  />
                  <Text style={[styles.comparisonLabel, { color: '#34C759' }]}>
                    ✅ DO THIS
                  </Text>
                  <Text style={[styles.comparisonSub, isDark ? styles.textMuted : styles.textMutedLight]}>
                    Flat 2D posters, signs, or prints
                  </Text>
                </View>

                <View style={styles.comparisonColumn}>
                  <Image
                    source={require('@/assets/images/ar_not_this.png')}
                    style={styles.comparisonImage}
                  />
                  <Text style={[styles.comparisonLabel, { color: '#FF3B30' }]}>
                    ❌ NOT THIS
                  </Text>
                  <Text style={[styles.comparisonSub, isDark ? styles.textMuted : styles.textMutedLight]}>
                    3D items, cups, keys, or trees
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnCancel, isDark ? styles.modalBtnDark : styles.modalBtnLight]}
                  onPress={() => setInstructionsModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalBtnCancelText, isDark ? styles.textWhite : styles.textBlack]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalBtnConfirm}
                  onPress={() => {
                    setInstructionsModalVisible(false);
                    // Brief delay so modal closes before camera screen launches
                    setTimeout(() => {
                      handleTakeAnchorPhoto();
                    }, 300);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalBtnConfirmText}>Launch Camera</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Scan Test Verification Modal */}
      {modalVisible && arAnchorImageUri && (
        <Modal
          animationType="slide"
          transparent={false}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Test Image Scan</Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Viro AR Scene Navigator */}
            <View style={styles.arNavigatorContainer}>
              <ViroARSceneNavigator
                autofocus={true}
                initialScene={{
                  scene: AnchorTestScene,
                }}
                style={{ flex: 1 }}
              />
            </View>

            {/* Scan Overlay Instructions */}
            <View style={styles.scanInstructionOverlay}>
              <Text style={styles.scanInstructionText}>
                Point your camera directly at the target photo to test detection.
              </Text>
              
              {/* Dev/Testing Simulator Bypass Option */}
              <TouchableOpacity
                style={styles.bypassBtn}
                onPress={() => {
                  setValue('arVerified', true);
                  setModalVisible(false);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.bypassBtnText}>Bypass Scan (Dev Mode)</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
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
    marginBottom: 24,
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
    paddingHorizontal: 10,
  },
  fieldGroup: {
    marginBottom: 20,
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
  segmentContainer: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
  },
  segmentDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  segmentLight: {
    backgroundColor: '#F3F3F3',
    borderColor: '#E0E0E0',
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 8,
  },
  segmentActive: {
    backgroundColor: '#FF6B35',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  textArea: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    fontSize: 15,
    lineHeight: 22,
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
  error: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  arPreviewContainer: {
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: '#FF6B3540',
  },
  arPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeArBtn: {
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
  infoBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    gap: 10,
    alignItems: 'flex-start',
    marginTop: 4,
  },
  infoBoxDark: {
    backgroundColor: '#FF6B350D',
    borderWidth: 1,
    borderColor: '#FF6B3520',
  },
  infoBoxLight: {
    backgroundColor: '#FFF8F5',
    borderWidth: 1,
    borderColor: '#FFE0D0',
  },
  infoEmoji: {
    fontSize: 16,
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  verificationBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  vBoxDark: {
    backgroundColor: '#1C1C1E',
    borderColor: '#2C2C2E',
  },
  vBoxLight: {
    backgroundColor: '#F2F2F7',
    borderColor: '#E5E5EA',
  },
  vStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  vStatusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  vHelpText: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  verifyButton: {
    flexDirection: 'row',
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnVerified: {
    backgroundColor: '#34C759',
  },
  btnVerifyPending: {
    backgroundColor: '#FF6B35',
  },
  verifyButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  modalHeader: {
    flexDirection: 'row',
    height: 56,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  modalCloseBtn: {
    padding: 8,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  arNavigatorContainer: {
    flex: 1,
  },
  scanInstructionOverlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
    gap: 12,
  },
  scanInstructionText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    overflow: 'hidden',
  },
  bypassBtn: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  bypassBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  infoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  infoModalContent: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
  },
  infoModalDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  infoModalLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
  },
  infoModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  infoModalDesc: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  comparisonRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  comparisonColumn: {
    flex: 1,
    alignItems: 'center',
  },
  comparisonImage: {
    width: '100%',
    height: 110,
    borderRadius: 14,
    marginBottom: 8,
    resizeMode: 'cover',
  },
  comparisonLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  comparisonSub: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtnCancel: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalBtnDark: {
    borderColor: '#333',
    backgroundColor: '#1E1E1E',
  },
  modalBtnLight: {
    borderColor: '#E0E0E0',
    backgroundColor: '#F8F8F8',
  },
  modalBtnCancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalBtnConfirm: {
    flex: 2,
    height: 48,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnConfirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  textMuted: { color: '#8E8E93' },
  textMutedLight: { color: '#666666' },
  cluesListContainer: {
    gap: 8,
    marginBottom: 12,
  },
  clueItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  clueCardDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
  },
  clueCardLight: {
    backgroundColor: '#F8F8F8',
    borderColor: '#E0E0E0',
  },
  clueItemInfo: {
    flex: 1,
    marginRight: 10,
  },
  clueDistanceTag: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 2,
  },
  clueItemText: {
    fontSize: 13,
    lineHeight: 18,
  },
  deleteClueBtn: {
    padding: 6,
  },
  addClueForm: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  addFormDark: {
    backgroundColor: '#FF6B3508',
    borderColor: '#FF6B3520',
  },
  addFormLight: {
    backgroundColor: '#FFF8F5',
    borderColor: '#FFE0D0',
  },
  addClueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addClueDistInput: {
    width: 140,
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  addClueMetersText: {
    fontSize: 13,
    fontWeight: '500',
  },
  addClueTextArea: {
    height: 60,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  addClueSubmitBtn: {
    backgroundColor: '#FF6B35',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 8,
  },
  addClueSubmitBtnText: {
    color: '#0F0F0F',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
