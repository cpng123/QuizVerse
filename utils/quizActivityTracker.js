import supabase from '../hooks/useSupabase';

// Saves or updates a user's quiz activity in the 'quiz_activity' table on Supabase.
export const saveQuizActivity = async (userId, data) => {
  const {
    quizId,
    title,
    questions,
    answeredCount,
    total,
    progress,
    status,
    score,
    xp,
    time,
  } = data;

  const { data: result, error } = await supabase
    .from('quiz_activity')
    .upsert(
      {
        user_id: userId,
        quiz_id: quizId,
        quiz_title: title,
        status,
        questions,
        answered_count: answeredCount,
        total_questions: total,
        progress,
        score,
        xp_earned: xp,
        time_taken_seconds: time,
        updated_at: new Date().toISOString(),
      },
      { onConflict: ['user_id', 'quiz_id'] }
    );

  if (error) {
    console.error('Failed to save quiz activity:', error);
    return { error };
  } else {
    console.log('Quiz activity saved:', status, quizId);
    return { result };
  }
};