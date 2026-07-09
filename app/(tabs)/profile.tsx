import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  useColorScheme,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { useAuthStore } from '@/stores/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '@/components/Header';

// Predefined 2D avatars (adventure/explorer themed emojis)
const PREDEFINED_AVATARS = [
  '🤠', '🥷', '🧑‍🚀', '🧙‍♂️', '🧟', '🦖', '🦊', '🐯', 
  '🐼', '🐨', '🦁', '🤖', '👻', '👽', '🦄', '🦇'
];

interface ProfileFormData {
  displayName: string;
  username: string;
}

export default function ProfileScreen() {
  const { user, profile, updateProfile } = useAuthStore();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  const [isEditing, setIsEditing] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(profile?.avatar_url || '🤠');
  const [isSaving, setIsSaving] = useState(false);

  const { control, handleSubmit, reset, formState: { errors } } = useForm<ProfileFormData>({
    defaultValues: {
      displayName: profile?.display_name || '',
      username: profile?.username || '',
    }
  });

  const onEditPress = () => {
    reset({
      displayName: profile?.display_name || '',
      username: profile?.username || '',
    });
    setSelectedAvatar(profile?.avatar_url || '🤠');
    setIsEditing(true);
  };

  const onCancelPress = () => {
    setIsEditing(false);
  };

  const onSubmit = async (data: ProfileFormData) => {
    setIsSaving(true);
    try {
      const success = await updateProfile({
        display_name: data.displayName.trim() || null,
        username: data.username.trim().toLowerCase(),
        avatar_url: selectedAvatar,
      });

      if (success) {
        setIsEditing(false);
        Alert.alert('Success', 'Profile updated successfully.');
      } else {
        Alert.alert('Update Failed', 'Username may already be taken.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 40 }
        ]}
        keyboardShouldPersistTaps="handled"
      >
        
        {/* Header */}
        <Header
          subtitle={isEditing ? "Modify your details" : "Account details"}
          title={isEditing ? "Edit Profile" : "Explorer Profile"}
          rightElement={
            !isEditing ? (
              <TouchableOpacity 
                style={styles.settingsButton}
                onPress={() => router.push('/settings')}
              >
                <Text style={styles.settingsButtonText}>⚙️ Settings</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />

        {/* Profile Card */}
        <View style={[styles.profileCard, isDark ? styles.cardDark : styles.cardLight]}>
          
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            {isEditing ? (
              <View style={styles.horizontalSelectorContainer}>
                <Text style={[styles.fieldLabel, isDark ? styles.textWhite : styles.textBlack, { textAlign: 'center', marginBottom: 12 }]}>
                  Swipe & Select Your Explorer Avatar
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.avatarScrollContent}
                  style={styles.avatarScrollView}
                >
                  {PREDEFINED_AVATARS.map((avatar) => {
                    const isSelected = selectedAvatar === avatar;
                    return (
                      <TouchableOpacity
                        key={avatar}
                        style={[
                          styles.avatarCircle,
                          isSelected ? styles.avatarCircleSelected : styles.avatarCircleUnselected,
                          isSelected 
                            ? {} 
                            : (isDark ? styles.circleDark : styles.circleLight)
                        ]}
                        onPress={() => setSelectedAvatar(avatar)}
                        activeOpacity={0.8}
                      >
                        <Text style={isSelected ? styles.avatarEmojiSelected : styles.avatarEmojiUnselected}>
                          {avatar}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            ) : (
              /* VIEW MODE AVATAR */
              <View style={styles.avatarContainer}>
                <View style={styles.avatarBig}>
                  <Text style={styles.avatarBigText}>{selectedAvatar}</Text>
                </View>
              </View>
            )}
          </View>

          {isEditing ? (
            /* EDITING MODE FORM */
            <View style={styles.form}>

              {/* Display Name Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, isDark ? styles.textWhite : styles.textBlack]}>
                  Display Name
                </Text>
                <Controller
                  control={control}
                  name="displayName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      placeholder="Display Name"
                      placeholderTextColor="#777"
                    />
                  )}
                />
              </View>

              {/* Username Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.fieldLabel, isDark ? styles.textWhite : styles.textBlack]}>
                  Username *
                </Text>
                <Controller
                  control={control}
                  rules={{
                    required: 'Username is required',
                    minLength: { value: 3, message: 'Username must be at least 3 characters' },
                    pattern: {
                      value: /^[a-zA-Z0-9_]+$/,
                      message: 'Only letters, numbers, and underscores allowed'
                    }
                  }}
                  name="username"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, isDark ? styles.inputDark : styles.inputLight]}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder="username"
                      placeholderTextColor="#777"
                    />
                  )}
                />
                {errors.username && (
                  <Text style={styles.errorText}>{errors.username.message}</Text>
                )}
              </View>

              {/* Edit Mode Buttons */}
              <View style={styles.editButtonsRow}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnCancel]}
                  onPress={onCancelPress}
                  disabled={isSaving}
                >
                  <Text style={styles.btnCancelText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.btn, styles.btnSave]}
                  onPress={handleSubmit(onSubmit)}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color="#0F0F0F" />
                  ) : (
                    <Text style={styles.btnSaveText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>

            </View>
          ) : (
            /* VIEW MODE PROFILE */
            <View style={styles.profileDetails}>
              <Text style={[styles.displayName, isDark ? styles.textWhite : styles.textBlack]}>
                {profile?.display_name || 'Explorer'}
              </Text>
              <Text style={styles.username}>@{profile?.username}</Text>
              <Text style={[styles.email, isDark ? styles.textMutedDark : styles.textMutedLight]}>
                {user?.email}
              </Text>

              <TouchableOpacity style={styles.editButton} onPress={onEditPress}>
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            </View>
          )}

        </View>

        {/* Stats Grid */}
        {!isEditing && (
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, isDark ? styles.cardDark : styles.cardLight]}>
              <Text style={styles.statEmoji}>🗺️</Text>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Hunts Joined</Text>
            </View>
            <View style={[styles.statCard, isDark ? styles.cardDark : styles.cardLight]}>
              <Text style={styles.statEmoji}>✨</Text>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Treasures Found</Text>
            </View>
          </View>
        )}

      </ScrollView>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  settingsButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FF6B351A',
    borderRadius: 14,
  },
  settingsButtonText: {
    color: '#FF6B35',
    fontWeight: 'bold',
    fontSize: 13,
  },
  profileCard: {
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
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
    shadowRadius: 5,
    elevation: 2,
  },
  avatarSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarContainer: {
    alignItems: 'center',
  },
  avatarBig: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FF6B351F',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FF6B35',
  },
  avatarBigText: {
    fontSize: 54,
  },
  horizontalSelectorContainer: {
    width: '100%',
    alignItems: 'center',
  },
  avatarScrollView: {
    width: '100%',
    height: 100,
  },
  avatarScrollContent: {
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  avatarCircle: {
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  avatarCircleSelected: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#FF6B35',
    backgroundColor: '#FF6B351F',
  },
  avatarCircleUnselected: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    opacity: 0.6,
  },
  circleDark: {
    borderColor: '#333333',
    backgroundColor: '#1E1E1E',
  },
  circleLight: {
    borderColor: '#E5E5E5',
    backgroundColor: '#FAFAF8',
  },
  avatarEmojiSelected: {
    fontSize: 40,
  },
  avatarEmojiUnselected: {
    fontSize: 24,
  },
  profileDetails: {
    alignItems: 'center',
    width: '100%',
  },
  displayName: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  username: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '600',
    marginTop: 4,
  },
  email: {
    fontSize: 14,
    marginTop: 6,
  },
  editButton: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 20,
    width: '80%',
    alignItems: 'center',
  },
  editButtonText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 15,
  },
  form: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 16,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  inputDark: {
    backgroundColor: '#1E1E1E',
    borderColor: '#333333',
    color: '#FFFFFF',
  },
  inputLight: {
    backgroundColor: '#FAFAF8',
    borderColor: '#CCCCCC',
    color: '#1A1A1A',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 4,
  },
  editButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    backgroundColor: '#8E8E9322',
    marginRight: 10,
  },
  btnCancelText: {
    color: '#8E8E93',
    fontWeight: 'bold',
  },
  btnSave: {
    backgroundColor: '#FF6B35',
    marginLeft: 10,
  },
  btnSaveText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 6,
    borderWidth: 1,
  },
  statEmoji: {
    fontSize: 24,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 2,
    fontWeight: '500',
  },
  textWhite: {
    color: '#FFFFFF',
  },
  textBlack: {
    color: '#1A1A1A',
  },
  textMutedDark: {
    color: '#8E8E93',
  },
  textMutedLight: {
    color: '#666666',
  },
});
