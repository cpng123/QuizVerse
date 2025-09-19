// utils/badgeUtils.js

const DEFAULT_STATS = {
  quizzesCompleted: 0,
  xp: 0,
  streak: 0,
  dailyChallenges: 0,
  perfectQuizzes: 0,
  shares: 0,
};

export function sanitizeUserStats(rawStats = {}) {
  return {
    ...DEFAULT_STATS,
    ...rawStats,
  };
}

// Computes percentage progress toward a badge based on user stats
export function computeBadgeProgress(badge, userStats) {
  const conditionKey = Object.keys(badge.condition)[0];
  const threshold = badge.condition[conditionKey];
  const currentValue = userStats[conditionKey];
  console.log('Badge:', badge.id, 'Key:', conditionKey, 'Value:', 
                currentValue, 'Threshold:', threshold);
  const progress = Math.min((currentValue / threshold) * 100, 100);
  return isNaN(progress) ? 0 : Math.round(progress);
}

// Groups badges by category and attaches computed progress status
export function groupBadgesWithProgress(definitions, userStats) {
  const grouped = {};
  for (const badge of definitions) {
    const key = Object.keys(badge.condition)[0];
    const threshold = badge.condition[key];
    const userValue = userStats[key] ?? 0;
    const progress = Math.min((userValue / threshold) * 100, 100);
    const status = Math.round(progress);
    const badgeWithStatus = {
      ...badge,
      status,
    };
    if (!grouped[badge.category]) {
      grouped[badge.category] = [];
    }
    grouped[badge.category].push(badgeWithStatus);
  }
  // Convert to section array
  return Object.entries(grouped).map(([category, badges]) => ({
    title: `${category} Badges`,
    category,
    data: badges,
  }));
}
