import AsyncStorage from '@react-native-async-storage/async-storage';
import dayjs from 'dayjs';

// Computes key quiz statistics from the locally stored 'quizHistory' in AsyncStorage.
export async function getQuizStats() {
  try {
    const historyRaw = await AsyncStorage.getItem('quizHistory');
    let history = [];

    try {
      history = historyRaw ? JSON.parse(historyRaw) : [];
    } catch (err) {
      console.error('⚠️ JSON parsing failed:', err);
      history = [];
    }

    if (!Array.isArray(history)) {
      console.warn('⚠️ quizHistory is not an array. Resetting to empty.');
      history = [];
    }

    const uniqueIds = new Set(history.map((q) => q.id));
    const quizTaken = uniqueIds.size; // Quiz Taken
    const lastFive = history.slice(-5); // Recent Accuracy
    const recentAccuracy = lastFive.length > 0
      ? Math.round(lastFive.reduce((acc, q) => acc + q.score, 0) / lastFive.length)
      : 0;
    const rawDates = [...new Set(history.map((q) => q.date))].sort((a, b) =>
      dayjs(b).diff(dayjs(a))
    );
    console.log('Raw Dates:', rawDates);
    let streak = 0;
    let today = dayjs();
    for (let i = 0; i < rawDates.length; i++) { // Day Streak
      const diff = today.diff(dayjs(rawDates[i]), 'day');
      if (diff === 0 || diff === streak) {
        streak++;
        continue;
      } else {
        break;
      }
    }

    return {
      quizTaken,
      recentAccuracy,
      dayStreak: streak,
    };
  } catch (error) {
    console.error('❌ Failed to compute quiz stats:', error);
    return {
      quizTaken: 0,
      recentAccuracy: 0,
      dayStreak: 0,
    };
  }
}