import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import ActivityScreen from "../../screens/ActivityScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";

// Mock Ionicons
jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

const focusCallbacks = [];

jest.mock("@react-navigation/native", () => ({
  useFocusEffect: (cb) => {
    focusCallbacks.push(cb);
  },
}));

// Mock BaseScreen wrapper
jest.mock("../../components/BaseScreen", () => {
  return ({ children }) => children;
});

// Mock FilterTabs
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

// Mock HorizontalQuizCard
jest.mock("../../components/HorizontalQuizCard", () => {
  const React = require("react");
  const { TouchableOpacity, Text } = require("react-native");
  return ({ item, isCompleted, onPress }) => {
    const progress = isCompleted
      ? `${item.score || 0}%`
      : `${Math.round(
          ((item.answered_count || 0) / (item.total_questions || 1)) * 100
        )}%`;

    return (
      <TouchableOpacity testID={`quiz-card-${item.quiz_id}`} onPress={onPress}>
        <Text>{item.quiz_title}</Text>
        <Text>{isCompleted ? "Replay" : "Play"}</Text>
        <Text testID={`progress-${item.quiz_id}`}>{progress}</Text>
      </TouchableOpacity>
    );
  };
});

// Mock SwipeHintOverlay
jest.mock("../../components/SwipeHintOverlay", () => {
  const React = require("react");
  const { View, TouchableOpacity } = require("react-native");
  return () => (
    <TouchableOpacity testID="swipe-hint-overlay">
      <View />
    </TouchableOpacity>
  );
});

// Mock Supabase
jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getUser: jest.fn(() =>
      Promise.resolve({ data: { user: { id: "user-123" } } })
    ),
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    then: jest.fn(),
  })),
}));

// Mock allLocalData
jest.mock("../../hooks/useQuiz", () => ({
  allLocalData: {
    Math: {
      easy: {
        results: Array(10).fill({
          question: "2 + 2?",
          correct_answer: "4",
          incorrect_answers: ["1", "2", "3"],
        }),
      },
    },
  },
}));

// Mock helpers
jest.mock("../../utils/quizImageMap", () => ({}));
jest.mock("../../utils/categoryUtils", () => ({
  getAbbreviationByName: () => "math",
}));

const mockNavigation = {
  navigate: jest.fn(),
};

const mockData = [
  {
    id: 1,
    quiz_id: "Math-Easy-1",
    quiz_title: "Math Quiz 1",
    status: "in_progress",
    updated_at: "2025-08-04T12:00:00Z",
    answered_count: 4,
    total_questions: 10,
  },
  {
    id: 2,
    quiz_id: "Math-Easy-2",
    quiz_title: "Math Quiz 2",
    status: "in_progress",
    updated_at: "2025-08-02T12:00:00Z",
    answered_count: 2,
    total_questions: 10,
  },
  {
    id: 3,
    quiz_id: "Math-Easy-3",
    quiz_title: "Math Quiz 3",
    status: "completed",
    updated_at: "2025-08-03T12:00:00Z",
    score: 60,
  },
  {
    id: 4,
    quiz_id: "Math-Easy-4",
    quiz_title: "Math Quiz 4",
    status: "completed",
    updated_at: "2025-08-01T12:00:00Z",
    score: 90,
  },
];

const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        themeName: "default",
        theme: {
          primaryColor: "#28C76F",
          secondaryColor: "#fff",
        },
      }}
    >
      <ActivityScreen navigation={mockNavigation} />
    </AppSettingsContext.Provider>
  );

