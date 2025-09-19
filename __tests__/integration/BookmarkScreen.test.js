import React from "react";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import BookmarkScreen from "../../screens/BookmarkScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { Alert } from "react-native";
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({
    addListener: jest.fn((event, cb) => {
      if (event === "focus") cb();
      return jest.fn();
    }),
  }),
}));
jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: ({ name, testID }) => <Text testID={testID}>{name}</Text>,
  };
});
jest.mock("react-native/Libraries/Image/Image", () => "Image");
jest.mock("../../utils/bookmarkUtils", () => ({
  getBookmarks: jest.fn(),
  deleteBookmarkById: jest.fn(),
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
      {filterTypes.map((t) => (
        <Text key={t} onPress={() => setActiveFilter(t)}>
          {t}
        </Text>
      ))}
    </>
  );
});
jest.mock("../../components/SwipeHintOverlay", () => {
  const React = require("react");
  const { TouchableOpacity, View } = require("react-native");
  return function MockSwipeHintOverlay() {
    const [visible, setVisible] = React.useState(true);
    return visible ? (
      <TouchableOpacity
        testID="swipe-hint-overlay"
        onPress={() => setVisible(false)}
      >
        <View testID="overlay-content" />
      </TouchableOpacity>
    ) : null;
  };
});
jest.mock("../../assets/General/hashtag.png", () => "hashtag.png");
jest.mock("../../assets/General/question.png", () => "question.png");
jest.mock("../../assets/General/correct.png", () => "correct.png");
jest.mock("../../assets/General/wrong.png", () => "wrong.png");
jest.mock("../../assets/General/correct2.png", () => "correct2.png");
jest.mock("../../assets/General/logo2.png", () => "logo2.png");

const mockBookmarks = [
  {
    id: "1",
    quiz_title: "Math",
    question: "What is 2 + 2?",
    correct_answer: "4",
    selected_answer: "4",
    is_correct: true,
  },
  {
    id: "2",
    quiz_title: "Geo",
    question: "Capital of France?",
    correct_answer: "Paris",
    selected_answer: "London",
    is_correct: false,
  },
  {
    id: "3",
    quiz_title: "Hist",
    question: "Who discovered America?",
    correct_answer: "Columbus",
    selected_answer: null,
    is_correct: false,
  },
];

describe("BookmarkScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    require("../../utils/bookmarkUtils").getBookmarks.mockResolvedValue(
      mockBookmarks
    );
  });
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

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
        <BookmarkScreen
          navigation={{
            addListener: jest.fn((event, callback) => {
              if (event === "focus") callback();
              return () => {};
            }),
          }}
        />
      </AppSettingsContext.Provider>
    );

  it("renders header and bookmark count", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => expect(getByText("Bookmark")).toBeTruthy());
    expect(getByText("3 Bookmarked Questions")).toBeTruthy();
  });

  it("shows correct and incorrect answers in cards", async () => {
    const { getByText } = renderScreen();
    await waitFor(() => {
      expect(getByText("Math")).toBeTruthy();
      expect(getByText("Geo")).toBeTruthy();
    });
  });

  it("filters all or only correct or incorrect", async () => {
    const { getByText, queryByText } = renderScreen();
    await waitFor(() => getByText("correct"));
    fireEvent.press(getByText("correct"));
    expect(queryByText("London")).toBeNull();
    expect(getByText("4")).toBeTruthy();
    fireEvent.press(getByText("all"));
    expect(getByText("Columbus")).toBeTruthy();
  });

  it("allows searching through bookmarks", async () => {
    const { getByPlaceholderText, getByText, queryByText } = renderScreen();
    await waitFor(() => getByText("search"));
    fireEvent.press(getByText("search"));
    const input = getByPlaceholderText("Search bookmarked questions...");
    fireEvent.changeText(input, "America");
    expect(getByText("Who discovered America?")).toBeTruthy();
    expect(queryByText("What is 2 + 2?")).toBeNull();
  });

  it("clears search input when pressing the x button", async () => {
    const { getByText, getByPlaceholderText, queryByText, findByText } =
      renderScreen();
    const searchButton = await findByText("search");
    fireEvent.press(searchButton);

    const input = getByPlaceholderText("Search bookmarked questions...");
    fireEvent.changeText(input, "America");
    await findByText("Who discovered America?");
    expect(queryByText("What is 2 + 2?")).toBeNull();
    const closeButton = await findByText("close");
    fireEvent.press(closeButton);
    await waitFor(() => {
      expect(getByText("What is 2 + 2?")).toBeTruthy();
      expect(getByText("Capital of France?")).toBeTruthy();
      expect(getByText("Who discovered America?")).toBeTruthy();
    });
  });

  it("deletes a bookmark after confirm", async () => {
    const { getByTestId } = renderScreen();
    await waitFor(() => {
      expect(getByTestId("trash-icon-1")).toBeTruthy();
    });
    jest.spyOn(Alert, "alert").mockImplementation((_title, _msg, buttons) => {
      const deleteBtn = buttons.find((btn) => btn.text === "Delete");
      deleteBtn.onPress();
    });
    await act(async () => {
      fireEvent.press(getByTestId("trash-icon-1"));
      jest.runAllTimers();
    });
    await waitFor(() => {
      expect(
        require("../../utils/bookmarkUtils").deleteBookmarkById
      ).toHaveBeenCalledWith("1");
    });
  });

  it("shows and allows dismissing swipe hint overlay", async () => {
    const { getByTestId, queryByTestId } = renderScreen();
    const overlay = getByTestId("swipe-hint-overlay");
    expect(overlay).toBeTruthy();
    fireEvent.press(overlay);
    await waitFor(() => {
      expect(queryByTestId("swipe-hint-overlay")).toBeNull();
    });
  });
});