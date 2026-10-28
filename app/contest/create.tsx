import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  useColorScheme,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StepBasics } from '@/components/contest/StepBasics';
import { StepLocation } from '@/components/contest/StepLocation';
import { StepTreasurePhoto } from '@/components/contest/StepTreasurePhoto';
import { StepCheckpoints } from '@/components/contest/StepCheckpoints';
import { StepClue } from '@/components/contest/StepClue';
import { StepValidation } from '@/components/contest/StepValidation';
import { StepReview } from '@/components/contest/StepReview';
import { ContestFormData, computeDifficulty, DIFFICULTY_CONFIG } from '@/types/contest';
import { DifficultyBadge } from '@/components/contest/DifficultyBadge';
import { useAuthStore } from '@/stores/authStore';
import { createContest } from '@/lib/contests';

/** Build steps array based on game type */
function buildSteps(gameType: 'direct' | 'checkpoint') {
  const base = [
    { key: 'basics', label: 'Format', emoji: '🎯' },
    { key: 'location', label: 'Location', emoji: '📍' },
    { key: 'photo', label: 'Photo', emoji: '📸' },
  ];
  if (gameType === 'checkpoint') {
    base.push({ key: 'checkpoints', label: 'Points', emoji: '🗺️' });
  }
  base.push(
    { key: 'clue', label: 'Clues', emoji: '🔑' },
    { key: 'validation', label: 'Verify', emoji: '🔐' },
    { key: 'review', label: 'Review', emoji: '🏆' },
  );
  return base;
}

