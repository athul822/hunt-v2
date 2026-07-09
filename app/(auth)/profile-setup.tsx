import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function ProfileSetupScreen() {
  const { user, profile, updateProfile } = useAuthStore();
  const router = useRouter();
  
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.user_metadata?.full_name || '');
      // Try to construct a default username from email
      const emailName = user.email ? user.email.split('@')[0] : '';
      setUsername(profile?.username || emailName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || '');
    }
  }, [user, profile]);

  const handleSubmit = async () => {
    if (!username.trim()) {
      Alert.alert('Validation Error', 'Username is required.');
      return;
    }
    
    if (username.length < 3) {
      Alert.alert('Validation Error', 'Username must be at least 3 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await updateProfile({
        display_name: displayName.trim() || null,
        username: username.trim().toLowerCase(),
      });

      if (success) {
        // Redirect to homepage
        router.replace('/');
      } else {
        Alert.alert('Update Failed', 'Failed to update profile. The username might already be taken.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Set Up Profile</Text>
            <Text style={styles.subtitle}>Complete your explorer profile to get started.</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Display Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Explorer Name"
                placeholderTextColor="#666"
                value={displayName}
                onChangeText={setDisplayName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username *</Text>
              <TextInput
                style={styles.input}
                placeholder="username"
                placeholderTextColor="#666"
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
              />
              <Text style={styles.helperText}>
                Usernames can only contain letters, numbers, and underscores.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#0F0F0F" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Start Exploring</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  header: {
    marginTop: 60,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF6B35',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#A0A0A0',
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    marginVertical: 40,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#D4D4D4',
    marginBottom: 8,
  },
  input: {
    height: 50,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
  },
  submitButton: {
    backgroundColor: '#FF6B35',
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F0F0F',
  },
});
