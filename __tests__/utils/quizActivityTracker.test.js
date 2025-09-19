import { saveQuizActivity } from '../../utils/quizActivityTracker';
import supabase from '../../hooks/useSupabase';

jest.mock('../../hooks/useSupabase', () => ({
  __esModule: true,
  default: {
    from: jest.fn(),
  },
}));

describe('saveQuizActivity', () => {
  const userId = 'user123';
  const data = {
    quizId: 'quizABC',
    title: 'Sample Quiz',
    questions: [{ q: 'Q1' }, { q: 'Q2' }],
    answeredCount: 2,
    total: 5,
    progress: 0.4,
    status: 'in-progress',
    score: 60,
    xp: 100,
    time: 45,
  };

  const mockUpsert = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    supabase.from.mockImplementation((table) => {
      if (table === 'quiz_activity') {
        return { upsert: mockUpsert };
      }
      return {};
    });
  });

  it('calls supabase upsert with correct payload and conflict config', async () => {
    mockUpsert.mockResolvedValue({ data: { success: true }, error: null });

    const result = await saveQuizActivity(userId, data);

    expect(supabase.from).toHaveBeenCalledWith('quiz_activity');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: userId,
        quiz_id: 'quizABC',
        quiz_title: 'Sample Quiz',
        status: 'in-progress',
        questions: data.questions,
        answered_count: 2,
        total_questions: 5,
        progress: 0.4,
        score: 60,
        xp_earned: 100,
        time_taken_seconds: 45,
        updated_at: expect.any(String),
      }),
      { onConflict: ['user_id', 'quiz_id'] }
    );

    expect(result).toEqual({ result: { success: true } });
  });

  it('logs error and returns error object on failure', async () => {
    const mockError = new Error('Upsert failed');
    mockUpsert.mockResolvedValue({ data: null, error: mockError });

    console.error = jest.fn();

    const result = await saveQuizActivity(userId, data);

    expect(console.error).toHaveBeenCalledWith('Failed to save quiz activity:', mockError);
    expect(result).toEqual({ error: mockError });
  });
});
