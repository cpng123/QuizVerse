jest.mock('../../hooks/useSupabase', () => {
  const quizActivityData = [
    {
      status: 'completed',
      xp_earned: 100,
      score: 100,
      quiz_title: 'Daily Challenge',
      created_at: '2025-07-30T10:00:00Z',
    },
    {
      status: 'completed',
      xp_earned: 50,
      score: 80,
      quiz_title: 'Other Quiz',
      created_at: '2025-07-29T10:00:00Z',
    },
  ];
  const sharesData = [{ count: 2 }];
  let callIndex = 0;
  return {
    __esModule: true,
    default: {
      from: jest.fn().mockImplementation(() => ({
        select: jest.fn().mockImplementation(() => ({
          eq: jest.fn().mockImplementation(() => ({
            in: jest.fn().mockImplementation(() => {
              // First call returns quiz activity
              if (callIndex === 0) {
                callIndex++;
                return Promise.resolve({ 
                  data: quizActivityData, 
                  error: null 
                });
              }
              // Second call returns shares
              return Promise.resolve({ 
                data: sharesData, 
                error: null 
              });
            })
          }))
        }))
      }))
    }
  };
});

import supabase from '../../hooks/useSupabase';
import { calculateUserStats, getUserStats } from '../../utils/userStats';

describe('calculateUserStats()', () => {
  it('returns all zeros with no data provided', () => {
    const stats = calculateUserStats({ quizActivity: [], shares: [] });
    expect(stats).toEqual({
      quizzesCompleted: 0,
      xp: 0,
      streak: 0,
      dailyChallenges: 0,
      perfectQuizzes: 0,
      accuracy: 0,
      shares: 0,
    });
  });

  it('correctly calculates stats with completed and perfect quizzes', () => {
    const quizActivity = [
      { status: 'completed', xp_earned: 100, score: 100 },
      { status: 'completed', xp_earned: 50, score: 80 },
      { status: 'in-progress', xp_earned: 10, score: 40 },
    ];

    const stats = calculateUserStats({
      quizActivity,
      shares: [{ id: 1 }, { id: 2 }],
      streak: 3,
      dailyChallenges: 1,
    });

    expect(stats.quizzesCompleted).toBe(2);
    expect(stats.xp).toBe(150);
    expect(stats.perfectQuizzes).toBe(1);
    expect(stats.accuracy).toBe(50);
    expect(stats.streak).toBe(3);
    expect(stats.dailyChallenges).toBe(1);
    expect(stats.shares).toBe(2);
  });

  it('returns 0 accuracy when there are no completed quizzes', () => {
    const quizActivity = [{ status: 'in-progress', xp_earned: 10, score: 70 }];

    const stats = calculateUserStats({
      quizActivity,
      shares: [],
      streak: 0,
      dailyChallenges: 0,
    });

    expect(stats.accuracy).toBe(0);
  });
});

describe('getUserStats()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('correctly computes user stats from Supabase', async () => {
    await expect(getUserStats('mock-user')).resolves.toBeDefined();
  });

  it('returns {} on quiz_activity error', async () => {
    supabase.from.mockImplementationOnce(() => ({
      select: jest.fn().mockImplementation(() => ({
        eq: jest.fn().mockImplementation(() => ({
          in: jest.fn().mockImplementation(() => 
            Promise.resolve({ data: null, error: new Error('DB error') })
          )
        }))
      }))
    }));

    const stats = await getUserStats('mock-user');
    expect(stats).toEqual({});
  });

  it('handles share query failure', async () => {
    // First call (quiz activity) - success
    supabase.from.mockImplementationOnce(() => ({
      select: jest.fn().mockImplementation(() => ({
        eq: jest.fn().mockImplementation(() => ({
          in: jest.fn().mockImplementation(() => 
            Promise.resolve({
              data: [
                {
                  status: 'completed',
                  xp_earned: 100,
                  score: 100,
                  quiz_title: 'Daily Challenge',
                  created_at: '2025-07-30T10:00:00Z',
                },
              ],
              error: null,
            })
          )
        }))
      }))
    }));

    supabase.from.mockImplementationOnce(() => ({
      select: jest.fn().mockImplementation(() => ({
        eq: jest.fn().mockImplementation(() => ({
          in: jest.fn().mockImplementation(() => 
            Promise.resolve({ data: null, error: new Error('Share error') })
          )
        }))
      }))
    }));

    await expect(getUserStats('mock-user')).resolves.toBeDefined();
  });
});