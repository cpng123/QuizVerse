import supabase from '../hooks/useSupabase';
import dayjs from 'dayjs';

export async function getUserStats(userId) {
  try {
    const { data, error } = await supabase
      .from('quiz_activity')
      .select('status, xp_earned, score, quiz_title, created_at')
      .eq('user_id', userId);
    if (error) {
      console.warn('getUserStats error:', error);
      return {};
    }
    // Count both badge and quiz shares
    const { count: shareCount, error: shareError } = await supabase
      .from('shares')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('type', ['badge', 'quiz']);
    if (shareError) {
      console.warn('Share count error in getUserStats:', shareError.message);
    }
    const stats = {
      quizzesCompleted: 0,
      xp: 0,
      perfectQuizzes: 0,
      streak: 0,
      dailyChallenges: 0,
      shares: shareCount || 0,
    };
    data.forEach((entry) => {
      if (entry.status === 'completed') {
        stats.quizzesCompleted += 1;
        if (entry.xp_earned) {
          stats.xp += entry.xp_earned;
        }
        if (entry.score === 100) {
          stats.perfectQuizzes += 1;
        }
      }
    });

    // Count unique days for Daily Challenge completions
    const uniqueDailyDates = new Set(
      data
        .filter(
          (entry) =>
            entry.status === 'completed' &&
            entry.quiz_title === 'Daily Challenge'
        )
        .map((entry) => dayjs(entry.created_at).format('YYYY-MM-DD'))
    );
    stats.dailyChallenges = uniqueDailyDates.size;

    // Calculate streak (consecutive days with ANY completed quiz)
    const completedDates = [
      ...new Set(
        data
          .filter((entry) => entry.status === 'completed')
          .map((entry) => dayjs(entry.created_at).format('YYYY-MM-DD'))
      ),
    ].sort((a, b) => dayjs(b).diff(dayjs(a))); // Descending
    let streak = 0;
    let current = dayjs();
    for (let date of completedDates) {
      if (dayjs(date).isSame(current, 'day')) {
        streak += 1;
        current = current.subtract(1, 'day');
      } else if (dayjs(date).isSame(current.subtract(1, 'day'), 'day')) {
        streak += 1;
        current = current.subtract(1, 'day');
      } else {
        break; // streak broken
      }
    }

    stats.streak = streak;

    return stats;
  } catch (err) {
    console.warn('getUserStats catch error:', err);
    return {};
  }
}

export function calculateUserStats({
  quizActivity = [],
  shares = [],
  streak = 0,
  dailyChallenges = 0,
}) {
  const completedQuizzes = quizActivity.filter((q) => q.status === 'completed');

  const quizzesCompleted = completedQuizzes.length;

  const xp = completedQuizzes.reduce((sum, q) => sum + (q.xp_earned || 0), 0);

  const perfectQuizzes = completedQuizzes.filter((q) => q.score === 100).length;

  const accuracy =
    quizzesCompleted > 0
      ? Math.round((perfectQuizzes / quizzesCompleted) * 100)
      : 0;

  return {
    quizzesCompleted,
    xp,
    streak,
    dailyChallenges,
    perfectQuizzes,
    accuracy,
    shares: shares.length,
  };
}
