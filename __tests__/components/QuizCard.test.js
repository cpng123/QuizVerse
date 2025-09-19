import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import QuizCard from '../../components/QuizCard';
jest.mock('@expo/vector-icons', () => {
  return {
    Ionicons: () => null,
  };
});

const mockItem = {
  name: 'Test Quiz',
  difficulty: 'Hard',
  progress: 0.75,
  questions: Array(10).fill({}),
  image: require('../../assets/Quiz/gen-1.jpg'),
};

const mockTheme = {
  primaryColor: '#28C76F',
};

describe('QuizCard', () => {
  it('renders quiz title, metadata, and progress correctly', () => {
    const { getByText } = render(
      <QuizCard item={mockItem} theme={mockTheme} onPress={() => {}} />
    );

    expect(getByText('Test Quiz')).toBeTruthy();
    expect(getByText('10 Qs · Hard')).toBeTruthy();
    expect(getByText('Progression')).toBeTruthy();
    expect(getByText('75%')).toBeTruthy();
  });

  it('calls onPress when play button is pressed', () => {
    const mockPress = jest.fn();

    const { getByRole } = render(
      <QuizCard item={mockItem} theme={mockTheme} onPress={mockPress} />
    );

    const playButton = getByRole('button');
    fireEvent.press(playButton);
    expect(mockPress).toHaveBeenCalled();
  });

  it('applies correct progress bar width and theme color', () => {
    const { getByTestId } = render(
      <QuizCard item={mockItem} theme={mockTheme} onPress={() => {}} />
    );

    const progressBar = getByTestId('progress-bar-fill');
    expect(progressBar.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          width: '75%',
          backgroundColor: '#28C76F',
        }),
      ])
    );
  });
});
