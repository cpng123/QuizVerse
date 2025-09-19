import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import AllCategoryQuizScreen from "../../screens/AllCategoryQuizScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));
jest.mock("../../components/BaseScreen", () => {
  return ({ children }) => children;
});
jest.mock("../../components/QuizCard", () => {
  const React = require("react");
  const { Text, TouchableOpacity } = require("react-native");
  return ({ item, onPress }) => (
    <TouchableOpacity testID="quiz-card" onPress={onPress}>
      <Text>{item.name}</Text>
    </TouchableOpacity>
  );
});
jest.mock("../../utils/progressTracker", () => ({
  getQuizProgress: jest.fn(() => Promise.resolve({ completed: 0 })),
}));
jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getUser: jest.fn(() =>
      Promise.resolve({ data: { user: { id: "test-user" } } })
    ),
  },
}));
const mockRoute = {
  params: {
    categoryName: "Math",
    categoryImage: "math.png",
    quizSets: [
      { id: "m1", name: "Math Quiz 1", questions: [], image: "math1.png" },
      { id: "m2", name: "Math Quiz 2", questions: [], image: "math2.png" },
    ],
  },
};
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
};
const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        themeName: "EvergreenPeak",
        changeTheme: jest.fn(),
        theme: { primaryColor: "#0D0073" },
      }}
    >
      <AllCategoryQuizScreen route={mockRoute} navigation={mockNavigation} />
    </AppSettingsContext.Provider>
  );

describe("AllCategoryQuizScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("renders the category title and all quiz cards", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    await waitFor(() => {
      expect(getByText("Math")).toBeTruthy();
    });
    const quizCards = getAllByTestId("quiz-card");
    expect(quizCards.length).toBe(2);
    expect(getByText("Math Quiz 1")).toBeTruthy();
    expect(getByText("Math Quiz 2")).toBeTruthy();
  });

  it("navigates to Quiz screen when a quiz card is pressed", async () => {
    const { getAllByTestId } = renderScreen();
    const cards = await waitFor(() => getAllByTestId("quiz-card"));
    fireEvent.press(cards[0]);
    expect(mockNavigation.navigate).toHaveBeenCalledWith("Quiz", {
      quizTitle: "Math Quiz 1",
      questions: [],
    });
  });

  it("navigates back to AllCategoryScreen when back button is pressed", async () => {
    const { getByTestId } = renderScreen();
    await waitFor(() => {
      expect(getByTestId("header-back")).toBeTruthy();
    });
    fireEvent.press(getByTestId("header-back"));
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it("reverses quiz order when sort toggle is pressed", async () => {
    const { getByText, getAllByText, getByTestId } = renderScreen();
    await waitFor(() => {
      expect(getByText("Math")).toBeTruthy();
    });
    const initialOrder = getAllByText(/Math Quiz/);
    expect(initialOrder[0].props.children).toBe("Math Quiz 1");
    expect(initialOrder[1].props.children).toBe("Math Quiz 2");
    fireEvent.press(getByTestId("sort-toggle"));
    const reversedOrder = getAllByText(/Math Quiz/);
    expect(reversedOrder[0].props.children).toBe("Math Quiz 2");
    expect(reversedOrder[1].props.children).toBe("Math Quiz 1");
  });
});