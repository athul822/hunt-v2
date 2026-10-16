import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { useSettings } from '@/contexts/SettingsContext';
import { useAuthStore } from '@/stores/authStore';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Switch,
  useColorScheme,
} from 'react-native';

export default function Settings() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const { occlusionEnabled, setOcclusionEnabled, occlusionSupported } = useSettings();
  const { user, profile, signOut } = useAuthStore();

  const occlusionUnsupported = occlusionSupported === false;

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
      ]
    );
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView
        style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}
        contentContainerStyle={styles.contentContainer}
      >
        {/* User Profile Card */}
        {profile && (
          <View style={[styles.profileSection, isDark ? styles.cardDark : styles.cardLight]}>
            <View style={styles.avatar}>
              <Text style={[styles.avatarText, profile.avatar_url ? { fontSize: 38 } : null]}>
                {profile.avatar_url || (profile.display_name ? profile.display_name[0].toUpperCase() : '?')}
              </Text>
            </View>
            <Text style={[styles.displayName, isDark ? styles.textWhite : styles.textBlack]}>
              {profile.display_name || 'Explorer'}
            </Text>
            <Text style={styles.username}>@{profile.username}</Text>
            {user?.email ? (
              <Text style={[styles.email, isDark ? styles.textMutedDark : styles.textMutedLight]}>
                {user.email}
              </Text>
            ) : null}
          </View>
        )}

        {/* AR Settings Section */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionHeader, isDark ? styles.textMutedDark : styles.textMutedLight]}>
            AR SETTINGS
          </Text>
        </View>

        <View style={[styles.settingCard, isDark ? styles.cardDark : styles.cardLight]}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingTitle, isDark ? styles.textWhite : styles.textBlack]}>
                Depth Occlusion
              </Text>
              <Text style={[styles.settingSubtitle, isDark ? styles.textMutedDark : styles.textMutedLight]}>
                {occlusionUnsupported
                  ? 'Depth-based occlusion is not supported on this device'
                  : 'Enable depth-based occlusion for AR objects'}
              </Text>
            </View>
            <Switch
              value={occlusionEnabled}
              onValueChange={setOcclusionEnabled}
              disabled={occlusionUnsupported}
              trackColor={{ false: isDark ? '#3A3A3C' : '#D1D1D6', true: '#FF6B35' }}
              thumbColor={occlusionEnabled ? '#FFFFFF' : '#F4F3F4'}
            />
          </View>
        </View>

        {/* Sign Out Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut} activeOpacity={0.8}>
            <Text style={styles.signOutButtonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  bgDark: {
    backgroundColor: '#0F0F0F',
  },
  bgLight: {
    backgroundColor: '#F2F2F7',
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 28,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  cardDark: {
    backgroundColor: '#161616',
    borderColor: '#222222',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  displayName: {
    fontSize: 19,
    fontWeight: 'bold',
  },
  username: {
    fontSize: 14,
    color: '#FF6B35',
    marginTop: 2,
    fontWeight: '600',
  },
  email: {
    fontSize: 12,
    marginTop: 4,
  },
  sectionHeaderContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 8,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  settingCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  settingSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  buttonContainer: {
    paddingHorizontal: 16,
    marginTop: 36,
  },
  signOutButton: {
    height: 50,
    backgroundColor: '#FF3B30',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  signOutButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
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
