import {
  sanitizeUserStats,
  computeBadgeProgress,
  groupBadgesWithProgress,
} from '../../utils/badgeUtils';

describe('badgeUtils', () => {
  describe('sanitizeUserStats', () => {
    it('returns default stats when input is empty', () => {
      const result = sanitizeUserStats();
      expect(result).toEqual({
        quizzesCompleted: 0,
        xp: 0,
        streak: 0,
        dailyChallenges: 0,
        perfectQuizzes: 0,
        shares: 0,
      });
    });

    it('merges provided stats with defaults', () => {
      const result = sanitizeUserStats({ xp: 500, streak: 5 });
      expect(result).toEqual({
        quizzesCompleted: 0,
        xp: 500,
        streak: 5,
        dailyChallenges: 0,
        perfectQuizzes: 0,
        shares: 0,
      });
    });
  });

  describe('computeBadgeProgress', () => {
    const badge = {
      id: 'xp-1000',
      condition: { xp: 1000 },
    };

    it('returns 0 when value is undefined or zero', () => {
      const result = computeBadgeProgress(badge, {});
      expect(result).toBe(0);
    });

    it('returns correct progress percentage', () => {
      const result = computeBadgeProgress(badge, { xp: 500 });
      expect(result).toBe(50);
    });

    it('caps progress at 100', () => {
      const result = computeBadgeProgress(badge, { xp: 2000 });
      expect(result).toBe(100);
    });

    it('returns 100 when threshold is 0 (div by zero fallback)', () => {
      const brokenBadge = {
        id: 'invalid',
        condition: { xp: 0 },
      };
      const result = computeBadgeProgress(brokenBadge, { xp: 100 });
      expect(result).toBe(100); // updated to reflect actual logic
    });
  });

  describe('groupBadgesWithProgress', () => {
    const badgeDefs = [
      {
        id: 'badge1',
        title: 'Complete 1 Quiz',
        category: 'Progress',
        condition: { quizzesCompleted: 1 },
      },
      {
        id: 'badge2',
        title: 'Earn 100 XP',
        category: 'Progress',
        condition: { xp: 100 },
      },
      {
        id: 'badge3',
        title: 'Daily Streak of 5',
        category: 'Consistency',
        condition: { streak: 5 },
      },
    ];

    const userStats = {
      quizzesCompleted: 1,
      xp: 50,
      streak: 2,
    };

    it('groups badges into sections with progress status', () => {
      const grouped = groupBadgesWithProgress(badgeDefs, userStats);
      expect(grouped).toEqual([
        {
          title: 'Progress Badges',
          category: 'Progress',
          data: [
            expect.objectContaining({ id: 'badge1', status: 100 }),
            expect.objectContaining({ id: 'badge2', status: 50 }),
          ],
        },
        {
          title: 'Consistency Badges',
          category: 'Consistency',
          data: [
            expect.objectContaining({ id: 'badge3', status: 40 }),
          ],
        },
      ]);
    });

    it('handles empty stats gracefully', () => {
      const grouped = groupBadgesWithProgress(badgeDefs, {});
      grouped.forEach(section => {
        section.data.forEach(badge => {
          expect(badge.status).toBe(0);
        });
      });
    });
  });
});
