import React from "react";
import { render, waitFor, fireEvent } from "@testing-library/react-native";
import ResultScreen from "../../screens/ResultsScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { useNavigation, useRoute } from "@react-navigation/native";
jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: jest.fn(),
  useRoute: jest.fn(),
}));
jest.mock("react-native/Libraries/Share/Share", () => ({
  share: jest.fn(() => Promise.resolve({ action: "sharedAction" })),
  sharedAction: "sharedAction",
  dismissedAction: "dismissedAction",
}));
jest.mock("react-native/Libraries/Image/Image", () => "Image");
const mockInsert = jest.fn(() => Promise.resolve({ error: null }));
jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getUser: jest.fn(() =>
      Promise.resolve({ data: { user: { id: "test-user" } } })
    ),
  },
  from: jest.fn(() => ({
    insert: mockInsert,
  })),
}));
jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(() => Promise.resolve("[]")),
  setItem: jest.fn(() => Promise.resolve()),
}));
jest.mock("../../utils/quizStats", () => ({
  getQuizStats: jest.fn(() =>
    Promise.resolve({
      quizTaken: 10,
      recentAccuracy: 80,
      dayStreak: 5,
    })
  ),
}));
jest.mock("../../utils/quoteService", () => ({
  fetchZenQuote: jest.fn(() =>
    Promise.resolve("Believe in yourself and all that you are.")
  ),
}));
const mockNavigation = {
  navigate: jest.fn(),
  reset: jest.fn(),
};
useNavigation.mockReturnValue(mockNavigation);

const mockParams = {
  xp: 150,
  timeTaken: 78,
  quizTitle: "Math Basics",
  questions: Array(10).fill({}),
  userAnswer: Array(10).fill({ isCorrect: true }),
};
useRoute.mockReturnValue({ params: mockParams });

const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        themeName: "EvergreenPeak",
        theme: { primaryColor: "#0D0073", resultBg: "mock-bg.png" },
      }}
    >
      <ResultScreen />
    </AppSettingsContext.Provider>
  );

const customRender = (overrideParams = {}) => {
  useRoute.mockReturnValue({
    params: {
      ...mockParams,
      ...overrideParams,
    },
  });
  return render(
    <AppSettingsContext.Provider
      value={{
        themeName: "EvergreenPeak",
        theme: { primaryColor: "#0D0073", resultBg: "mock-bg.png" },
      }}
    >
      <ResultScreen />
    </AppSettingsContext.Provider>
  );
};

describe("ResultScreen Basic UI", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders result score, XP, and time taken correctly", async () => {
    const { getByTestId, getByText } = renderScreen();
    await waitFor(() => {
      expect(getByTestId("result-score").props.children.join("")).toBe("100%");
    });
    expect(getByText("+150 XP")).toBeTruthy();
    expect(getByText(/min|sec/i)).toBeTruthy();
  });

  it("formats time correctly for > 60 seconds", async () => {
    const { getByText } = customRender({ timeTaken: 125 });
    await waitFor(() => {
      expect(getByText(/2 min\s*5 sec/)).toBeTruthy();
    });
  });

  it("renders the motivational quote after loading", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => {
      expect(
        getByText("Believe in yourself and all that you are.")
      ).toBeTruthy();
    });
  });

  it("navigates to Home when Return Home button is pressed", async () => {
    const { getByText } = renderScreen();
    const returnBtn = await waitFor(() => getByText("Return Home"));
    fireEvent.press(returnBtn);
    expect(mockNavigation.reset).toHaveBeenCalledWith({
      index: 0,
      routes: [
        {
          name: "Main",
          state: {
            routes: [{ name: "Home" }],
          },
        },
      ],
    });
  });

  it("navigates to ReviewAnswerScreen with correct data", async () => {
    const { getByText } = renderScreen();
    const reviewBtn = await waitFor(() => getByText("Review Answer"));
    fireEvent.press(reviewBtn);
    expect(mockNavigation.navigate).toHaveBeenCalledWith("ReviewAnswerScreen", {
      reviewData: mockParams.questions,
      userAnswers: mockParams.userAnswer,
      quizTitle: mockParams.quizTitle,
    });
  });

  it("shares the result and logs it to Supabase", async () => {
    const { getByText } = renderScreen();
    const { Share } = require("react-native");
    const shareBtn = await waitFor(() => getByText("Share Result"));
    fireEvent.press(shareBtn);
    await waitFor(() => {
      expect(Share.share).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining("I scored 100%"),
        })
      );
    });
    expect(mockInsert).toHaveBeenCalledWith([
      expect.objectContaining({
        user_id: "test-user",
        type: "quiz",
        target_id: "Math Basics",
      }),
    ]);
  });
});