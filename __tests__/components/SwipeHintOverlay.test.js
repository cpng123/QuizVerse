import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SwipeHintOverlay from '../../components/SwipeHintOverlay';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock('react-native/Libraries/Image/AssetRegistry', () => ({
  getAssetByID: jest.fn(() => ({
    uri: 'mocked-image',
  })),
}));

jest.mock('react-native/Libraries/Image/Image', () => 'Image');

describe('SwipeHintOverlay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows overlay if STORAGE_KEY is not set', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { getByTestId, getByRole } = render(<SwipeHintOverlay />);

    // Wait for overlay to show
    await waitFor(() => {
      expect(getByTestId('overlay')).toBeTruthy();
    });

    expect(AsyncStorage.getItem).toHaveBeenCalledWith('gestureHintShown');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('gestureHintShown', 'true');
  });

  it('does not show overlay if STORAGE_KEY already set', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce('true');

    const { queryByTestId } = render(<SwipeHintOverlay />);

    await waitFor(() => {
      expect(queryByTestId('overlay')).toBeNull();
    });

    expect(AsyncStorage.getItem).toHaveBeenCalledWith('gestureHintShown');
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  it('hides overlay when tapped', async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { getByTestId, queryByTestId } = render(<SwipeHintOverlay />);

    await waitFor(() => {
      expect(getByTestId('overlay')).toBeTruthy();
    });

    fireEvent.press(getByTestId('overlay'));

    await waitFor(() => {
      expect(queryByTestId('overlay')).toBeNull();
    });
  });
});