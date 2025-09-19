import supabase from '../hooks/useSupabase';

export const getQuizProgress = async (quizTitle) => {
  try {
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError;

    // Fetch progress from Supabase
    const { data, error } = await supabase
      .from('quiz_activity')
      .select('progress')
      .eq('user_id', user.id)
      .eq('quiz_title', quizTitle)
      .single();

    return data?.progress || 0;
  } catch (err) {
    console.error('Failed to fetch quiz progress:', err);
    return 0;
  }
};

export const setQuizProgress = async (quizTitle, answeredCount, totalQuestions) => {
  try {
    const progress = Math.min(1, answeredCount / totalQuestions);
    
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw userError;
    // Update progress in Supabase
    const { error } = await supabase
      .from('quiz_activity')
      .upsert({
        user_id: user.id,
        quiz_title: quizTitle,
        progress,
        answered_count: answeredCount,
        total_questions: totalQuestions,
        updated_at: new Date().toISOString()
      }, 
      { onConflict: ['user_id', 'quiz_title'] });

    if (error) throw error;
  } catch (err) {
    console.error('Failed to save quiz progress:', err);
  }
};