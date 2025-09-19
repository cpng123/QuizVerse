import { badgeSync } from '../../utils/badgeSync';
import supabase from '../../hooks/useSupabase';
import { computeBadgeProgress } from '../../utils/badgeUtils';

jest.mock('../../hooks/useSupabase', () => ({
  __esModule: true,
  default: {
    from: jest.fn(),
  },
}));

jest.mock('../../utils/badgeUtils', () => ({
  computeBadgeProgress: jest.fn(),
}));

const mockSelect = jest.fn();
const mockInsert = jest.fn();
const mockFrom = jest.fn();

describe('badgeSync', () => {
  const userId = 'user123';
  const badgeDefinitions = [
    { id: 'badge1', condition: { xp: 100 }, category: 'Progress' },
    { id: 'badge2', condition: { quizzesCompleted: 5 }, category: 'Progress' },
  ];
  const userStats = { xp: 100, quizzesCompleted: 2 };

  beforeEach(() => {
    jest.clearAllMocks();

    supabase.from.mockImplementation((table) => {
      if (table === 'user_badges') {
        return {
          select: mockSelect,
          insert: mockInsert,
        };
      }
      return {};
    });

    mockSelect.mockReturnValue({
      eq: jest.fn(() => ({
        data: [],
        error: null,
      })),
    });

    mockInsert.mockReturnValue({
      error: null,
    });
  });

  it('returns early if required data is missing', async () => {
    console.warn = jest.fn();
    await badgeSync(null, badgeDefinitions, userStats);
    expect(console.warn).toHaveBeenCalledWith('Missing required data for badge sync');
  });

  it('does nothing if no badges are eligible', async () => {
    computeBadgeProgress.mockReturnValue(80); // all below 100
    await badgeSync(userId, badgeDefinitions, userStats);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('inserts newly unlocked badges', async () => {
    computeBadgeProgress.mockImplementation((badge) => (badge.id === 'badge1' ? 100 : 80));

    // Mock one badge already exists
    mockSelect.mockReturnValue({
      eq: jest.fn(() => ({
        data: [{ badge_id: 'badge2' }],
        error: null,
      })),
    });

    mockInsert.mockReturnValue({ error: null });

    await badgeSync(userId, badgeDefinitions, userStats);

    expect(mockInsert).toHaveBeenCalledWith([
      expect.objectContaining({
        user_id: userId,
        badge_id: 'badge1',
      }),
    ]);
  });

  it('does not insert already unlocked badges', async () => {
    computeBadgeProgress.mockReturnValue(100);
    mockSelect.mockReturnValue({
      eq: jest.fn(() => ({
        data: [
          { badge_id: 'badge1' },
          { badge_id: 'badge2' },
        ],
        error: null,
      })),
    });

    await badgeSync(userId, badgeDefinitions, userStats);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('handles fetch error gracefully', async () => {
    console.warn = jest.fn();

    mockSelect.mockReturnValue({
      eq: jest.fn(() => ({
        data: null,
        error: new Error('Fetch error'),
      })),
    });

    await badgeSync(userId, badgeDefinitions, userStats);
    expect(console.warn).toHaveBeenCalledWith('Failed to sync user badges:', 'Fetch error');
  });

  it('handles insert error gracefully (non-23505)', async () => {
    computeBadgeProgress.mockReturnValue(100);

    mockSelect.mockReturnValue({
      eq: jest.fn(() => ({
        data: [],
        error: null,
      })),
    });

    mockInsert.mockReturnValue({
      error: new Error('Insert failed'),
    });

    console.warn = jest.fn();
    await badgeSync(userId, badgeDefinitions, userStats);
    expect(console.warn).toHaveBeenCalledWith('Failed to sync user badges:', 'Insert failed');
  });

  it('ignores insert error with code 23505 (duplicate)', async () => {
    computeBadgeProgress.mockReturnValue(100);

    mockSelect.mockReturnValue({
      eq: jest.fn(() => ({
        data: [],
        error: null,
      })),
    });

    mockInsert.mockReturnValue({
      error: { code: '23505' },
    });

    await badgeSync(userId, badgeDefinitions, userStats);
    expect(console.warn).not.toHaveBeenCalled();
  });
});
