import React, { useState, useRef, useContext, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  ImageBackground,
  Dimensions,
  PanResponder,
  TouchableOpacity,
  RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// components
import BaseScreen from '../components/BaseScreen';
import FilterTabs from '../components/FilterTabs';
import BadgeModal from '../components/BadgeModal';
import SwipeHintOverlay from '../components/SwipeHintOverlay';

// hooks & utils
import supabase from '../hooks/useSupabase';
import { AppSettingsContext } from '../utils/AppSettingsContext';
import { getUserStats } from '../utils/userStats';
import { badgeSync } from '../utils/badgeSync';
import {
  sanitizeUserStats,
  groupBadgesWithProgress
} from '../utils/badgeUtils';
import badgeDefinitions from '../utils/badgeDefinitions';

// Default user stats fallback
const defaultStats = {
  quizzesCompleted: 0,
  xp: 0,
  streak: 0,
  dailyChallenges: 0,
  perfectQuizzes: 0,
  shares: 0,
};

export default function BadgeScreen() {
  const { theme } = useContext(AppSettingsContext);

  // Badge state & filters
  const [filter, setFilter] = useState('all');
  const filterTypes = ['all', 'unlocked', 'locked'];
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Data state
  const [badgeSections, setBadgeSections] = useState([]);
  const [userStats, setUserStats] = useState(defaultStats);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch badge and user data
  const fetchData = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error || !session) {
        console.warn('No session:', error);
        return;
      }

      const userId = session.user.id;
      const stats = await getUserStats(userId);
      const safeStats = sanitizeUserStats(stats);
      setUserStats(safeStats);

      if (!badgeDefinitions || !Array.isArray(badgeDefinitions)) {
        console.warn('Missing or invalid badge definitions');
        return;
      }

      if (!safeStats || Object.keys(safeStats).length === 0) {
        console.warn('Missing required data for badge sync');
        return;
      }

      await badgeSync(userId, badgeDefinitions, safeStats);
      const sections = groupBadgesWithProgress(badgeDefinitions, safeStats);
      setBadgeSections(sections);
    } catch (err) {
      console.warn('Badge screen error:', err);
    } finally {
      setRefreshing(false); // Stop refreshing
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleBadgePress = (badge) => {
    setSelectedBadge(badge);
    setModalVisible(true);
  };

  // Filter based on tab
  const filterBadges = (badges) =>
    badges.filter((badge) => {
      if (filter === 'all') return true;
      const progress = Number.isFinite(badge.status) ? badge.status : 0;
      if (filter === 'unlocked') return progress === 100;
      if (filter === 'locked') return progress < 100;
      return false;
    });

  // Single badge card renderer
  const renderBadgeCard = (badge, index) => {
    const progress = Number.isFinite(badge.status) ? badge.status : 0;
    const isUnlocked = progress === 100;
    const isLocked = progress < 100;

    return (
      <TouchableOpacity
        onPress={() => handleBadgePress(badge)}
        style={styles.card}>
        
        {/* Badge Title */}
        <View style={styles.titleContainer}>
          <Text
            style={[styles.title, isLocked && styles.lockedText]}
            numberOfLines={2}>
            {badge.name}
          </Text>
        </View>

        {/* Badge Image */}
        <View style={styles.imageContainer}>
          <Image
            source={badge.img}
            style={[styles.image, isLocked && { opacity: 0.3 }]}
          />
        </View>

        {/* Description */}
        <View style={styles.descContainer}>
          <Text style={styles.desc}>{badge.description}</Text>
        </View>

        {/* Status - progress or completed */}
        <View style={styles.statusContainer}>
          {progress === 100 ? (
            <View
              style={[
                styles.completedBadge,
                { backgroundColor: theme.primaryColor },
              ]}>
              <Text style={styles.completedText}>Completed</Text>
            </View>
          ) : (
            <View style={styles.progressWrap}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Next</Text>
                <Text style={styles.progressLabel}>{progress}%</Text>
              </View>
              <View style={styles.progressBarBackground}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${progress}%`,
                      backgroundColor: theme.primaryColor,
                    },
                  ]}
                />
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // Section renderer (category of badges)
  const renderSection = ({ item }) => {
    const filteredBadges = filterBadges(item.data);
    if (filteredBadges.length === 0) return null;

    // Group badges into rows of 3
    const rows = [];
    for (let i = 0; i < filteredBadges.length; i += 3) {
      rows.push(filteredBadges.slice(i, i + 3));
    }

    return (
      <View>
        <Text style={styles.sectionTitle}>{item.title}</Text>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.badgeRow}>
            {row.map((badge, index) => (
              <View key={index} style={styles.cardContainer}>
                {renderBadgeCard(badge, index)}
              </View>
            ))}
            {/* Fill empty spaces if row has less than 3 items */}
            {row.length < 3 && Array(3 - row.length).fill().map((_, i) => (
              <View key={`empty-${i}`} style={styles.cardContainer} />
            ))}
          </View>
        ))}
      </View>
    );
  };

  // Swipe left/right to change filter
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 20,
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -50) {
          setActiveIndex((prev) => {
            const next = Math.min(prev + 1, filterTypes.length - 1);
            setFilter(filterTypes[next]);
            return next;
          });
        } else if (gestureState.dx > 50) {
          setActiveIndex((prev) => {
            const next = Math.max(prev - 1, 0);
            setFilter(filterTypes[next]);
            return next;
          });
        }
      },
    })
  ).current;

  return (
    <BaseScreen>
      <View style={styles.container}>
        {/* Header with XP & badge stats */}
        <ImageBackground
          source={theme.badgeBg}
          style={styles.headerBox}
          resizeMode="cover">
          <LinearGradient
            colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.header}>My Badges</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Image source={require('../assets/General/badge.png')} style={styles.statIcon} />
              <View style={styles.statTextGroup}>
                <Text style={styles.statValue}>
                  {badgeSections.flatMap((section) => section.data).filter((b) => parseInt(b.status) === 100).length}
                </Text>
                <Text style={styles.statLabel}>BADGES</Text>
              </View>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Image source={require('../assets/General/reward.png')} style={styles.statIcon} />
              <View style={styles.statTextGroup}>
                <Text style={styles.statValue}>{userStats.xp}</Text>
                <Text style={styles.statLabel}>POINTS</Text>
              </View>
            </View>
          </View>
        </ImageBackground>

        {/* Filter Tabs */}
        <FilterTabs
          filterTypes={filterTypes}
          activeFilter={filter}
          setActiveFilter={setFilter}
          underlineColor={theme.primaryColor}
        />

        {/* Badge list with swipe + pull-to-refresh */}
        <View {...panResponder.panHandlers}>
          <FlatList
            testID="flat-list"
            data={badgeSections.filter((section) => filterBadges(section.data).length > 0)}
            keyExtractor={(item, index) => index.toString()}
            renderItem={renderSection}
            contentContainerStyle={styles.scrollContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primaryColor} />
            }
          />
        </View>

      {/* Swipe gesture hint */}
      <SwipeHintOverlay />
      </View>

      {/* Modal for selected badge */}
      <BadgeModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        badge={selectedBadge}
      />
    </BaseScreen>
  );
}

const CARD_WIDTH = (Dimensions.get('window').width - 60) / 3;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBox: {
    paddingTop: 20,
    paddingBottom: 20,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 15,
  },
  header: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    borderColor: '#fff',
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 5,
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIcon: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
    marginRight: 10,
  },
  statTextGroup: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 15,
    color: '#fff',
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    color: '#e0e0e0',
  },
  statDivider: {
    width: 1.5,
    height: 32,
    backgroundColor: '#fff',
    marginHorizontal: 16,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingBottom: 260,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 15,
    color: '#333',
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  cardContainer: {
    width: '32%',
    marginBottom: 15,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    alignItems: 'center',
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 2,
  },
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: 85,
    height: 85,
    resizeMode: 'contain',
  },
  titleContainer: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#444',
    textAlign: 'center',
  },
  lockedText: {
    color: '#999',
  },
  descContainer: {
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  desc: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  statusContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 5,
  },
  completedText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  progressWrap: {
    width: CARD_WIDTH - 20,
    marginTop: 5,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  progressLabel: {
    fontSize: 10,
    color: '#aaa',
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: '#eee',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressBarFill: {
    height: 6,
    borderRadius: 4,
  },
});
