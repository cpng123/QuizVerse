import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import StatsBanner from '../../components/StatsBanner';
import { AppSettingsContext } from '../../utils/AppSettingsContext';

jest.mock('../../hooks/useSupabase', () => ({
  auth: {
    getSession: jest.fn(() =>
      Promise.resolve({
        data: { session: { user: { id: 'user123' } } },
        error: null,
      })
    ),
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn(() =>
      Promise.resolve({
        data: { username: 'TestUser' },
        error: null,
      })
    ),
  })),
}));

jest.mock('react-native/Libraries/Image/Image', () => 'Image');

const mockTheme = {
  bannerImage: { uri: 'mock-banner' },
};

describe('StatsBanner', () => {
  const mockStats = {
    quizTaken: 12,
    recentAccuracy: 87,
    dayStreak: 5,
  };

  it('renders loading first, then username and stats', async () => {
    const { getByText, queryByText } = render(
      <AppSettingsContext.Provider value={{ theme: mockTheme }}>
        <StatsBanner stats={mockStats} />
      </AppSettingsContext.Provider>
    );

    expect(getByText('Loading...')).toBeTruthy();

    await waitFor(() => {
      expect(getByText('Hello, TestUser')).toBeTruthy();
    });

    expect(getByText('12')).toBeTruthy();
    expect(getByText('87%')).toBeTruthy();
    expect(getByText('5')).toBeTruthy();
    expect(queryByText('Loading...')).toBeNull();
  });

  it('calls onThemePress when theme icon is tapped', async () => {
    const mockPress = jest.fn();

    const { getByRole } = render(
      <AppSettingsContext.Provider value={{ theme: mockTheme }}>
        <StatsBanner stats={mockStats} onThemePress={mockPress} />
      </AppSettingsContext.Provider>
    );

    await waitFor(() => getByRole('button'));

    const button = getByRole('button');
    fireEvent.press(button);

    expect(mockPress).toHaveBeenCalled();
  });
});
