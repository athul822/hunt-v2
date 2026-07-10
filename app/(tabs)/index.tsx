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
import { Header } from '@/components/Header';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';

export default function ExploreScreen() {
  const { profile } = useAuthStore();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();

  const [contests, setContests] = useState<any[]>([]);
  const [createdCount, setCreatedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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

      // 2. Fetch created count if user logged in
      if (profile?.id) {
        const { count, error: countError } = await supabase
          .from('contests')
          .select('*', { count: 'exact', head: true })
          .eq('creator_id', profile.id);

        if (countError) throw countError;
        setCreatedCount(count || 0);
      }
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

  const levelBadge = (
    <View style={styles.levelBadge}>
      <Text style={styles.levelBadgeEmoji}>⭐</Text>
      <Text style={styles.levelBadgeText}>Level 1</Text>
    </View>
  );

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView 
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 40 }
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
        
        {/* Header */}
        <Header
          subtitle="Find treasures nearby"
          title="Explore Hunts"
          rightElement={levelBadge}
        />

        {/* Stats Dashboard */}
        <View style={[styles.statsContainer, isDark ? styles.cardDark : styles.cardLight]}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={[styles.statDivider, isDark ? styles.dividerDark : styles.dividerLight]} />
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{createdCount}</Text>
            <Text style={styles.statLabel}>Created</Text>
          </View>
          <View style={[styles.statDivider, isDark ? styles.dividerDark : styles.dividerLight]} />
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Rank</Text>
          </View>
        </View>


        {/* Nearby Hunts */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionTitle, isDark ? styles.textWhite : styles.textBlack]}>
            Nearby Hunts
          </Text>
          <Text style={[styles.sectionSub, isDark ? styles.textMutedDark : styles.textMutedLight]}>
            Ready to join near you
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
        ) : (
          contests.map((contest) => (
            <View
              key={contest.id}
              style={[styles.contestCard, isDark ? styles.cardDark : styles.cardLight]}
            >
              <View style={styles.contestHeader}>
                <Text style={[styles.contestTitle, isDark ? styles.textWhite : styles.textBlack]}>
                  {contest.name}
                </Text>
                <View style={[
                  styles.difficultyBadge,
                  contest.difficulty === 'easy' ? styles.diffEasy :
                  contest.difficulty === 'medium' ? styles.diffMedium : styles.diffHard
                ]}>
                  <Text style={[styles.diffText, 
                    contest.difficulty === 'easy' ? { color: '#34C759' } :
                    contest.difficulty === 'medium' ? { color: '#FF9500' } : { color: '#FF3B30' }
                  ]}>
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
    paddingTop: 0,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B351F',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF6B3533',
  },
  levelBadgeEmoji: {
    fontSize: 12,
    marginRight: 4,
  },
  levelBadgeText: {
    color: '#FF6B35',
    fontWeight: 'bold',
    fontSize: 11,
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
  statsContainer: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 28,
    alignItems: 'center',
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
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  statLabel: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 4,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  dividerDark: {
    backgroundColor: '#222222',
  },
  dividerLight: {
    backgroundColor: '#E5E5E5',
  },
  sectionHeaderContainer: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.2,
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  heroButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  heroButtonEmoji: {
    fontSize: 28,
    marginRight: 14,
  },
  heroButtonTextContainer: {
    flex: 1,
  },
  heroButtonTitle: {
    color: '#0F0F0F',
    fontSize: 16,
    fontWeight: 'bold',
  },
  heroButtonSub: {
    color: '#333333',
    fontSize: 12,
    marginTop: 2,
  },
  contestCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  contestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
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
    color: '#FF6B35',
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
});