export default function CreateContestScreen() {
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const [currentStep, setCurrentStep] = useState(0);
  const [hasProgressed, setHasProgressed] = useState(false);
  const { user } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);

  const {
    control, handleSubmit, watch, trigger, setValue, setError, clearErrors,
    formState: { errors },
  } = useForm<ContestFormData>({
    defaultValues: {
      name: '',
      game_type: 'direct',
      checkpointOrder: 'sequential',
      checkpoints: [],
      maxParticipants: 10,
      clue: '',
      validationType: 'code',
      secretCode: '',
      secretCodeConfirm: '',
      treasurePhotoUri: '',
      radius: 500,
      arVerified: false,
      proximityClues: [],
    },
  });

  const formValues = watch();
  const gameType = watch('game_type') || 'direct';
  const STEPS = buildSteps(gameType);

  // ── difficulty calculation ──────────────────────────────────────────────
  const difficulty = computeDifficulty(formValues);

  const handleDifficultyPress = () => {
    const isDifficultyDisabled = !hasProgressed && currentStep === 0;
    if (isDifficultyDisabled) {
      Alert.alert(
        '🎯 Hunt Difficulty',
        'Difficulty is currently unset.\n\nAs you choose your hunt format, search area, checkpoints, and verification method, the difficulty stars (Easy ★☆☆, Medium ★★☆, or Hard ★★★) will be calculated and updated automatically.',
        [{ text: 'Got it' }]
      );
    } else {
      const config = DIFFICULTY_CONFIG[difficulty];
      Alert.alert(
        `🎯 Difficulty: ${config.label} (${config.stars}/3 Stars)`,
        `${config.description}\n\n• Easy (★☆☆): Direct navigation with code verification\n• Medium (★★☆): AR scanning, multi-waypoint route, or wider search radius\n• Hard (★★★): Sequential checkpoints, 4+ stops, or wide-area AR verification`,
        [{ text: 'Got it' }]
      );
    }
  };

  // ── step key → index helpers ────────────────────────────────────────────
  const currentKey = STEPS[currentStep]?.key;
  const isLastStep = currentStep === STEPS.length - 1;

  // ── step validity check ─────────────────────────────────────────────────
  const isStepValid = (): boolean => {
    switch (currentKey) {
      case 'basics': {
        const maxP = watch('maxParticipants') || 0;
        const gt = watch('game_type');
        return maxP >= 2 && !!gt;
      }
      case 'location': {
        const lat = watch('latitude');
        const lng = watch('longitude');
        return !!lat && !!lng;
      }
      case 'photo': {
        const photo = watch('treasurePhotoUri');
        return !!photo;
      }
      case 'checkpoints': {
        const cps = watch('checkpoints') || [];
        return cps.length >= 2 && cps.every((cp) => cp.clue.trim().length > 0);
      }
      case 'clue': {
        const clue = watch('clue') || '';
        return clue.trim().length >= 10;
      }
      case 'validation': {
        const vType = watch('validationType') || 'code';
        if (vType === 'code') {
          const code = watch('secretCode') || '';
          const confirm = watch('secretCodeConfirm') || '';
          return code.trim().length >= 3 && code === confirm;
        } else {
          return !!watch('arAnchorImageUri') && (watch('arText') || '').trim().length >= 3 && !!watch('arVerified');
        }
      }
      case 'review': {
        const name = watch('name') || '';
        return name.trim().length >= 3;
      }
      default:
        return false;
    }
  };

  // ── step advancement logic ───────────────────────────────────────────────
  const handleNext = async () => {
    switch (currentKey) {
      case 'basics': {
        const isValid = await trigger(['game_type', 'maxParticipants']);
        if (isValid) {
          setHasProgressed(true);
          setCurrentStep((p) => p + 1);
        }
        break;
      }
      case 'location': {
        const lat = watch('latitude');
        const lng = watch('longitude');
        if (!lat || !lng) {
          setError('latitude', { type: 'required', message: 'Please drop a pin on the map' });
          return;
        }
        clearErrors('latitude');
        setCurrentStep((p) => p + 1);
        break;
      }
      case 'photo': {
        const photo = watch('treasurePhotoUri');
        if (!photo) {
          setError('treasurePhotoUri', { type: 'required', message: 'Treasure photo is required' });
          return;
        }
        clearErrors('treasurePhotoUri');
        setCurrentStep((p) => p + 1);
        break;
      }
      case 'checkpoints': {
        const cps = watch('checkpoints') || [];
        if (cps.length < 2) {
          Alert.alert('Not Enough Checkpoints', 'Please add at least 2 checkpoints before continuing.');
          return;
        }
        const emptyClue = cps.find((cp) => !cp.clue.trim());
        if (emptyClue) {
          Alert.alert('Missing Clue', `Please add a clue for ${emptyClue.label}.`);
          return;
        }
        setCurrentStep((p) => p + 1);
        break;
      }
      case 'clue': {
        const isValid = await trigger(['clue']);
        if (isValid) setCurrentStep((p) => p + 1);
        break;
      }
      case 'validation': {
        const vType = watch('validationType') || 'code';
        let fieldsToValidate: (keyof ContestFormData)[];
        if (vType === 'code') {
          fieldsToValidate = ['secretCode', 'secretCodeConfirm'];
        } else {
          fieldsToValidate = ['arText'];
          if (!watch('arAnchorImageUri')) {
            setError('arAnchorImageUri', { type: 'required', message: 'AR Target Photo is required' });
            return;
          } else {
            clearErrors('arAnchorImageUri');
          }
          if (!watch('arVerified')) {
            setError('arAnchorImageUri', { type: 'required', message: 'You must scan and verify the Target Photo first' });
            return;
          } else {
            clearErrors('arAnchorImageUri');
          }
        }
        const isValid = await trigger(fieldsToValidate);
        if (isValid) setCurrentStep((p) => p + 1);
        break;
      }
      default:
        break;
    }
  };

  const handleBack = () => {
    if (currentStep === 0) {
      Alert.alert('Discard Hunt?', 'Your progress will be lost if you go back.', [
        { text: 'Keep Editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => router.back() },
      ]);
    } else {
      setCurrentStep((p) => Math.max(p - 1, 0));
    }
  };

  const onSubmit = async (data: ContestFormData) => {
    if (!user) { Alert.alert('Authentication Error', 'You must be logged in to publish a hunt.'); return; }
    setSubmitting(true);
    try {
      await createContest(data, user.id);
      Alert.alert(
        '🎉 Hunt Created!',
        `"${data.name}" is now live and ready for explorers!`,
        [{ text: 'Awesome!', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (err: any) {
      console.error('Error publishing contest:', err);
      Alert.alert('Failed to Publish Hunt', err.message || 'An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── step content renderer ────────────────────────────────────────────────
  const renderStepContent = () => {
    switch (currentKey) {
      case 'basics':
        return <StepBasics control={control} errors={errors} />;
      case 'location':
        return <StepLocation control={control} errors={errors} setValue={setValue} watch={watch} />;
      case 'photo':
        return <StepTreasurePhoto setValue={setValue} watch={watch} errors={errors} />;
      case 'checkpoints':
        return <StepCheckpoints control={control} errors={errors} setValue={setValue} watch={watch} />;
      case 'clue':
        return <StepClue control={control} errors={errors} setValue={setValue} watch={watch} />;
      case 'validation':
        return <StepValidation control={control} errors={errors} setValue={setValue} watch={watch} />;
      case 'review':
        return (
          <StepReview
            formData={formValues as any}
            control={control}
            errors={errors}
            setValue={setValue}
            watch={watch}
          />
        );
      default:
        return null;
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Create Hunt
        </Text>
        <TouchableOpacity
          onPress={handleDifficultyPress}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={`Hunt difficulty: ${!hasProgressed && currentStep === 0 ? 'Not set' : difficulty}`}
        >
          <DifficultyBadge
            difficulty={difficulty}
            disabled={!hasProgressed && currentStep === 0}
            size="sm"
          />
        </TouchableOpacity>
      </View>

      {/* Step Indicator */}
      <View style={styles.stepIndicator}>
        {STEPS.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          return (
            <React.Fragment key={step.key}>
              {index > 0 && (
                <View style={[
                  styles.stepLine,
                  isCompleted ? styles.stepLineActive : (isDark ? styles.stepLineDark : styles.stepLineLight),
                ]} />
              )}
              <TouchableOpacity
                style={styles.stepDot}
                activeOpacity={0.7}
                disabled={index >= currentStep}
                onPress={() => setCurrentStep(index)}
              >
                <View style={[
                  styles.dot,
                  isActive && (isDark ? styles.dotActiveDark : styles.dotActiveLight),
                  isCompleted && (isDark ? styles.dotCompletedDark : styles.dotCompletedLight),
                  !isActive && !isCompleted && (isDark ? styles.dotInactiveDark : styles.dotInactiveLight),
                ]}>
                  <Text style={[
                    styles.dotEmoji,
                    !isActive && !isCompleted && styles.dotEmojiInactive,
                  ]}>
                    {step.emoji}
                  </Text>
                  {isCompleted && (
                    <View style={[styles.completedBadge, isDark ? styles.badgeBorderDark : styles.badgeBorderLight]}>
                      <Ionicons name="checkmark" size={7} color="#FFF" />
                    </View>
                  )}
                </View>
                <Text style={[
                  styles.stepLabel,
                  isActive ? styles.stepLabelActive : isCompleted ? (isDark ? styles.stepLabelDoneDark : styles.stepLabelDoneLight) : (isDark ? styles.stepLabelMuted : styles.stepLabelMutedLight),
                ]}>
                  {step.label}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          );
        })}
      </View>

      {/* Step Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {renderStepContent()}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[styles.bottomBar, isDark ? styles.bottomBarDark : styles.bottomBarLight, { paddingBottom: insets.bottom + 12 }]}>
        {currentStep > 0 && (
          <TouchableOpacity
            style={[styles.btnSecondary, isDark ? styles.btnSecDark : styles.btnSecLight]}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={18} color={isDark ? '#CCC' : '#555'} />
            <Text style={[styles.btnSecText, isDark ? { color: '#CCC' } : { color: '#555' }]}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.btnPrimary,
            currentStep === 0 && { flex: 1 },
            !isStepValid() && (isDark ? styles.btnDisabledDark : styles.btnDisabledLight),
          ]}
          onPress={isLastStep ? handleSubmit(onSubmit) : handleNext}
          activeOpacity={0.8}
          disabled={!isStepValid()}
        >
          <Text style={styles.btnPrimText}>{isLastStep ? 'Publish Hunt' : 'Continue'}</Text>
          {!isLastStep && <Ionicons name="chevron-forward" size={18} color="#FFF" />}
        </TouchableOpacity>
      </View>

      {submitting && (
        <View style={styles.submittingOverlay}>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={styles.submittingText}>Uploading photos and publishing hunt...</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bgDark: { backgroundColor: '#0F0F0F' },
  bgLight: { backgroundColor: '#FAFAF8' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  topBarTitle: { fontSize: 17, fontWeight: 'bold' },
  stepIndicator: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 14 },
  stepDot: { alignItems: 'center', gap: 5 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  dotActiveDark: { backgroundColor: 'rgba(255, 107, 53, 0.20)', borderWidth: 2, borderColor: '#FF6B35' },
  dotActiveLight: { backgroundColor: 'rgba(255, 107, 53, 0.12)', borderWidth: 2, borderColor: '#FF6B35' },
  dotCompletedDark: { backgroundColor: 'rgba(52, 199, 89, 0.18)', borderWidth: 1.5, borderColor: '#34C759' },
  dotCompletedLight: { backgroundColor: 'rgba(52, 199, 89, 0.12)', borderWidth: 1.5, borderColor: '#34C759' },
  dotInactiveDark: { backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#2E2E2E' },
  dotInactiveLight: { backgroundColor: '#F0F0F0', borderWidth: 1, borderColor: '#E0E0E0' },
  dotEmoji: { fontSize: 15 },
  dotEmojiInactive: { opacity: 0.4 },
  completedBadge: { position: 'absolute', bottom: -2, right: -2, width: 13, height: 13, borderRadius: 6.5, backgroundColor: '#34C759', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  badgeBorderDark: { borderColor: '#0F0F0F' },
  badgeBorderLight: { borderColor: '#FAFAF8' },
  stepLine: { flex: 1, height: 2, marginTop: 15, marginHorizontal: 3, borderRadius: 1 },
  stepLineActive: { backgroundColor: '#34C759' },
  stepLineDark: { backgroundColor: '#2A2A2A' },
  stepLineLight: { backgroundColor: '#E0E0E0' },
  stepLabel: { fontSize: 9, fontWeight: '600' },
  stepLabelActive: { color: '#FF6B35', fontWeight: '700' },
  stepLabelDoneDark: { color: '#34C759' },
  stepLabelDoneLight: { color: '#28A745' },
  stepLabelMuted: { color: '#555555' },
  stepLabelMutedLight: { color: '#999999' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8 },
  bottomBar: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 14, gap: 12, borderTopWidth: 1 },
  bottomBarDark: { backgroundColor: '#161616', borderTopColor: '#222' },
  bottomBarLight: { backgroundColor: '#FFFFFF', borderTopColor: '#E5E5E5' },
  btnPrimary: { flex: 1, height: 50, backgroundColor: '#FF6B35', borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  btnDisabledDark: { backgroundColor: '#2C2C2E', opacity: 0.4 },
  btnDisabledLight: { backgroundColor: '#E5E5EA', opacity: 0.5 },
  btnPrimText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  btnSecondary: { height: 50, paddingHorizontal: 18, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1 },
  btnSecDark: { borderColor: '#333', backgroundColor: '#1A1A1A' },
  btnSecLight: { borderColor: '#E0E0E0', backgroundColor: '#F5F5F5' },
  btnSecText: { fontSize: 14, fontWeight: '600' },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  submittingOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', zIndex: 9999 },
  submittingText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', marginTop: 16 },
});
