jest.mock('@react-native-async-storage/async-storage'); // Use mock
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getQuizStats } from '../../utils/quizStats';
import dayjs from 'dayjs';

describe('getQuizStats', () => {
  it('returns default stats when no history exists', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const stats = await getQuizStats();

    expect(stats).toEqual({
      quizTaken: 0,
      recentAccuracy: 0,
      dayStreak: 0,
    });
  });

  it('correctly calculates quizTaken and recentAccuracy', async () => {
    const fakeHistory = [
      { id: '1', score: 80, date: dayjs().subtract(0, 'day').format('YYYY-MM-DD') },
      { id: '2', score: 60, date: dayjs().subtract(1, 'day').format('YYYY-MM-DD') },
      { id: '3', score: 100, date: dayjs().subtract(2, 'day').format('YYYY-MM-DD') },
      { id: '4', score: 90, date: dayjs().subtract(3, 'day').format('YYYY-MM-DD') },
      { id: '5', score: 70, date: dayjs().subtract(4, 'day').format('YYYY-MM-DD') },
    ];

    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(fakeHistory));

    const stats = await getQuizStats();

    expect(stats.quizTaken).toBe(5); // 5 unique IDs
    expect(stats.recentAccuracy).toBe(80); // (80+60+100+90+70)/5 = 80
    expect(stats.dayStreak).toBe(5); // Continuous streak for 5 days
  });

  it('handles invalid JSON gracefully', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce('NOT_JSON');

    const stats = await getQuizStats();

    expect(stats).toEqual({
      quizTaken: 0,
      recentAccuracy: 0,
      dayStreak: 0,
    });
  });

  it('handles malformed history (non-array)', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify({ invalid: true }));

    const stats = await getQuizStats();

    expect(stats).toEqual({
      quizTaken: 0,
      recentAccuracy: 0,
      dayStreak: 0,
    });
  });
});
