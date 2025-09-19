import React from "react";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import QuizScreen from "../../screens/QuizScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { cleanup } from "@testing-library/react-native";
jest.useFakeTimers();

let mathRandomSpy;

beforeAll(() => {
  mathRandomSpy = jest.spyOn(Math, "random").mockImplementation(() => 0.5);
});

afterAll(() => {
  mathRandomSpy.mockRestore();
});

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

jest.mock("expo-status-bar", () => ({
  StatusBar: () => null,
}));

jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: {
    Success: "Success",
    Error: "Error",
  },
}));

jest.mock("@react-navigation/native", () => ({
  useFocusEffect: jest.fn((cb) => cb()),
}));

jest.mock(
  "../../components/BaseScreen",
  () =>
    ({ children }) =>
      children
);

jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getUser: jest.fn(() =>
      Promise.resolve({ data: { user: { id: "mock-user-id" } } })
    ),
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { xp: 1000, level: 1 } }),
  })),
}));

jest.mock("../../utils/bookmarkUtils", () => ({
  toggleBookmark: jest.fn(() => Promise.resolve("added")),
  getBookmarks: jest.fn(() => Promise.resolve([])),
}));

jest.mock("../../hooks/useSoundManager", () => {
  const playCorrect = jest.fn();
  const playWrong = jest.fn();
  return () => ({
    playCorrect,
    playWrong,
    playCountdown: jest.fn(),
    stopCountdown: jest.fn(),
    stopMusic: jest.fn(),
    resumeMusic: jest.fn(),
  });
});

let playCorrect, playWrong;

const question1 = {
  question: "Which color is not in a rainbow?",
  correct_answer: "Pink",
  incorrect_answers: ["Blue", "Violet", "Orange"],
};

const question2 = {
  question: "Which color is associated with royalty?",
  correct_answer: "Purple",
  incorrect_answers: ["Red", "Green", "Yellow"],
};

const route = {
  params: {
    quizTitle: "Color Quiz",
    quizId: "color-quiz-1",
    questions: [question1, question2],
  },
};

const navigation = {
  navigate: jest.fn(),
  replace: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
  goBack: jest.fn(),
};

const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        themeName: "default",
        changeTheme: jest.fn(),
        theme: { primaryColor: "#0D0073", secondaryColor: "#fff" },
        soundEnabled: true,
        hapticsEnabled: true,
      }}
    >
      <QuizScreen route={route} navigation={navigation} />
    </AppSettingsContext.Provider>
  );

