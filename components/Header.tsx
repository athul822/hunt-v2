import React from 'react';
import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface HeaderProps {
  avatarEmoji?: string;
  subtitle?: string;
  title: string;
  rightElement?: React.ReactNode;
}

export function Header({ avatarEmoji, subtitle, title, rightElement }: HeaderProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.headerContainer,
      isDark ? styles.headerDark : styles.headerLight,
      { paddingTop: insets.top + 16 }
    ]}>
      <View style={styles.headerLeft}>
        {avatarEmoji && (
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>{avatarEmoji}</Text>
          </View>
        )}
        <View style={styles.headerTextContainer}>
          {subtitle && (
            <Text style={[styles.subtitleText, isDark ? styles.textMutedDark : styles.textMutedLight]}>
              {subtitle}
            </Text>
          )}
          <Text style={[styles.titleText, isDark ? styles.textWhite : styles.textBlack]}>
            {title}
          </Text>
        </View>
      </View>
      {rightElement && (
        <View style={styles.headerRight}>
          {rightElement}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    paddingHorizontal: 20,
    marginHorizontal: -20,
    marginTop: -20,
    marginBottom: 24,
    borderBottomWidth: 1,
  },
  headerDark: {
    backgroundColor: '#161616',
    borderBottomColor: '#222222',
  },
  headerLight: {
    backgroundColor: '#F2F2F7',
    borderBottomColor: '#E5E5EA',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF6B351A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  headerAvatarText: {
    fontSize: 26,
  },
  headerTextContainer: {
    justifyContent: 'center',
    flex: 1,
  },
  subtitleText: {
    fontSize: 11,
    fontWeight: '500',
  },
  titleText: {
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 2,
  },
  headerRight: {
    justifyContent: 'center',
    alignItems: 'flex-end',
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
