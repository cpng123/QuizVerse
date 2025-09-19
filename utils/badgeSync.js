import supabase from '../hooks/useSupabase';
import { computeBadgeProgress } from './badgeUtils';

// Syncs badge progress and unlocks new badges for the user based on current stats.
export async function badgeSync(userId, badgeDefinitions, userStats) {
  try {
    // Validate essential data before proceeding
    if (!userId || !badgeDefinitions || !userStats) {
      console.warn('Missing required data for badge sync');
      return;
    }

    // Checks which badges have reached 100% progress based on user stats
    const unlockedBadges = badgeDefinitions.filter((badge) => {
      const progress = computeBadgeProgress(badge, userStats);
      return progress >= 100;
    });

    const unlockedBadgeIds = unlockedBadges.map((b) => b.id.toString());
    // Fetches previously unlocked badges to avoid duplicate insertions
    const { data: stored, error: fetchError } = await supabase
      .from('user_badges')
      .select('badge_id, shared_at')
      .eq('user_id', userId);

    if (fetchError) throw fetchError;

    const alreadyUnlocked = new Set(stored.map((b) => b.badge_id));
    const newlyUnlocked = unlockedBadgeIds.filter((id) => !alreadyUnlocked.has(id));

    if (newlyUnlocked.length === 0) return;
    // Inserts new badges into Supabase if not previously unlocked
    const insertPayload = newlyUnlocked.map((badge_id) => ({
      user_id: userId,
      badge_id,
      unlocked_at: new Date().toISOString(),
    }));

    console.log(`Syncing ${insertPayload.length} new badge(s) for user ${userId}`);
    const { error: insertError } = await supabase
      .from('user_badges')
      .insert(insertPayload);

    if (insertError && insertError.code !== '23505') throw insertError;
  } catch (err) {
    console.warn('Failed to sync user badges:', err.message || err);
  }
}
