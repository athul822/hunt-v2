import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  useColorScheme,
} from 'react-native';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ExploreScreen() {
  const { profile } = useAuthStore();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();

  // Mock nearby contests for V1 exploration
  const mockContests = [
    {
      id: '1',
      name: 'Downtown Mystery Checkpoint',
      difficulty: 'Easy',
      radius: '100m',
      creator: 'GeoKing',
      participants: 12,
    },
    {
      id: '2',
      name: 'Lost Temple Relic Hunt',
      difficulty: 'Hard',
      radius: '500m',
      creator: 'IndyExplorer',
      participants: 28,
    },
    {
      id: '3',
      name: 'Central Park Cache',
      difficulty: 'Medium',
      radius: '200m',
      creator: 'ParkRanger',
      participants: 45,
    },
  ];

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView 
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 40 }
        ]}
      >
        
        {/* Header */}
        <View style={[
          styles.headerContainer, 
          isDark ? styles.headerDark : styles.headerLight,
          { paddingTop: insets.top + 16 }
        ]}>
          <View style={styles.headerLeft}>
            <View style={styles.headerAvatar}>
              <Text style={styles.headerAvatarText}>{profile?.avatar_url || '🤠'}</Text>
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.welcomeText, isDark ? styles.textMutedDark : styles.textMutedLight]}>
                Welcome back,
              </Text>
              <Text style={[styles.nameText, isDark ? styles.textWhite : styles.textBlack]}>
                {profile?.display_name || 'Explorer'}
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeEmoji}>⭐</Text>
              <Text style={styles.levelBadgeText}>Level 1</Text>
            </View>
          </View>
        </View>

        {/* Stats Dashboard */}
        <View style={[styles.statsContainer, isDark ? styles.cardDark : styles.cardLight]}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={[styles.statDivider, isDark ? styles.dividerDark : styles.dividerLight]} />
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>0</Text>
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
            Nearby Hunts (Mock)
          </Text>
          <Text style={[styles.sectionSub, isDark ? styles.textMutedDark : styles.textMutedLight]}>
            Ready to join near you
          </Text>
        </View>

        {mockContests.map((contest) => (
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
                contest.difficulty === 'Easy' ? styles.diffEasy :
                contest.difficulty === 'Medium' ? styles.diffMedium : styles.diffHard
              ]}>
                <Text style={styles.diffText}>{contest.difficulty}</Text>
              </View>
            </View>
            
            <View style={styles.contestFooter}>
              <View style={styles.contestMeta}>
                <Text style={styles.metaLabel}>Radius: </Text>
                <Text style={[styles.metaVal, isDark ? styles.textWhite : styles.textBlack]}>{contest.radius}</Text>
                <Text style={styles.metaLabel}>  •  By: </Text>
                <Text style={[styles.metaVal, isDark ? styles.textWhite : styles.textBlack]}>@{contest.creator}</Text>
              </View>
              <TouchableOpacity style={styles.joinButton}>
                <Text style={styles.joinButtonText}>Join</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

      </ScrollView>
    </View>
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
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    paddingHorizontal: 20,
    marginHorizontal: -20,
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
  },
  headerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FF6B351A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  headerAvatarText: {
    fontSize: 28,
  },
  headerTextContainer: {
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  nameText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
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
});
