import { useEffect, useState } from 'react';
import supabase from './useSupabase';

//  A custom hook that fetches and tracks user-specific statistics from Supabase.
// Includes XP, level, streak, quiz count, recent accuracy, and badge shares.
export default function useUserStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch stats from Supabase
  const fetchStats = async () => {
    setLoading(true);
    setError(null);

    // Get authenticated user
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setStats(null);
      setLoading(false);
      return;
    }

    try {
      // Get profile stats
      const { data: profile } = await supabase
        .from('profiles')
        .select('xp, level, streak_days')
        .eq('user_id', user.id)
        .single();
      // Get quiz history stats
      const { count: quizCount } = await supabase
        .from('quiz_activity')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id)
        .eq('status', 'completed');
      // Get recent accuracy (average of last 5 quizzes)
      const { data: recentQuizzes } = await supabase
        .from('quiz_activity')
        .select('score')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('updated_at', { ascending: false })
        .limit(5);
      // Count badge shares
      const { count: shareCount, error: shareError } = await supabase
        .from('shares')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('type', 'badge');

      if (shareError) {
        console.warn('❌ Error counting shares:', shareError.message);
      }

      const recentAccuracy = recentQuizzes?.length 
        ? Math.round(recentQuizzes.reduce((acc, q) => acc + q.score, 0) / recentQuizzes.length)
        : 0;

      setStats({
        xp: profile?.xp || 0,
        level: profile?.level || 1,
        streak_days: profile?.streak_days || 0,
        quiz_count: quizCount || 0,
        recent_accuracy: recentAccuracy,
        shares: shareCount || 0,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    // Properly get the listener with .unsubscribe
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, _session) => {
      fetchStats();
    });

    return () => {
      authListener?.unsubscribe?.();
    };
  }, []);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats,
  };
}