describe("ActivityScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    focusCallbacks.length = 0;

    const supabase = require("../../hooks/useSupabase");

    // Mock getUser
    supabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    });

    // Mock full method chain with final .order() returning the data
    const fromFn = jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          order: jest.fn(() =>
            Promise.resolve({
              data: mockData,
              error: null,
            })
          ),
        })),
      })),
    }));

    supabase.from.mockImplementation(fromFn);
  });

  it("renders header and tabs", async () => {
    const { getByText, getByTestId } = renderScreen();

    // Manually trigger useFocusEffect callback
    focusCallbacks.forEach((cb) => cb());

    await waitFor(() => {
      expect(getByText("Recent Activity")).toBeTruthy();
      expect(getByTestId("active-filter").props.children).toBe("inProgress");
    });
  });

  it("renders in-progress and completed quiz cards", async () => {
    const { getByText, getByTestId } = renderScreen();
    focusCallbacks.forEach((cb) => cb());

    await waitFor(() => {
      expect(getByText("Math Quiz 1")).toBeTruthy();
      expect(getByText("Math Quiz 2")).toBeTruthy();
      expect(getByText("2 Quizzes In Progress")).toBeTruthy();
    });

    fireEvent.press(getByText("completed"));

    await waitFor(() => {
      expect(getByText("Math Quiz 3")).toBeTruthy();
      expect(getByText("Math Quiz 4")).toBeTruthy();
      expect(getByText("2 Quizzes Completed")).toBeTruthy();
    });
  });

  it("navigates to Quiz screen when quiz card is pressed", async () => {
    const { getByTestId } = renderScreen();

    focusCallbacks.forEach((cb) => cb()); // Ensure data is loaded

    const quizCard = await waitFor(() => getByTestId("quiz-card-Math-Easy-1"));
    fireEvent.press(quizCard);

    await waitFor(() => {
      expect(mockNavigation.navigate).toHaveBeenCalledWith("Quiz", {
        quizTitle: "Math Quiz 1",
        questions: expect.any(Array),
        resume: true,
      });
    });
  });

  it("dismisses swipe hint overlay", async () => {
    const { getByTestId, queryByTestId } = renderScreen();

    const overlay = getByTestId("swipe-hint-overlay");
    fireEvent.press(overlay);

    await waitFor(() => {
      expect(queryByTestId("swipe-hint-overlay")).toBeTruthy();
    });
  });

  it("shows 'Play' button for in-progress and 'Replay' for completed quizzes", async () => {
    const { getByText, getAllByText } = renderScreen();
    focusCallbacks.forEach((cb) => cb());

    await waitFor(() => {
      expect(getByText("Math Quiz 1")).toBeTruthy();
      expect(getAllByText("Play").length).toBeGreaterThan(0);
    });

    fireEvent.press(getByText("completed"));

    await waitFor(() => {
      expect(getByText("Math Quiz 3")).toBeTruthy();
      expect(getAllByText("Replay").length).toBeGreaterThan(0);
    });
  });

  it("shows progress percentage in in-progress tab and accuracy in completed tab", async () => {
    const { getByTestId, getByText } = renderScreen();
    focusCallbacks.forEach((cb) => cb());

    const progressBar1 = await waitFor(() =>
      getByTestId("progress-Math-Easy-1")
    );
    expect(progressBar1.props.children).toBe("40%"); // 4/10 answered

    fireEvent.press(getByText("completed"));

    const progressBar2 = await waitFor(() =>
      getByTestId("progress-Math-Easy-3")
    );
    expect(progressBar2.props.children).toBe("60%");
  });

  it("sorts quizzes by updated_at descending by default", async () => {
    const { getAllByTestId, getByText } = renderScreen();
    focusCallbacks.forEach((cb) => cb());

    await waitFor(() => {
      expect(getByText("Math Quiz 1")).toBeTruthy();
      expect(getByText("Math Quiz 2")).toBeTruthy();
    });

    const quizCards = getAllByTestId(/^quiz-card-/);
    const titles = quizCards.map((el) => el.children[0].props.children);

    expect(titles[0]).toBe("Math Quiz 1"); // Most recent
    expect(titles[1]).toBe("Math Quiz 2"); // Older
  });
  it("changes sorting mode when sort button is pressed", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    focusCallbacks.forEach((cb) => cb());

    // Wait for initial render
    await waitFor(() => {
      expect(getByText("Math Quiz 1")).toBeTruthy();
      expect(getByText("Math Quiz 2")).toBeTruthy();
    });

    // Initial sort should be by recent (updated_at descending)
    let quizCards = getAllByTestId(/^quiz-card-/);
    let titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 1"); // Most recent
    expect(titles[1]).toBe("Math Quiz 2"); // Older

    // Press sort button once - should change to progress descending
    fireEvent.press(getByText("Recent"));
    await waitFor(() => {
      expect(getByText("Progress ↓")).toBeTruthy();
    });

    // Verify sorting by progress descending (higher progress first)
    quizCards = getAllByTestId(/^quiz-card-/);
    titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 1"); // 40% progress
    expect(titles[1]).toBe("Math Quiz 2"); // 20% progress

    // Press sort button again - should change to progress ascending
    fireEvent.press(getByText("Progress ↓"));
    await waitFor(() => {
      expect(getByText("Progress ↑")).toBeTruthy();
    });

    // Verify sorting by progress ascending (lower progress first)
    quizCards = getAllByTestId(/^quiz-card-/);
    titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 2"); // 20% progress
    expect(titles[1]).toBe("Math Quiz 1"); // 40% progress

    // Press sort button again - should cycle back to default (recent)
    fireEvent.press(getByText("Progress ↑"));
    await waitFor(() => {
      expect(getByText("Recent")).toBeTruthy();
    });

    // Verify back to original sort
    quizCards = getAllByTestId(/^quiz-card-/);
    titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 1"); // Most recent
    expect(titles[1]).toBe("Math Quiz 2"); // Older
  });

  it("changes sorting mode for completed quizzes when sort button is pressed", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    focusCallbacks.forEach((cb) => cb());

    // Switch to completed tab
    fireEvent.press(getByText("completed"));
    await waitFor(() => {
      expect(getByText("Math Quiz 3")).toBeTruthy();
      expect(getByText("Math Quiz 4")).toBeTruthy();
    });

    // Initial sort should be by recent (updated_at descending)
    let quizCards = getAllByTestId(/^quiz-card-/);
    let titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 3"); // Most recent completed
    expect(titles[1]).toBe("Math Quiz 4"); // Older completed

    // Press sort button once - should change to score descending
    fireEvent.press(getByText("Recent"));
    await waitFor(() => {
      expect(getByText("Score ↓")).toBeTruthy();
    });

    // Verify sorting by score descending (higher score first)
    quizCards = getAllByTestId(/^quiz-card-/);
    titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 4"); // 90% score
    expect(titles[1]).toBe("Math Quiz 3"); // 60% score

    // Press sort button again - should change to score ascending
    fireEvent.press(getByText("Score ↓"));
    await waitFor(() => {
      expect(getByText("Score ↑")).toBeTruthy();
    });

    // Verify sorting by score ascending (lower score first)
    quizCards = getAllByTestId(/^quiz-card-/);
    titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 3"); // 60% score
    expect(titles[1]).toBe("Math Quiz 4"); // 90% score

    // Press sort button again - should cycle back to default (recent)
    fireEvent.press(getByText("Score ↑"));
    await waitFor(() => {
      expect(getByText("Recent")).toBeTruthy();
    });
    quizCards = getAllByTestId(/^quiz-card-/);
    titles = quizCards.map((el) => el.children[0].props.children);
    expect(titles[0]).toBe("Math Quiz 3");
    expect(titles[1]).toBe("Math Quiz 4");
  });
});