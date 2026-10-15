import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  useColorScheme,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useAuthStore } from '@/stores/authStore';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExploreHeader, DifficultyFilter } from '@/components/ExploreHeader';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';

export default function ExploreScreen() {
  const { profile } = useAuthStore();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();

  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilter>('all');

  const fetchData = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      // 1. Fetch active contests from Supabase
      const { data, error } = await supabase
        .from('contests')
        .select(`
          id,
          name,
          difficulty,
          radius,
          status,
          creator_id,
          creator:profiles(username)
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContests(data || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchData(true);
    }, [fetchData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData(false);
  }, [fetchData]);

  const getCreatorUsername = (creator: any) => {
    if (!creator) return 'Unknown';
    if (Array.isArray(creator)) {
      return creator[0]?.username || 'Unknown';
    }
    return creator.username || 'Unknown';
  };

  const formatRadius = (radiusInMeters: number) => {
    if (!radiusInMeters) return '0m';
    if (radiusInMeters >= 1000) {
      return `${(radiusInMeters / 1000).toFixed(1)}km`;
    }
    return `${radiusInMeters}m`;
  };

  const formatDifficulty = (diff: string) => {
    if (!diff) return 'Medium';
    return diff.charAt(0).toUpperCase() + diff.slice(1).toLowerCase();
  };

  // Compute difficulty counts
  const easyCount = contests.filter((c) => c.difficulty?.toLowerCase() === 'easy').length;
  const mediumCount = contests.filter((c) => c.difficulty?.toLowerCase() === 'medium').length;
  const hardCount = contests.filter((c) => c.difficulty?.toLowerCase() === 'hard').length;

  // Filtered contests
  const filteredContests = contests.filter((contest) => {
    if (selectedDifficulty !== 'all' && contest.difficulty?.toLowerCase() !== selectedDifficulty) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const nameMatch = (contest.name || '').toLowerCase().includes(q);
      const creatorMatch = getCreatorUsername(contest.creator).toLowerCase().includes(q);
      return nameMatch || creatorMatch;
    }
    return true;
  });

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Redesigned Native Header Bar */}
      <ExploreHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedDifficulty={selectedDifficulty}
        onSelectDifficulty={setSelectedDifficulty}
        totalCount={contests.length}
        filteredCount={filteredContests.length}
        easyCount={easyCount}
        mediumCount={mediumCount}
        hardCount={hardCount}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF6B35']}
            tintColor="#FF6B35"
          />
        }
      >
        {/* Nearby Hunts Section Header */}
        <View style={styles.sectionHeaderContainer}>
          <View style={styles.sectionTitleRow}>
            <Text style={[styles.sectionTitle, isDark ? styles.textWhite : styles.textBlack]}>
              Nearby Hunts
            </Text>
            <View style={[styles.countBadge, isDark ? styles.countBadgeDark : styles.countBadgeLight]}>
              <Text style={styles.countBadgeText}>
                {filteredContests.length} {filteredContests.length === 1 ? 'hunt' : 'hunts'}
              </Text>
            </View>
          </View>
          <Text style={[styles.sectionSub, isDark ? styles.textMutedDark : styles.textMutedLight]}>
            {selectedDifficulty !== 'all' || searchQuery.trim()
              ? `Filtered from ${contests.length} total active hunts`
              : 'GPS-enabled AR scavenger hunts in your area'}
          </Text>
        </View>

        {loading && !refreshing ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#FF6B35" />
            <Text style={[styles.loaderText, isDark ? styles.textWhite : styles.textBlack]}>
              Scanning for active hunts...
            </Text>
          </View>
        ) : contests.length === 0 ? (
          <View style={[styles.emptyContainer, isDark ? styles.cardDark : styles.cardLight]}>
            <Ionicons name="map-outline" size={48} color="#FF6B35" style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyTitle, isDark ? styles.textWhite : styles.textBlack]}>
              No Active Hunts Found
            </Text>
            <Text style={[styles.emptyDesc, isDark ? styles.textMutedDark : styles.textMutedLight]}>
              Be the first to hide a treasure in your area! Tap the + button to build a new hunt.
            </Text>
          </View>
        ) : filteredContests.length === 0 ? (
          <View style={[styles.emptyContainer, isDark ? styles.cardDark : styles.cardLight]}>
            <Ionicons name="search-outline" size={44} color="#FF6B35" style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyTitle, isDark ? styles.textWhite : styles.textBlack]}>
              No Matching Hunts
            </Text>
            <Text style={[styles.emptyDesc, isDark ? styles.textMutedDark : styles.textMutedLight]}>
              No hunts match your current filter or search criteria.
            </Text>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={() => {
                setSearchQuery('');
                setSelectedDifficulty('all');
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.resetButtonText}>Clear Search & Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredContests.map((contest) => (
            <View
              key={contest.id}
              style={[styles.contestCard, isDark ? styles.cardDark : styles.cardLight]}
            >
              <View style={styles.contestHeader}>
                <Text style={[styles.contestTitle, isDark ? styles.textWhite : styles.textBlack]}>
                  {contest.name}
                </Text>
                <View
                  style={[
                    styles.difficultyBadge,
                    contest.difficulty === 'easy'
                      ? styles.diffEasy
                      : contest.difficulty === 'medium'
                      ? styles.diffMedium
                      : styles.diffHard,
                  ]}
                >
                  <Text
                    style={[
                      styles.diffText,
                      contest.difficulty === 'easy'
                        ? { color: '#34C759' }
                        : contest.difficulty === 'medium'
                        ? { color: '#FF9500' }
                        : { color: '#FF3B30' },
                    ]}
                  >
                    {formatDifficulty(contest.difficulty)}
                  </Text>
                </View>
              </View>

              <View style={styles.contestFooter}>
                <View style={styles.contestMeta}>
                  <Text style={styles.metaLabel}>Radius: </Text>
                  <Text style={[styles.metaVal, isDark ? styles.textWhite : styles.textBlack]}>
                    {formatRadius(contest.radius)}
                  </Text>
                  <Text style={styles.metaLabel}>  •  By: </Text>
                  <Text style={[styles.metaVal, isDark ? styles.textWhite : styles.textBlack]}>
                    @{getCreatorUsername(contest.creator)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.joinButton}
                  onPress={() => router.push(`/contest/${contest.id}` as any)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.joinButtonText}>Join</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* FAB - Create Hunt */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 80 }]}
        onPress={() => router.push('/contest/create')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  bgDark: {
    backgroundColor: '#0F0F0F',
  },
  bgLight: {
    backgroundColor: '#FAFAF8',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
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
  cardDark: {
    backgroundColor: '#161616',
    borderColor: '#222222',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionHeaderContainer: {
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.2,
  },
  countBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
  },
  countBadgeDark: {
    backgroundColor: '#202024',
  },
  countBadgeLight: {
    backgroundColor: '#EAEAEF',
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FF6B35',
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 3,
  },
  contestCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  contestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  contestTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 8,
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
  contestFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contestMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    color: '#8E8E93',
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '600',
  },
  joinButton: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  joinButtonText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 12,
  },
  loaderContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14,
    color: '#8E8E93',
  },
  emptyContainer: {
    padding: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    color: '#8E8E93',
  },
  resetButton: {
    marginTop: 14,
    backgroundColor: '#FF6B35',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  resetButtonText: {
    color: '#0F0F0F',
    fontWeight: 'bold',
    fontSize: 12,
  },
});
