import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import FilterTabs from '../../components/FilterTabs';

describe('FilterTabs Component', () => {
  const mockSetActiveFilter = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  const testCases = [
    {
      name: 'Case 1: all, correct, incorrect',
      filterTypes: ['all', 'correct', 'incorrect'],
      activeFilter: 'correct',
      pressTarget: 'Incorrect',
      expectedPressValue: 'incorrect',
    },
    {
      name: 'Case 2: in progress, completed',
      filterTypes: ['in progress', 'completed'],
      activeFilter: 'in progress',
      pressTarget: 'Completed',
      expectedPressValue: 'completed',
    },
    {
      name: 'Case 3: all, unlocked, locked',
      filterTypes: ['all', 'unlocked', 'locked'],
      activeFilter: 'unlocked',
      pressTarget: 'Locked',
      expectedPressValue: 'locked',
    },
  ];

  testCases.forEach(({ name, filterTypes, activeFilter, pressTarget, expectedPressValue }) => {
    describe(name, () => {
      it('renders all filter labels correctly', () => {
        const { getByText } = render(
          <FilterTabs
            filterTypes={filterTypes}
            activeFilter={activeFilter}
            setActiveFilter={mockSetActiveFilter}
          />
        );

        filterTypes.forEach((type) => {
          const label = type.charAt(0).toUpperCase() + type.slice(1);
          expect(getByText(label)).toBeTruthy();
        });
      });

      it('highlights the active filter with underline and color', () => {
        const { getByText } = render(
          <FilterTabs
            filterTypes={filterTypes}
            activeFilter={activeFilter}
            setActiveFilter={mockSetActiveFilter}
            underlineColor="#FF0000"
          />
        );

        const label = activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1);
        const activeText = getByText(label);
        expect(activeText.props.style).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ color: '#FF0000' }),
          ])
        );
      });

      it('calls setActiveFilter when a tab is pressed', () => {
        const { getByText } = render(
          <FilterTabs
            filterTypes={filterTypes}
            activeFilter={activeFilter}
            setActiveFilter={mockSetActiveFilter}
          />
        );

        const pressableLabel = getByText(pressTarget);
        fireEvent.press(pressableLabel);
        expect(mockSetActiveFilter).toHaveBeenCalledWith(expectedPressValue);
      });
    });
  });
});