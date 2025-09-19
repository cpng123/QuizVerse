import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import { Text } from "react-native";
import HorizontalQuizCard from "../../components/HorizontalQuizCard";
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');

  return {
    Ionicons: ({ name, size, color }) => (
      <Text testID="icon">{`${name}-${size}-${color}`}</Text>
    ),
  };
});


describe("HorizontalQuizCard", () => {
  const mockPress = jest.fn();
  const mockItem = {
    quiz_title: "History Quiz",
    quiz_id: "hist-1",
    questions: Array(10).fill({ q: "Sample?" }),
    difficulty: "Hard",
    image: require("../../assets/Quiz/gen-1.jpg"),
    progress: 0.75,
    score: 80,
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders quiz title, meta, and progress correctly when in-progress", () => {
    const { getByText } = render(
      <HorizontalQuizCard
        item={mockItem}
        onPress={mockPress}
        isCompleted={false}
        color="#28C76F"
      />
    );

    expect(getByText("History Quiz")).toBeTruthy();
    expect(getByText("10 Qs · Hard")).toBeTruthy();
    expect(getByText("Progression")).toBeTruthy();
    expect(getByText("75%")).toBeTruthy(); // 0.75 progress
  });

  it("renders accuracy instead of progression when completed", () => {
    const { getByText } = render(
      <HorizontalQuizCard
        item={mockItem}
        onPress={mockPress}
        isCompleted={true}
        color="#28C76F"
      />
    );

    expect(getByText("Accuracy")).toBeTruthy();
    expect(getByText("80%")).toBeTruthy(); // score = 80
  });

  it("renders correct Ionicons icon for play and refresh based on isCompleted", () => {
    const { getByTestId, rerender } = render(
      <HorizontalQuizCard
        item={mockItem}
        onPress={mockPress}
        isCompleted={false}
        color="#28C76F"
      />
    );

    expect(getByTestId("icon").children[0]).toBe("play-circle-34-#28C76F");

    rerender(
      <HorizontalQuizCard
        item={mockItem}
        onPress={mockPress}
        isCompleted={true}
        color="#28C76F"
      />
    );

    expect(getByTestId("icon").children[0]).toBe("refresh-circle-34-#28C76F");
  });

  it("calls onPress when icon is pressed", () => {
    const { getByRole } = render(
      <HorizontalQuizCard
        item={mockItem}
        onPress={mockPress}
        isCompleted={false}
        color="#28C76F"
      />
    );

    const button = getByRole("button");
    fireEvent.press(button);
    expect(mockPress).toHaveBeenCalled();
  });
});
