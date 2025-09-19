import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateDailyChallenge } from '../hooks/useQuiz';

export default function DailyChallengeSection({ navigation, theme }) {
  const [dailyChallenge, setDailyChallenge] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [userAnswers, setUserAnswers] = useState([]);
  const [reviewQuestions, setReviewQuestions] = useState([]);

  useEffect(() => {
    const loadDaily = async () => {
      const today = new Date().toISOString().split('T')[0];
      const completedDate = await AsyncStorage.getItem(
        'dailyChallengeCompletedDate'
      );

      // If user already completed today's challenge, load their data for review
      if (completedDate === today) {
        const answers = await AsyncStorage.getItem('dailyChallengeUserAnswers');
        const questions = await AsyncStorage.getItem('dailyChallengeQuestions');
        setUserAnswers(answers ? JSON.parse(answers) : []);
        setReviewQuestions(questions ? JSON.parse(questions) : []);
        setIsCompleted(true);
      }

      // Generate a fresh daily challenge
      const challenge = await generateDailyChallenge();
      setDailyChallenge(challenge);
    };

    loadDaily();
  }, []);

  const handlePress = () => {
    if (isCompleted) {
      navigation.navigate('ReviewAnswerScreen', {
        reviewData: reviewQuestions,
        userAnswers,
        quizTitle: 'Daily Challenge',
      });
    } else {
      navigation.navigate('Quiz', {
        quizTitle: 'Daily Challenge',
        questions: dailyChallenge?.questions,
      });
    }
  };

  return (
    <ImageBackground
      source={theme.challengeBg}
      style={styles.container}
      imageStyle={{ borderRadius: 15 }}>
      <View style={styles.darkOverlay} />
      <View style={styles.content}>
        <Text style={styles.title}>Daily Challenge</Text>
        <Text style={styles.text}>10 Questions</Text>
        <TouchableOpacity
          style={[styles.button, isCompleted && styles.buttonCompleted]}
          onPress={handlePress}>
          <Text
            style={[
              styles.buttonText,
              {
                color: isCompleted ? '#3d3d3d' : theme.accentColor,
              },
            ]}>
            {isCompleted ? 'Review Answers' : 'Start Challenge'}
          </Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 130,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 15,
    padding: 15,
    justifyContent: 'space-between',
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    borderRadius: 15,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  text: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
    marginTop: 5,
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  button: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
  },
  buttonCompleted: {
    backgroundColor: '#e3e3e3',
  },
  buttonText: {
    fontSize: 16,
    color: '#007E33',
    fontWeight: 'bold',
  },
});
