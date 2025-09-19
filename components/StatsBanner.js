import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  ImageBackground,
  StyleSheet,
  Dimensions,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import supabase from '../hooks/useSupabase';
import { AppSettingsContext } from '../utils/AppSettingsContext';

const screenWidth = Dimensions.get('window').width;

export default function StatsBanner({ stats, onThemePress }) {
  const [username, setUsername] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useContext(AppSettingsContext);

  // User Authentication & Profile Fetching
  // Retrieves thee current user session from Supabase
  useEffect(() => {
    const fetchUsername = async () => {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.user) {
        setUsername('User');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('user_id', session.user.id)
        .single();

      if (error) {
        console.error('Error fetching username:', error.message);
        setUsername('User');
      } else {
        setUsername(data.username || 'User');
      }

      setLoading(false);
    };

    fetchUsername();
  }, []);

  return (
    <ImageBackground source={theme.bannerImage} style={styles.banner}>
      {/* Theme Icon */}
      {onThemePress && (
        <View style={styles.themeIconContainer}>
          <TouchableOpacity accessibilityRole="button" onPress={onThemePress} activeOpacity={0.8}>
            <View style={styles.themeIconWrapper}>
              <Image
                source={require('../assets/General/paint.png')}
                style={styles.themeImage}
                resizeMode="contain"
              />
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Greeting */}
      <Text style={styles.greeting}>
        {loading ? 'Loading...' : `Hello, ${username}`}
      </Text>

      <View style={styles.statsWrapper}>
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.quizTaken}</Text>
            <Text style={styles.statLabel}>Quiz Taken</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.recentAccuracy}%</Text>
            <Text style={styles.statLabel}>Recent Accuracy</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{stats.dayStreak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  banner: {
    width: screenWidth,
    height: screenWidth / 2,
    paddingTop: 15,
    paddingBottom: 15,
    paddingLeft: 20,
    paddingRight: 20,
    justifyContent: 'space-between',
  },
  themeIconContainer: {
    position: 'absolute',
    top: 15,
    right: 20,
    zIndex: 10,
  },
  themeIconWrapper: {
    width: 33,
    height: 33,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1.2,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },

  themeImage: {
    width: 22,
    height: 22,
    tintColor: '#fff',
  },

  greeting: {
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  statsWrapper: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 5,
    borderRadius: 12,
    borderColor: '#fff',
    borderWidth: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#fff',
    fontSize: 12,
  },
});
