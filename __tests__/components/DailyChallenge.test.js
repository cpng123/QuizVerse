import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import DailyChallenge from "../../components/DailyChallenge";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { generateDailyChallenge } from "../../hooks/useQuiz";

jest.mock("@react-native-async-storage/async-storage");
jest.mock("../../hooks/useQuiz", () => ({
  generateDailyChallenge: jest.fn(),
}));

const mockTheme = {
  accentColor: "#28C76F",
  challengeBg: { uri: "mock-bg" },
};

const mockNavigation = {
  navigate: jest.fn(),
};

describe("DailyChallenge", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders start button if not completed", async () => {
    const mockQuestions = Array(10).fill({ question: "Q?" });

    AsyncStorage.getItem.mockImplementation((key) => {
      if (key === "dailyChallengeCompletedDate") return Promise.resolve(null);
      return Promise.resolve(null);
    });

    generateDailyChallenge.mockResolvedValue({
      questions: mockQuestions,
    });

    const { getByText } = render(
      <DailyChallenge navigation={mockNavigation} theme={mockTheme} />
    );

    await waitFor(() => {
      expect(getByText("Start Challenge")).toBeTruthy();
      expect(generateDailyChallenge).toHaveBeenCalled();
    });

    fireEvent.press(getByText("Start Challenge"));

    await waitFor(() => {
      expect(mockNavigation.navigate).toHaveBeenCalledWith("Quiz", {
        quizTitle: "Daily Challenge",
        questions: mockQuestions,
      });
    });
  });

  it("renders review button if challenge completed today", async () => {
    const today = new Date().toISOString().split("T")[0];
    AsyncStorage.getItem.mockImplementation((key) => {
      if (key === "dailyChallengeCompletedDate") return Promise.resolve(today);
      if (key === "dailyChallengeUserAnswers")
        return Promise.resolve(JSON.stringify(["A"]));
      if (key === "dailyChallengeQuestions")
        return Promise.resolve(JSON.stringify([{ question: "Q?" }]));
      return Promise.resolve(null);
    });

    generateDailyChallenge.mockResolvedValue({
      questions: Array(10).fill({ question: "Q?" }),
    });

    const { getByText } = render(
      <DailyChallenge navigation={mockNavigation} theme={mockTheme} />
    );

    await waitFor(() => {
      expect(getByText("Review Answers")).toBeTruthy();
    });

    fireEvent.press(getByText("Review Answers"));
    expect(mockNavigation.navigate).toHaveBeenCalledWith("ReviewAnswerScreen", {
      quizTitle: "Daily Challenge",
      reviewData: [{ question: "Q?" }],
      userAnswers: ["A"],
    });
  });
});
