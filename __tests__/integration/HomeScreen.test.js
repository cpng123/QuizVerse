import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import HomeScreen from "../../screens/HomeScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { useCategories } from "../../hooks/useCategories";
import useUserStats from "../../hooks/useUserStats";
jest.mock("@expo/vector-icons", () => {
  return {
    Ionicons: () => null,
  };
});
jest.mock("@react-navigation/native", () => ({
  useFocusEffect: jest.fn((callback) => callback()),
}));
jest.mock(
  "../../components/BaseScreen",
  () =>
    ({ children }) =>
      children
);
jest.mock("../../components/StatsBanner", () => {
  const React = require("react");
  const { View, Text, TouchableOpacity } = require("react-native");
  return ({ stats, onThemePress }) => (
    <View testID="stats-banner">
      <Text testID="username-text">Hello, User</Text>
      <TouchableOpacity testID="theme-button" onPress={onThemePress}>
        <Text>Change Theme</Text>
      </TouchableOpacity>
    </View>
  );
});
jest.mock("../../components/DailyChallenge", () => {
  const React = require("react");
  const { View, Text, TouchableOpacity } = require("react-native");
  return ({ theme, navigation }) => (
    <View testID="daily-challenge">
      <Text>Daily Challenge</Text>
      <TouchableOpacity
        testID="start-challenge-button"
        onPress={() =>
          navigation.navigate("Quiz", {
            quizId: "daily-001",
            quizTitle: "Daily Challenge",
            questions: [],
            isDaily: true,
          })
        }
      >
        <Text>Start Challenge</Text>
      </TouchableOpacity>
    </View>
  );
});
jest.mock("../../components/CategoryCard", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return (props) => (
    <Text testID={props.testID || "category-card"}>{props.item.name}</Text>
  );
});
jest.mock("../../components/QuizCard", () => {
  const React = require("react");
  const { Text, TouchableOpacity } = require("react-native");
  return (props) => (
    <TouchableOpacity
      testID={props.testID || "quiz-card"}
      onPress={props.onPress}
    >
      <Text>{props.item.name}</Text>
    </TouchableOpacity>
  );
});
jest.mock("../../components/ThemePickerModal", () => {
  const React = require("react");
  const { View, Text, TouchableOpacity, Modal } = require("react-native");
  return ({ visible, currentTheme, onSelectTheme, onClose }) => {
    if (!visible) return null;
    return (
      <Modal testID="theme-modal" visible={visible} transparent>
        <View testID="modal-content">
          <Text testID="current-theme">Current: {currentTheme}</Text>
          <TouchableOpacity
            testID="select-dark"
            onPress={() => {
              onSelectTheme("DarkNight");
              onClose();
            }}
          >
            <Text>DarkNight</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="close-modal" onPress={onClose}>
            <Text>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  };
});
jest.mock("../../hooks/useCategories");
jest.mock("../../hooks/useUserStats");
jest.mock("../../hooks/useQuiz", () => ({
  fetchQuizSetsByCategory: jest.fn(async () => ({
    data: [
      { id: "q1", name: "Quiz 1", questions: [], image: "img1.png" },
      { id: "q2", name: "Quiz 2", questions: [], image: "img2.png" },
      { id: "q3", name: "Quiz 3", questions: [], image: "img3.png" },
    ],
  })),
}));
jest.mock("../../utils/quizStats", () => ({
  getQuizStats: jest.fn(() => Promise.resolve({ dayStreak: 5 })),
}));
jest.mock("../../utils/progressTracker", () => ({
  getQuizProgress: jest.fn(() => Promise.resolve({ completed: 2 })),
}));
jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getUser: jest.fn(() =>
      Promise.resolve({ data: { user: { id: "test-user" } } })
    ),
  },
  from: jest.fn(() => ({
    delete: jest.fn(() => ({
      eq: jest.fn().mockReturnThis(),
      then: jest.fn().mockResolvedValue({ error: null }),
    })),
  })),
}));
describe("HomeScreen", () => {
  const mockNavigation = {
    navigate: jest.fn(),
    addListener: jest.fn(() => jest.fn()),
  };
  const mockCategories = [
    { id: "1", name: "General Knowledge", originalId: 1, image: "cat1.png" },
    { id: "2", name: "Books", originalId: 2, image: "cat2.png" },
    { id: "3", name: "Music", originalId: 3, image: "cat3.png" },
    { id: "4", name: "Film", originalId: 4, image: "cat4.png" },
    { id: "5", name: "Video Games", originalId: 5, image: "cat5.png" },
    { id: "6", name: "Science", originalId: 6, image: "cat6.png" },
    { id: "7", name: "History", originalId: 7, image: "cat7.png" },
    { id: "8", name: "Geography", originalId: 8, image: "cat8.png" },
    { id: "9", name: "Math", originalId: 9, image: "cat9.png" },
    { id: "10", name: "Art", originalId: 10, image: "cat10.png" },
  ];
  const mockStats = {
    quiz_count: 15,
    recent_accuracy: 80,
    xp: 1234,
  };
  beforeEach(() => {
    jest.clearAllMocks();
    useCategories.mockReturnValue(mockCategories);
    useUserStats.mockReturnValue({
      stats: mockStats,
      loading: false,
      refetch: jest.fn(),
    });
  });
  const renderScreen = () =>
    render(
      <AppSettingsContext.Provider
        value={{
          themeName: "default",
          changeTheme: jest.fn(),
          theme: { primaryColor: "#0D0073" },
        }}
      >
        <HomeScreen navigation={mockNavigation} />
      </AppSettingsContext.Provider>
    );

  it("renders StatsBanner, DailyChallenge and Explore section", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => {
      expect(getByText("Let's Explore")).toBeTruthy();
      expect(getByText("View All")).toBeTruthy();
      expect(getByText("Explore All Categories")).toBeTruthy();
    });
  });

  it('navigates to AllCategories when "View All" is pressed', async () => {
    const { getByText } = renderScreen();
    await waitFor(() => {
      fireEvent.press(getByText("View All"));
    });
    expect(mockNavigation.navigate).toHaveBeenCalledWith("AllCategories");
  });

  it("navigates to AllCategories when 'Explore All Categories' button is pressed", async () => {
    const { getByText } = renderScreen();
    const exploreAllBtn = getByText("Explore All Categories");
    fireEvent.press(exploreAllBtn);
    expect(mockNavigation.navigate).toHaveBeenCalledWith("AllCategories");
  });

  it("navigates to AllCategoriesQuiz when Load More is pressed for a category", async () => {
    const { getAllByText } = renderScreen();
    await waitFor(() => {
      const loadMoreButtons = getAllByText("Load More");
      expect(loadMoreButtons.length).toBeGreaterThan(0);
    });
    const loadMoreButtons = getAllByText("Load More");
    fireEvent.press(loadMoreButtons[0]);
    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      "AllCategoriesQuiz",
      expect.objectContaining({
        categoryName: expect.any(String),
        quizSets: expect.any(Array),
        categoryImage: expect.any(String),
      })
    );
  });

  it("renders 8 featured categories in horizontal scroll list", async () => {
    const { getByTestId, getAllByTestId } = renderScreen();
    const list = getByTestId("explore-list");
    expect(list.props.horizontal).toBe(true);
    await waitFor(() => {
      const items = getAllByTestId("explore-item");
      expect(items.length).toBe(8);
    });
  });

  it("renders only 2 quiz cards per category", async () => {
    const { getAllByTestId, queryAllByTestId } = renderScreen();
    await waitFor(() => {
      expect(queryAllByTestId("quiz-card").length).toBeGreaterThan(0);
    });
    const quizCards = getAllByTestId("quiz-card");
    expect(quizCards.length).toBeLessThanOrEqual(10);
  });

  it("shows Daily Challenge section and starts quiz when button is pressed", async () => {
    const { getByTestId, getByText } = renderScreen();
    await waitFor(() => {
      expect(getByTestId("daily-challenge")).toBeTruthy();
      expect(getByText("Start Challenge")).toBeTruthy();
    });
    fireEvent.press(getByTestId("start-challenge-button"));
    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      "Quiz",
      expect.objectContaining({
        quizId: "daily-001",
        isDaily: true,
      })
    );
  });

  it("navigates to Quiz screen when a quiz card is pressed", async () => {
    const { getAllByTestId } = renderScreen();
    await waitFor(() => {
      const quizCards = getAllByTestId("quiz-card");
      expect(quizCards.length).toBeGreaterThan(0);
    });
    const quizCards = getAllByTestId("quiz-card");
    fireEvent.press(quizCards[0]);
    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      "Quiz",
      expect.objectContaining({
        quizId: expect.any(String),
        quizTitle: expect.any(String),
        questions: expect.any(Array),
      })
    );
  });

  it("shows ThemePickerModal and applies theme when a new theme is selected", async () => {
    const mockChangeTheme = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <AppSettingsContext.Provider
        value={{
          themeName: "EvergreenPeak",
          changeTheme: mockChangeTheme,
          theme: { primaryColor: "#0D0073", bannerImage: "mock-banner.png" },
          hapticsEnabled: true,
          soundEnabled: true,
          setHapticsEnabled: jest.fn(),
          setSoundEnabled: jest.fn(),
        }}
      >
        <HomeScreen navigation={mockNavigation} />
      </AppSettingsContext.Provider>
    );
    fireEvent.press(getByTestId("theme-button"));
    await waitFor(() => {
      expect(getByTestId("theme-modal")).toBeTruthy();
      expect(getByTestId("current-theme").props.children).toContain(
        "EvergreenPeak"
      );
    });
    fireEvent.press(getByTestId("select-dark"));
    expect(mockChangeTheme).toHaveBeenCalledWith("DarkNight");
    await waitFor(() => {
      expect(queryByTestId("theme-modal")).toBeNull();
    });
  });
});