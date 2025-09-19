import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  ImageBackground,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Share,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dayjs from 'dayjs';

// hooks & utils
import supabase from '../hooks/useSupabase';
import { getQuizStats } from '../utils/quizStats';
import { AppSettingsContext } from '../utils/AppSettingsContext';
import { fetchZenQuote } from '../utils/quoteService';

const { width, height } = Dimensions.get('window');

export default function ResultScreen() {
  const { theme } = useContext(AppSettingsContext);
  const navigation = useNavigation();
  const route = useRoute();

  // Extract quiz result params passed from the QuizScreen
  const {
    xp = 0,
    timeTaken = 0,
    quizTitle = 'Quiz Challenge',
    questions = [],
    userAnswer = [],
  } = route.params || {};

  // Calculate score
  const totalQuestions = questions.length;
  const correctAnswers = userAnswer.filter((ans) => ans.isCorrect).length;
  const score =
    totalQuestions > 0
      ? Math.round((correctAnswers / totalQuestions) * 100)
      : 0;

  // Convert time taken into minutes and seconds
  const minutes = Math.floor(timeTaken / 60);
  const seconds = timeTaken % 60;

  // Zen quote states
  const [quote, setQuote] = useState('');
  const [quoteLoading, setQuoteLoading] = useState(true);

  // Load a motivational quote on mount
  useEffect(() => {
    const loadQuote = async () => {
      setQuoteLoading(true);
      const result = await fetchZenQuote();
      setQuote(result);
      setQuoteLoading(false);
    };

    loadQuote();
  }, []);

  // Share result logic + Supabase share log
  const handleShareResult = async () => {
    try {
      const message = `🎉 I scored ${score}% (+${xp} XP) in "${quizTitle}" in just ${
        minutes > 0 ? `${minutes}m ` : ''
      }${seconds}s!\nThink you can beat me? 🔥 Try it now!`;

      const result = await Share.share({ message });

      if (result.action === Share.sharedAction) {
        console.log('Shared quiz result');

        // Get user from Supabase session
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          console.warn(
            'Failed to get user for quiz share:',
            authError?.message
          );
          return;
        }

        // Log the share into Supabase 'shares' table
        const { error: insertError } = await supabase.from('shares').insert([
          {
            user_id: user.id,
            type: 'quiz',         // differentiate from badge
            target_id: quizTitle, // or use quizId if available
          },
        ]);

        if (insertError) {
          console.warn('Failed to log quiz share:', insertError.message);
        } else {
          console.log('Quiz share logged to Supabase');
        }
      } else if (result.action === Share.dismissedAction) {
        console.log('User dismissed share dialog');
      }
    } catch (error) {
      alert('Error sharing result: ' + error.message);
    }
  };

  // Update AsyncStorage quizHistory for local stats tracking
  useEffect(() => {
    const updateLocalHistory = async () => {
      try {
        const historyRaw = await AsyncStorage.getItem('quizHistory');
        const history = historyRaw ? JSON.parse(historyRaw) : [];
        const today = dayjs().format('YYYY-MM-DD');
        const isDaily = quizTitle.toLowerCase().includes('daily');

        // Avoid duplicate entries for same quiz on same day
        const newEntry = {
          id: isDaily ? `Daily-${today}` : quizTitle,
          score: score,
          date: today,
        };
        console.log('📝 Saving entry:', newEntry);

        // Prevent duplicate entries per quiz title per day
        const filtered = history.filter(
          (q) => !(q.id === newEntry.id && q.date === newEntry.date)
        );
        const updated = [...filtered, newEntry];

        await AsyncStorage.setItem('quizHistory', JSON.stringify(updated));
        console.log('✅ Local quiz history updated');
        // Optionally retrieve updated stats
        const stats = await getQuizStats();
        console.log('📊 Updated Stats:', stats);
      } catch (e) {
        console.error('❌ Failed to update local quiz history:', e);
      }
    };
    updateLocalHistory();
  }, [quizTitle, score]);

  // Navigation handlers
  const handleReturnHome = () => {
    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'Main',
          state: {
            routes: [{ name: 'Home' }],
          },
        },
      ],
    });
  };

  const handleReviewAnswer = () => {
    navigation.navigate('ReviewAnswerScreen', {
      reviewData: questions,
      userAnswers: userAnswer,
      quizTitle: quizTitle,
    });
  };

  return (
    <View style={styles.container}>
      {/* Top Score Banner */}
      <ImageBackground
        source={theme.resultBg}
        style={styles.topBackground}
        imageStyle={styles.backgroundImage}>
        <View style={styles.scoreWrapper}>
          {/* Decorative circles */}
          <View style={styles.circleLarge} />
          <View style={styles.circleMedium} />
          <View style={styles.circleSmall} />
          {/* Score display */}
          <Text style={[styles.scoreText, { color: theme.primaryColor }]}>
            Your Score
          </Text>
          <Text testID="result-score" style={[styles.scoreValue, { color: theme.primaryColor }]}>
            {score}%
          </Text>
        </View>
      </ImageBackground>

      {/* Center Result Card */}
      <View style={styles.resultCard}>
        <Text style={styles.title}>Well Done, Quiz Master!</Text>
        <Ionicons
          name="chatbox-ellipses-outline"
          size={32}
          color="#333"
          style={{ marginVertical: 4 }}
        />
        {quoteLoading ? (
          <ActivityIndicator
            size="small"
            color="#666"
            style={{ marginVertical: 10 }}
          />
        ) : (
          <Text style={styles.quote}>{quote}</Text>
        )}

        {/* XP and Time Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <View style={styles.iconLabelRow}>
              <Ionicons name="time-outline" size={18} color="#666" />
              <Text style={styles.labelText}>Time Taken</Text>
            </View>
            <Text style={styles.statText}>
              {minutes > 0 ? `${minutes} min ` : ''}
              {seconds} sec
            </Text>
          </View>
          <View style={styles.statItem}>
            <View style={styles.iconLabelRow}>
              <Ionicons name="flash-outline" size={18} color="#666" />
              <Text style={styles.labelText}>XP Gained</Text>
            </View>
            <Text style={styles.statText}>+{xp} XP</Text>
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonGroup}>
        {/* Review & Share Row */}
        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.halfSecondary,
              { borderColor: theme.primaryColor, marginRight: 5 },
            ]}
            onPress={handleReviewAnswer}>
            <Ionicons
              name="document-text"
              size={18}
              color={theme.primaryColor}
            />
            <Text
              style={[
                styles.secondaryButtonText,
                { color: theme.primaryColor },
              ]}>
              Review Answer
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.halfSecondary,
              { borderColor: theme.primaryColor, marginLeft: 5 },
            ]}
            onPress={handleShareResult}>
            <Ionicons
              name="share-social-outline"
              size={18}
              color={theme.primaryColor}
            />
            <Text
              style={[
                styles.secondaryButtonText,
                { color: theme.primaryColor },
              ]}>
              Share Result
            </Text>
          </TouchableOpacity>
        </View>

        {/* Return Home */}
        <TouchableOpacity
          style={[styles.homeButton, { backgroundColor: theme.primaryColor }]}
          onPress={handleReturnHome}>
          <Text style={styles.homeButtonText}>Return Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5fef5',
    alignItems: 'center',
  },
  topBackground: {
    width,
    height: height * 0.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundImage: {
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  scoreWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: 42,
    fontWeight: 'bold',
  },
  circleLarge: {
    position: 'absolute',
    width: width * 0.63,
    height: width * 0.63,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 120,
  },
  circleMedium: {
    position: 'absolute',
    width: width * 0.52,
    height: width * 0.52,
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderRadius: 100,
  },
  circleSmall: {
    position: 'absolute',
    width: width * 0.41,
    height: width * 0.41,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 80,
  },
  resultCard: {
    backgroundColor: '#fff',
    width: '85%',
    borderRadius: 20,
    padding: 15,
    marginTop: -50,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  quote: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginVertical: 5,
    paddingLeft: 10,
    paddingRight: 10,
    color: '#555',
    fontSize: 15,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  iconLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  labelText: {
    fontSize: 13,
    color: '#888',
    fontWeight: '500',
  },
  statText: {
    fontWeight: '600',
    color: '#333',
    marginTop: 2,
  },

  // Buttons
  buttonGroup: {
    justifyContent: 'flex-end',
    marginTop: 'auto',
    width: '90%',
    alignItems: 'center',
    marginBottom: 30,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  halfSecondary: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1.2,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryButtonText: {
    fontWeight: '600',
  },
  homeButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  homeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
