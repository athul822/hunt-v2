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
import { StepClue } from '@/components/contest/StepClue';
import { StepReview } from '@/components/contest/StepReview';
import { ContestFormData } from '@/types/contest';
import { useAuthStore } from '@/stores/authStore';
import { createContest } from '@/lib/contests';

const STEPS = [
  { key: 'basics', label: 'Basics', emoji: '📋' },
  { key: 'location', label: 'Location', emoji: '📍' },
  { key: 'clue', label: 'Clue & Code', emoji: '🔑' },
  { key: 'review', label: 'Review', emoji: '✅' },
];

export default function CreateContestScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const [currentStep, setCurrentStep] = useState(0);
  const { user } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    trigger,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ContestFormData>({
    defaultValues: {
      name: '',
      difficulty: 'medium',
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

  const isStepValid = () => {
    switch (currentStep) {
      case 0: {
        const name = watch('name') || '';
        const maxParticipants = watch('maxParticipants') || 0;
        return name.trim().length >= 3 && maxParticipants >= 2;
      }
      case 1: {
        const lat = watch('latitude');
        const lng = watch('longitude');
        const photo = watch('treasurePhotoUri');
        return !!lat && !!lng && !!photo;
      }
      case 2: {
        const clue = watch('clue') || '';
        if (clue.trim().length < 10) return false;
        
        const vType = watch('validationType') || 'code';
        if (vType === 'code') {
          const code = watch('secretCode') || '';
          const confirm = watch('secretCodeConfirm') || '';
          return code.trim().length >= 3 && confirm.trim().length >= 3 && code === confirm;
        } else {
          const arAnchor = watch('arAnchorImageUri');
          const arText = watch('arText') || '';
          const arVerified = watch('arVerified') || false;
          return !!arAnchor && arText.trim().length >= 3 && !!arVerified;
        }
      }
      case 3:
        return true;
      default:
        return false;
    }
  };

  const handleNext = async () => {
    let fieldsToValidate: (keyof ContestFormData)[] = [];

    if (currentStep === 0) {
      fieldsToValidate = ['name', 'difficulty', 'maxParticipants'];
      const isValid = await trigger(fieldsToValidate);
      if (isValid) {
        setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
      }
    } else if (currentStep === 1) {
      // Validate location and photo
      const lat = watch('latitude');
      const lng = watch('longitude');
      const photo = watch('treasurePhotoUri');
      let hasError = false;

      if (!lat || !lng) {
        setError('latitude', { type: 'required', message: 'Please drop a pin on the map' });
        hasError = true;
      } else {
        clearErrors('latitude');
      }

      if (!photo) {
        setError('treasurePhotoUri', { type: 'required', message: 'Treasure photo is required' });
        hasError = true;
      } else {
        clearErrors('treasurePhotoUri');
      }

      if (!hasError) {
        setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
      }
    } else if (currentStep === 2) {
      const vType = watch('validationType') || 'code';
      if (vType === 'code') {
        fieldsToValidate = ['clue', 'secretCode', 'secretCodeConfirm'];
      } else {
        fieldsToValidate = ['clue', 'arText'];
        const arAnchor = watch('arAnchorImageUri');
        if (!arAnchor) {
          setError('arAnchorImageUri', { type: 'required', message: 'AR Target Photo is required' });
          return;
        } else {
          clearErrors('arAnchorImageUri');
        }

        const isVerified = watch('arVerified');
        if (!isVerified) {
          setError('arAnchorImageUri', { type: 'required', message: 'You must scan and verify the Target Photo first' });
          return;
        } else {
          clearErrors('arAnchorImageUri');
        }
      }
      const isValid = await trigger(fieldsToValidate);
      if (isValid) {
        setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
      }
    }
  };

  const handleBack = () => {
    if (currentStep === 0) {
      Alert.alert(
        'Discard Hunt?',
        'Your progress will be lost if you go back.',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => router.back() },
        ]
      );
    } else {
      setCurrentStep((prev) => Math.max(prev - 1, 0));
    }
  };

  const onSubmit = async (data: ContestFormData) => {
    if (!user) {
      Alert.alert('Authentication Error', 'You must be logged in to publish a hunt.');
      return;
    }

    setSubmitting(true);
    try {
      await createContest(data, user.id);
      Alert.alert(
        '🎉 Hunt Created!',
        `"${data.name}" is now live and ready for explorers to discover!`,
        [{ text: 'Awesome!', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (err: any) {
      console.error('Error publishing contest:', err);
      Alert.alert(
        'Failed to Publish Hunt',
        err.message || 'An unexpected error occurred while saving the contest. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <StepBasics control={control} errors={errors} />;
      case 1:
        return (
          <StepLocation
            control={control}
            errors={errors}
            setValue={setValue}
            watch={watch}
          />
        );
      case 2:
        return (
          <StepClue
            control={control}
            errors={errors}
            setValue={setValue}
            watch={watch}
          />
        );
      case 3:
        return <StepReview formData={formValues} />;
      default:
        return null;
    }
  };

  const isLastStep = currentStep === STEPS.length - 1;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons
            name="chevron-back"
            size={22}
            color={isDark ? '#FFFFFF' : '#1A1A1A'}
          />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, isDark ? styles.textWhite : styles.textBlack]}>
          Create Hunt
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Step Indicator */}
      <View style={styles.stepIndicator}>
        {STEPS.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          return (
            <React.Fragment key={step.key}>
              {index > 0 && (
                <View
                  style={[
                    styles.stepLine,
                    isCompleted ? styles.stepLineActive : (isDark ? styles.stepLineDark : styles.stepLineLight),
                  ]}
                />
              )}
              <View style={styles.stepDot}>
                <View
                  style={[
                    styles.dot,
                    isActive && styles.dotActive,
                    isCompleted && styles.dotCompleted,
                    !isActive && !isCompleted && (isDark ? styles.dotDark : styles.dotLight),
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={14} color="#FFF" />
                  ) : (
                    <Text style={[
                      styles.dotText,
                      isActive ? { color: '#FFF' } : { color: isDark ? '#666' : '#AAA' },
                    ]}>
                      {index + 1}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isActive
                      ? styles.stepLabelActive
                      : (isDark ? styles.stepLabelMuted : styles.stepLabelMutedLight),
                  ]}
                >
                  {step.label}
                </Text>
              </View>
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
      <View
        style={[
          styles.bottomBar,
          isDark ? styles.bottomBarDark : styles.bottomBarLight,
          { paddingBottom: insets.bottom + 12 },
        ]}
      >
        {currentStep > 0 && (
          <TouchableOpacity
            style={[styles.btnSecondary, isDark ? styles.btnSecDark : styles.btnSecLight]}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={18} color={isDark ? '#CCC' : '#555'} />
            <Text style={[styles.btnSecText, isDark ? { color: '#CCC' } : { color: '#555' }]}>
              Back
            </Text>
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
          <Text style={styles.btnPrimText}>
            {isLastStep ? '🚀 Publish Hunt' : 'Continue'}
          </Text>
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
  container: {
    flex: 1,
  },
  bgDark: {
    backgroundColor: '#0F0F0F',
  },
  bgLight: {
    backgroundColor: '#FAFAF8',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
  },
  stepDot: {
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    backgroundColor: '#FF6B35',
  },
  dotCompleted: {
    backgroundColor: '#34C759',
  },
  dotDark: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#333',
  },
  dotLight: {
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#DDD',
  },
  dotText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginTop: 14,
    marginHorizontal: 6,
    borderRadius: 1,
  },
  stepLineActive: {
    backgroundColor: '#34C759',
  },
  stepLineDark: {
    backgroundColor: '#333',
  },
  stepLineLight: {
    backgroundColor: '#DDD',
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: '#FF6B35',
  },
  stepLabelMuted: {
    color: '#666',
  },
  stepLabelMutedLight: {
    color: '#AAA',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  bottomBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 12,
    borderTopWidth: 1,
  },
  bottomBarDark: {
    backgroundColor: '#161616',
    borderTopColor: '#222',
  },
  bottomBarLight: {
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E5E5E5',
  },
  btnPrimary: {
    flex: 1,
    height: 50,
    backgroundColor: '#FF6B35',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnDisabledDark: {
    backgroundColor: '#2C2C2E',
    opacity: 0.4,
  },
  btnDisabledLight: {
    backgroundColor: '#E5E5EA',
    opacity: 0.5,
  },
  btnPrimText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  btnSecondary: {
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
  },
  btnSecDark: {
    borderColor: '#333',
    backgroundColor: '#1A1A1A',
  },
  btnSecLight: {
    borderColor: '#E0E0E0',
    backgroundColor: '#F5F5F5',
  },
  btnSecText: {
    fontSize: 14,
    fontWeight: '600',
  },
  textWhite: { color: '#FFFFFF' },
  textBlack: { color: '#1A1A1A' },
  submittingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  submittingText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 16,
  },
});
