import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import ThemePickerModal from '../../components/ThemePickerModal';

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }) => <Text>{name}</Text>,
  };
});

describe('ThemePickerModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSelectTheme = jest.fn();

  const setup = (overrideProps = {}) => {
    return render(
      <ThemePickerModal
        visible={true}
        currentTheme="SunfireSummit"
        onClose={mockOnClose}
        onSelectTheme={mockOnSelectTheme}
        {...overrideProps}
      />
    );
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders all theme options correctly', () => {
    const { getByText } = setup();
    expect(getByText('Select Theme')).toBeTruthy();
    expect(getByText('Evergreen Peak')).toBeTruthy();
    expect(getByText('Frostwind Ridge')).toBeTruthy();
    expect(getByText('Sunfire Summit')).toBeTruthy();
    expect(getByText('Twilight Crest')).toBeTruthy();
  });

  it('highlights the current selected theme', () => {
    const { getAllByText } = setup();
    // "checkmark-circle" icon should appear once for currentTheme
    const icons = getAllByText('checkmark-circle');
    expect(icons.length).toBe(1);
  });

  it('calls onSelectTheme and onClose when a theme is selected', () => {
    const { getByText } = setup();
    const frostTheme = getByText('Frostwind Ridge');
    fireEvent.press(frostTheme);

    expect(mockOnSelectTheme).toHaveBeenCalledWith('FrostwindRidge');
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('calls onClose when cancel button is pressed', () => {
    const { getByText } = setup();
    const cancelBtn = getByText('Cancel');
    fireEvent.press(cancelBtn);
    expect(mockOnClose).toHaveBeenCalled();
  });
});