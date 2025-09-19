import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import ReviewAnswerScreen from "../../screens/ReviewAnswerScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { useNavigation, useRoute } from "@react-navigation/native";

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

jest.mock("react-native/Libraries/Image/Image", () => "Image");

jest.mock("../../components/BaseScreen", () => {
  return ({ children }) => children;
});

jest.mock("../../utils/bookmarkUtils", () => ({
  getBookmarks: jest.fn(() =>
    Promise.resolve([{ question: "Capital of France?" }])
  ),
  toggleBookmark: jest.fn(() => Promise.resolve("added")),
}));

jest.mock("@react-navigation/native", () => ({
  useNavigation: jest.fn(),
  useRoute: jest.fn(),
}));

jest.mock("../../assets/General/hashtag.png", () => "hashtag.png");
jest.mock("../../assets/General/question.png", () => "question.png");
jest.mock("../../assets/General/correct.png", () => "correct.png");
jest.mock("../../assets/General/wrong.png", () => "wrong.png");
jest.mock("../../assets/General/correct2.png", () => "correct2.png");

const mockNavigation = {
  goBack: jest.fn(),
};
useNavigation.mockReturnValue(mockNavigation);

const mockUserAnswers = [
  {
    question: "What is 2 + 2?",
    correctAnswer: "4",
    selectedAnswer: "4",
    isCorrect: true,
  },
  {
    question: "Capital of France?",
    correctAnswer: "Paris",
    selectedAnswer: "London",
    isCorrect: false,
  },
];

useRoute.mockReturnValue({
  params: {
    userAnswers: mockUserAnswers,
    quizTitle: "Math & Geo",
  },
});

const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        themeName: "default",
        theme: {
          primaryColor: "#000",
          secondaryColor: "#fff",
        },
      }}
    >
      <ReviewAnswerScreen />
    </AppSettingsContext.Provider>
  );

describe("ReviewAnswerScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the header and back button", async () => {
    const { getByText } = renderScreen();
    expect(getByText("Review Questions")).toBeTruthy();
  });

  it("displays all questions with correct and incorrect formatting", async () => {
    const { getByText } = renderScreen();

    expect(getByText("What is 2 + 2?")).toBeTruthy();
    expect(getByText("4")).toBeTruthy();

    expect(getByText("Capital of France?")).toBeTruthy();
    expect(getByText("London")).toBeTruthy();
    expect(getByText("Paris")).toBeTruthy();
  });

  it("shows only correct answer for unanswered (timeout) questions", async () => {
    useRoute.mockReturnValue({
      params: {
        quizTitle: "Timeout Case",
        userAnswers: [
          {
            question: "What is the capital of Japan?",
            correctAnswer: "Tokyo",
            selectedAnswer: "",
            isCorrect: false,
          },
        ],
      },
    });
    const { getByText, queryByText } = renderScreen();
    expect(getByText("What is the capital of Japan?")).toBeTruthy();
    expect(getByText("Tokyo")).toBeTruthy();
    expect(queryByText("London")).toBeNull(); // assuming 'London' or any wrong input
  });

  it("navigates back when back button is pressed", async () => {
    const { getByTestId } = renderScreen();
    fireEvent.press(getByTestId("back-button"));
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it("shows filled bookmark icon if question is already bookmarked", async () => {
    const { getByTestId } = renderScreen();
    const filledIcon = getByTestId("bookmark-icon-1");
    expect(filledIcon).toBeTruthy();
  });

  it("toggles bookmark when bookmark button is pressed", async () => {
    const { getByTestId } = renderScreen();
    fireEvent.press(getByTestId("bookmark-icon-1"));
    const { toggleBookmark } = require("../../utils/bookmarkUtils");
    expect(toggleBookmark).toHaveBeenCalled();
  });
});