describe("QuizScreen Full Behavior", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    cleanup();
    const useSoundManager = require("../../hooks/useSoundManager");
    const mockSoundManager = useSoundManager();
    playCorrect = mockSoundManager.playCorrect;
    playWrong = mockSoundManager.playWrong;
  });
  afterEach(() => {
    cleanup();
  });

  it("selects a correct answer and shows correct feedback", async () => {
    const { getByText, getAllByTestId } = renderScreen();

    await waitFor(() => getByText("Which color is not in a rainbow?"));

    const options = getAllByTestId(/option-/);
    fireEvent.press(options[2]);

    await waitFor(() => {
      expect(getByText("Correct!")).toBeTruthy();
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    await waitFor(() => getByText("Which color is associated with royalty?"));
  });

  it("selects an incorrect answer and shows incorrect feedback", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    const options = getAllByTestId(/option-/);
    fireEvent.press(options[1]);
    await waitFor(() => {
      expect(getByText("Incorrect!")).toBeTruthy();
    });
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    await waitFor(() => getByText("Which color is associated with royalty?"));
  });

  it("uses hint and reduces options to 2", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    await waitFor(() => getByText("Use 50/50 Hint"));
    fireEvent.press(getByText("Use 50/50 Hint"));
    await waitFor(() => {
      const reduced = getAllByTestId(/option-/);
      expect(reduced.length).toBe(2);
    });
  });

  it("reveals correct answer on timeout and disables input", async () => {
    const { getAllByTestId, getByText } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    act(() => {
      jest.advanceTimersByTime(30000);
    });
    await waitFor(() => {
      const options = getAllByTestId(/option-/);
      expect(options.length).toBeGreaterThan(0);
      options.forEach((btn) => {
        expect(btn.props.accessibilityState?.disabled).toBe(true);
      });
    });
  });

  it("toggles bookmark when icon is pressed", async () => {
    const { getByTestId, getByText } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    const bookmarkBtn = getByTestId("bookmark-icon");
    fireEvent.press(bookmarkBtn);
    await waitFor(() => {
      expect(
        require("../../utils/bookmarkUtils").toggleBookmark
      ).toHaveBeenCalled();
    });
  });

  it("navigates to Results after last question is answered", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    const firstOptions = getAllByTestId(/option-/);
    fireEvent.press(firstOptions[0]);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    await waitFor(() => getByText("Which color is associated with royalty?"));
    const secondOptions = getAllByTestId(/option-/);
    fireEvent.press(secondOptions[1]);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith(
        "Results",
        expect.objectContaining({
          quizId: expect.stringMatching(/^Color Quiz-/),
          quizTitle: "Color Quiz",
        })
      )
    );
  });

  it("shows confirmation alert and navigates back when return is confirmed", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    let beforeRemoveCallback;
    navigation.addListener.mockImplementation((event, callback) => {
      if (event === "beforeRemove") {
        beforeRemoveCallback = callback;
      }
      return jest.fn();
    });
    renderScreen();

    const Alert = require("react-native").Alert;
    const alertMock = jest
      .spyOn(Alert, "alert")
      .mockImplementation((title, msg, buttons) => {
        const leaveBtn = buttons.find((b) => b.text === "Leave");
        leaveBtn?.onPress();
      });

    const mockEvent = {
      preventDefault: jest.fn(),
      data: { action: { type: "GO_BACK" } },
    };
    beforeRemoveCallback(mockEvent);

    expect(alertMock).toHaveBeenCalledWith(
      "Leave Quiz?",
      "You haven’t completed this quiz. Are you sure?",
      expect.arrayContaining([
        expect.objectContaining({ text: "Cancel", style: "cancel" }),
        expect.objectContaining({ text: "Leave", style: "destructive" }),
      ])
    );
    expect(navigation.dispatch).toHaveBeenCalledWith(mockEvent.data.action);
    alertMock.mockRestore();
  });

  it("shows confirmation alert and does NOT navigate when return is cancelled", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    let beforeRemoveCallback;
    navigation.addListener.mockImplementation((event, callback) => {
      if (event === "beforeRemove") {
        beforeRemoveCallback = callback;
      }
      return jest.fn();
    });
    renderScreen();
    const Alert = require("react-native").Alert;
    const alertMock = jest
      .spyOn(Alert, "alert")
      .mockImplementation((title, msg, buttons) => {
        const cancelBtn = buttons.find((b) => b.text === "Cancel");
        cancelBtn?.onPress?.();
      });

    const mockEvent = {
      preventDefault: jest.fn(),
      data: { action: { type: "GO_BACK" } },
    };
    beforeRemoveCallback(mockEvent);

    expect(alertMock).toHaveBeenCalledWith(
      "Leave Quiz?",
      "You haven’t completed this quiz. Are you sure?",
      expect.arrayContaining([
        expect.objectContaining({ text: "Cancel", style: "cancel" }),
        expect.objectContaining({ text: "Leave", style: "destructive" }),
      ])
    );
    expect(navigation.dispatch).not.toHaveBeenCalled();
    alertMock.mockRestore();
  });

  it("increments question number display correctly", async () => {
    const { getByText, getAllByTestId } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    expect(getByText("1/2")).toBeTruthy();
    const firstOptions = getAllByTestId(/option-/);
    fireEvent.press(firstOptions[2]);
    await waitFor(() => getByText("Correct!"));
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    await waitFor(() => getByText("Which color is associated with royalty?"));
    expect(getByText("2/2")).toBeTruthy();
  });

  it("increments XP on correct answers", async () => {
    const { getByText, getAllByTestId, getByTestId } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    expect(getByTestId("xp-display").props.children).toBe(300);
    const options = getAllByTestId(/option-/);
    fireEvent.press(options[2]);
    await waitFor(() => getByText("Correct!"));
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    await waitFor(() => getByText("Which color is associated with royalty?"));
    expect(
      parseInt(getByTestId("xp-display").props.children, 10)
    ).toBeGreaterThan(300);
  });

  it("does not increase XP on incorrect answers", async () => {
    const { getByText, getAllByTestId, getByTestId } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    const initialXp = parseInt(getByTestId("xp-display").props.children, 10);
    const options = getAllByTestId(/option-/);
    const incorrectOption = options.find(
      (btn) => btn.props.children !== "Pink"
    );
    fireEvent.press(incorrectOption);
    await waitFor(() => getByText("Incorrect!"));
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    await waitFor(() => getByText("Which color is associated with royalty?"));
    const updatedXp = parseInt(getByTestId("xp-display").props.children, 10);
    expect(updatedXp).toBe(initialXp);
  });

  it("counts down timer correctly over time", async () => {
    const { getByTestId, getByText } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    const timerText = getByTestId("timer-count");
    expect(timerText.props.children.join("")).toContain("30");

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(timerText.props.children.join("")).toContain("20");

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(timerText.props.children.join("")).toContain("10");

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(timerText.props.children.join("")).toContain("0");
  });

  it("triggers correct sound and haptic feedback on correct answer", async () => {
    const Haptics = require("expo-haptics");
    const { getByText, getAllByTestId } = renderScreen();
    await waitFor(() => getByText("Which color is not in a rainbow?"));
    const optionContainers = getAllByTestId(/option-/);

    let pinkOption;
    for (const option of optionContainers) {
      try {
        const textElement = getByText("Pink");
        if (
          option.props.children.some(
            (child) => child?.props?.children === textElement.props.children
          )
        ) {
          pinkOption = option;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!pinkOption) {
      pinkOption = optionContainers[2];
    }

    fireEvent.press(pinkOption);
    await waitFor(() => {
      expect(playCorrect).toHaveBeenCalled();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Success
      );
    });
  });
});
