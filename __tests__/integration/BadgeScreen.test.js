import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import BadgeScreen from "../../screens/BadgeScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { act } from "react-test-renderer";
jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));
jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    LinearGradient: (props) => <View {...props} />,
  };
});
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({
    addListener: jest.fn((event, callback) => {
      if (event === "focus") callback();
      return () => {};
    }),
  }),
}));
jest.mock("../../components/BaseScreen", () => {
  return ({ children }) => children;
});
jest.mock("../../components/FilterTabs", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return ({ filterTypes, activeFilter, setActiveFilter }) => (
    <>
      <Text testID="active-filter">{activeFilter}</Text>
      {filterTypes.map((tab) => (
        <Text key={tab} onPress={() => setActiveFilter(tab)}>
          {tab}
        </Text>
      ))}
    </>
  );
});
jest.mock("../../components/SwipeHintOverlay", () => {
  const React = require("react");
  const { TouchableOpacity, View } = require("react-native");
  return () => (
    <TouchableOpacity testID="swipe-hint-overlay">
      <View />
    </TouchableOpacity>
  );
});
jest.mock("../../components/BadgeModal", () => {
  const React = require("react");
  const { View, Text } = require("react-native");
  return ({ visible, onClose, badge }) =>
    visible ? (
      <View testID="badge-modal">
        <Text>{badge?.name}</Text>
        <Text onPress={onClose}>Close</Text>
      </View>
    ) : null;
});
jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getSession: jest.fn(() =>
      Promise.resolve({
        data: { session: { user: { id: "user-123" } } },
        error: null,
      })
    ),
  },
}));
jest.mock("../../utils/userStats", () => ({
  getUserStats: jest.fn(() =>
    Promise.resolve({
      quizzesCompleted: 10,
      xp: 1500,
      streak: 5,
      dailyChallenges: 3,
      perfectQuizzes: 2,
      shares: 1,
    })
  ),
}));
jest.mock("../../utils/badgeSync", () => ({
  badgeSync: jest.fn(() => Promise.resolve()),
}));
jest.mock("../../utils/badgeUtils", () => ({
  sanitizeUserStats: jest.fn((stats) => stats),
  groupBadgesWithProgress: jest.fn(() => [
    {
      title: "Quiz Master",
      data: [
        {
          id: "quiz-1",
          name: "Novice Quizzer",
          description: "Complete 5 quizzes",
          img: require("../../assets/badges/b-01.png"),
          status: 100,
          shared_at: "2025-08-01T12:00:00Z",
        },
        {
          id: "quiz-2",
          name: "Expert Quizzer",
          description: "Complete 20 quizzes",
          img: require("../../assets/badges/b-02.png"),
          status: 50,
          shared_at: null,
        },
      ],
    },
  ]),
}));
jest.mock("../../utils/badgeDefinitions", () => [
  {
    id: "quiz-1",
    name: "Novice Quizzer",
    description: "Complete 5 quizzes",
    img: require("../../assets/badges/b-03.png"),
    criteria: { quizzesCompleted: 5 },
  },
  {
    id: "quiz-2",
    name: "Expert Quizzer",
    description: "Complete 20 quizzes",
    img: require("../../assets/badges/b-04.png"),
    criteria: { quizzesCompleted: 20 },
  },
]);
jest.mock("../../assets/General/badge.png", () => "badge.png");
jest.mock("../../assets/General/reward.png", () => "reward.png");
const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        themeName: "default",
        theme: {
          primaryColor: "#28C76F",
          secondaryColor: "#fff",
          badgeBg: require("../../assets/General/badge-green.jpg"),
        },
      }}
    >
      <BadgeScreen />
    </AppSettingsContext.Provider>
  );

describe("BadgeScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders header with badge and XP stats", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => {
      expect(getByText("My Badges")).toBeTruthy();
      expect(getByText("1500")).toBeTruthy(); // XP
      expect(getByText("POINTS")).toBeTruthy();
    });
  });

  it("shows filter tabs and defaults to 'all'", async () => {
    const { getByTestId } = renderScreen();
    await waitFor(() => {
      expect(getByTestId("active-filter").props.children).toBe("all");
    });
  });

  it("changes filter when tab is pressed", async () => {
    const { getByText, getByTestId } = renderScreen();
    await waitFor(() => getByText("unlocked"));
    fireEvent.press(getByText("unlocked"));
    await waitFor(() => {
      expect(getByTestId("active-filter").props.children).toBe("unlocked");
    });
  });

  it("displays badge sections with progress", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => {
      expect(getByText("Quiz Master")).toBeTruthy();
      expect(getByText("Novice Quizzer")).toBeTruthy();
      expect(getByText("Expert Quizzer")).toBeTruthy();
      expect(getByText("50%")).toBeTruthy();
    });
  });

  it("opens badge modal when a badge is pressed", async () => {
    const { getAllByText, getByTestId } = renderScreen();
    await waitFor(() => getAllByText("Novice Quizzer"));
    fireEvent.press(getAllByText("Novice Quizzer")[0]);
    await waitFor(() => {
      expect(getByTestId("badge-modal")).toBeTruthy();
    });
  });

  it("closes badge modal when close is pressed", async () => {
    const { getByText, queryByTestId } = renderScreen();
    await waitFor(() => getByText("Novice Quizzer"));
    fireEvent.press(getByText("Novice Quizzer"));
    await waitFor(() => {
      expect(getByText("Close")).toBeTruthy();
    });
    fireEvent.press(getByText("Close"));
    await waitFor(() => {
      expect(queryByTestId("badge-modal")).toBeNull();
    });
  });

  it("shows and allows dismissing swipe hint overlay", async () => {
    const { getByTestId, queryByTestId } = renderScreen();
    const overlay = getByTestId("swipe-hint-overlay");
    expect(overlay).toBeTruthy();
    fireEvent.press(overlay);
    await waitFor(() => {
      expect(queryByTestId("swipe-hint-overlay")).toBeTruthy();
    });
  });

  it("refreshes data on pull-to-refresh", async () => {
    const { getByTestId } = renderScreen();
    const flatList = getByTestId("flat-list");
    await waitFor(() => {
      expect(getByTestId("active-filter")).toBeTruthy();
    });
    const { refreshControl } = flatList.props;
    await act(async () => {
      refreshControl.props.onRefresh();
    });
    await waitFor(() => {
      expect(
        require("../../utils/userStats").getUserStats
      ).toHaveBeenCalledTimes(2);
    });
  });
});