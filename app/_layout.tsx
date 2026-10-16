import {
  Stack,
  ThemeProvider,
  DarkTheme,
  DefaultTheme,
  useRouter,
  useSegments,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme, ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';

function AppContent() {
  const { session, profile, isLoading, initialize } = useAuthStore();
  const segments = useSegments() as unknown as string[];
  const router = useRouter();

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isProfileSetup = segments[1] === 'profile-setup';
    const isLogin = segments[1] === 'login';

    if (!session) {
      if (!isLogin) {
        router.replace('/login' as any);
      }
    } else {
      const hasUsername = profile?.username;
      
      if (!hasUsername) {
        if (!isProfileSetup) {
          router.replace('/profile-setup' as any);
        }
      } else {
        if (inAuthGroup) {
          router.replace('/' as any);
        }
      }
    }
  }, [session, profile, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F0F0F', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="settings"
        options={{
          headerShown: true,
          title: 'Settings',
          headerBackTitle: 'Back',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <SettingsProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AppContent />
        <StatusBar style="light" />
      </ThemeProvider>
    </SettingsProvider>
  );
}
