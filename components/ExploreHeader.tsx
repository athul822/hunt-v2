import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  useColorScheme,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard';

interface ExploreHeaderProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  selectedDifficulty: DifficultyFilter;
  onSelectDifficulty: (difficulty: DifficultyFilter) => void;
  totalCount: number;
  filteredCount: number;
  easyCount?: number;
  mediumCount?: number;
  hardCount?: number;
}

export function ExploreHeader({
  searchQuery,
  onSearchChange,
  selectedDifficulty,
  onSelectDifficulty,
  totalCount,
  filteredCount,
  easyCount = 0,
  mediumCount = 0,
  hardCount = 0,
}: ExploreHeaderProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const searchInputRef = useRef<TextInput>(null);

  const toggleSearch = () => {
    if (isSearchVisible) {
      if (searchQuery.trim().length > 0) {
        onSearchChange('');
      }
      setIsSearchVisible(false);
    } else {
      setIsSearchVisible(true);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  };

  const handleSettingsPress = () => {
    router.push('/settings' as any);
  };

  const difficultyFilters: { id: DifficultyFilter; label: string; count?: number; color?: string }[] = [
    { id: 'all', label: 'All', count: totalCount },
    { id: 'easy', label: 'Easy', count: easyCount, color: '#34C759' },
    { id: 'medium', label: 'Medium', count: mediumCount, color: '#FF9500' },
    { id: 'hard', label: 'Hard', count: hardCount, color: '#FF3B30' },
  ];

  return (
    <View
      style={[
        styles.container,
        isDark ? styles.containerDark : styles.containerLight,
        { paddingTop: insets.top + (Platform.OS === 'ios' ? 10 : 12) },
      ]}
    >
      {/* Top Bar: App Branding on Left, Quick Action Buttons on Right */}
      <View style={styles.topRow}>
        {/* App Branding */}
        <View style={styles.brandContainer}>
          <View style={styles.brandIconContainer}>
            <Ionicons name="compass" size={22} color="#FFFFFF" />
          </View>
          <Text style={[styles.brandTitle, isDark ? styles.textWhite : styles.textBlack]}>
            MyTB
          </Text>
        </View>

        {/* Action Controls Group */}
        <View style={styles.actionGroup}>
          {/* Search Toggle Button */}
          <TouchableOpacity
            style={[
              styles.iconButton,
              isDark ? styles.iconButtonDark : styles.iconButtonLight,
              (isSearchVisible || searchQuery.length > 0) && styles.iconButtonActive,
            ]}
            onPress={toggleSearch}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isSearchVisible ? 'close' : 'search'}
              size={18}
              color={
                isSearchVisible || searchQuery.length > 0
                  ? '#FF6B35'
                  : isDark
                  ? '#FFFFFF'
                  : '#1C1C1E'
              }
            />
          </TouchableOpacity>

          {/* Settings Button */}
          <TouchableOpacity
            style={[styles.iconButton, isDark ? styles.iconButtonDark : styles.iconButtonLight]}
            onPress={handleSettingsPress}
            activeOpacity={0.7}
          >
            <Ionicons
              name="settings-outline"
              size={18}
              color={isDark ? '#FFFFFF' : '#1C1C1E'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Expandable Search Input Field */}
      {isSearchVisible && (
        <View style={styles.searchBarRow}>
          <View
            style={[
              styles.searchBarContainer,
              isDark ? styles.searchBarDark : styles.searchBarLight,
            ]}
          >
            <Ionicons
              name="search-outline"
              size={17}
              color={isDark ? '#8E8E93' : '#666666'}
              style={styles.searchIcon}
            />
            <TextInput
              ref={searchInputRef}
              style={[
                styles.searchInput,
                isDark ? styles.textWhite : styles.textBlack,
              ]}
              placeholder="Search hunts by name or creator..."
              placeholderTextColor={isDark ? '#636366' : '#999999'}
              value={searchQuery}
              onChangeText={onSearchChange}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && Platform.OS !== 'ios' && (
              <TouchableOpacity
                onPress={() => onSearchChange('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.clearSearchButton}
              >
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={isDark ? '#8E8E93' : '#888888'}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Difficulty Filters Row */}
      <View style={styles.filterBarRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {difficultyFilters.map((filter) => {
            const isSelected = selectedDifficulty === filter.id;
            return (
              <TouchableOpacity
                key={filter.id}
                style={[
                  styles.filterChip,
                  isDark ? styles.filterChipDark : styles.filterChipLight,
                  isSelected && (isDark ? styles.filterChipSelectedDark : styles.filterChipSelectedLight),
                ]}
                onPress={() => onSelectDifficulty(filter.id)}
                activeOpacity={0.75}
              >
                {filter.color && (
                  <View style={[styles.filterColorDot, { backgroundColor: filter.color }]} />
                )}
                <Text
                  style={[
                    styles.filterChipLabel,
                    isDark ? styles.filterChipLabelDark : styles.filterChipLabelLight,
                    isSelected && styles.filterChipLabelSelected,
                  ]}
                >
                  {filter.label}
                </Text>
                {filter.count !== undefined && (
                  <View
                    style={[
                      styles.filterCountBadge,
                      isSelected
                        ? styles.filterCountBadgeSelected
                        : isDark
                        ? styles.filterCountBadgeDark
                        : styles.filterCountBadgeLight,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterCountText,
                        isSelected
                          ? styles.filterCountTextSelected
                          : isDark
                          ? styles.filterCountTextDark
                          : styles.filterCountTextLight,
                      ]}
                    >
                      {filter.count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  containerDark: {
    backgroundColor: '#121214',
    borderBottomColor: '#202024',
  },
  containerLight: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#EAEAEF',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  iconButtonDark: {
    backgroundColor: '#1C1C1F',
    borderColor: '#2C2C30',
  },
  iconButtonLight: {
    backgroundColor: '#F5F5F7',
    borderColor: '#E5E5EA',
  },
  iconButtonActive: {
    borderColor: '#FF6B35',
    backgroundColor: '#FF6B3518',
  },
  searchBarRow: {
    marginBottom: 10,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  searchBarDark: {
    backgroundColor: '#1C1C1F',
    borderColor: '#2C2C30',
  },
  searchBarLight: {
    backgroundColor: '#F5F5F7',
    borderColor: '#E5E5EA',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    height: '100%',
    padding: 0,
  },
  clearSearchButton: {
    padding: 4,
  },
  filterBarRow: {
    marginTop: 2,
  },
  filterScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterChipDark: {
    backgroundColor: '#1A1A1D',
    borderColor: '#2A2A2E',
  },
  filterChipLight: {
    backgroundColor: '#F5F5F7',
    borderColor: '#E5E5EA',
  },
  filterChipSelectedDark: {
    backgroundColor: '#FF6B3524',
    borderColor: '#FF6B35',
  },
  filterChipSelectedLight: {
    backgroundColor: '#FF6B351F',
    borderColor: '#FF6B35',
  },
  filterColorDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  filterChipLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipLabelDark: {
    color: '#A1A1A6',
  },
  filterChipLabelLight: {
    color: '#555558',
  },
  filterChipLabelSelected: {
    color: '#FF6B35',
    fontWeight: '700',
  },
  filterCountBadge: {
    marginLeft: 6,
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
    borderRadius: 8,
  },
  filterCountBadgeDark: {
    backgroundColor: '#26262B',
  },
  filterCountBadgeLight: {
    backgroundColor: '#E5E5EA',
  },
  filterCountBadgeSelected: {
    backgroundColor: '#FF6B35',
  },
  filterCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
  filterCountTextDark: {
    color: '#8E8E93',
  },
  filterCountTextLight: {
    color: '#666666',
  },
  filterCountTextSelected: {
    color: '#0F0F0F',
  },
  textWhite: {
    color: '#FFFFFF',
  },
  textBlack: {
    color: '#1A1A1A',
  },
});
