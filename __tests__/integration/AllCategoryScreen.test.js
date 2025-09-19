import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import AllCategoryScreen from "../../screens/AllCategoryScreen";
import { AppSettingsContext } from "../../utils/AppSettingsContext";
import { useCategories } from "../../hooks/useCategories";
jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));
jest.mock(
  "../../components/BaseScreen",
  () =>
    ({ children }) =>
      children
);
jest.mock("react-native/Libraries/Lists/FlatList", () => {
  const React = require("react");
  const { View } = require("react-native");
  return ({ data, renderItem, keyExtractor }) => (
    <View testID="flatlist">
      {data.map((item, index) => renderItem({ item, index }))}
    </View>
  );
});
jest.mock("../../components/CategoryCard", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return ({ item }) => <Text testID="category-card">{item.name}</Text>;
});
jest.mock("../../hooks/useCategories");
const mockCategories = Array.from({ length: 24 }).map((_, index) => ({
  id: String(index + 1),
  name: `Category ${index + 1}`,
  originalId: index + 1,
  image: `cat${index + 1}.png`,
}));

beforeEach(() => {
  useCategories.mockReturnValue(mockCategories);
});

const renderScreen = () =>
  render(
    <AppSettingsContext.Provider
      value={{
        theme: { primaryColor: "#0D0073" },
        themeName: "EvergreenPeak",
        changeTheme: jest.fn(),
      }}
    >
      <AllCategoryScreen />
    </AppSettingsContext.Provider>
  );

describe("AllCategoryScreen", () => {
  it("renders all 24 category cards", async () => {
    const { findAllByTestId } = renderScreen();
    const cards = await findAllByTestId("category-card");
    expect(cards.length).toBe(24);
    expect(cards[0].props.children).toBe("Category 1");
    expect(cards[23].props.children).toBe("Category 24");
  });

  it("navigates to AllCategoriesQuiz when a category card is pressed", async () => {
    const mockNavigation = {
      navigate: jest.fn(),
    };
    const { findAllByTestId } = render(
      <AppSettingsContext.Provider
        value={{
          theme: { primaryColor: "#0D0073" },
          themeName: "EvergreenPeak",
          changeTheme: jest.fn(),
        }}
      >
        <AllCategoryScreen navigation={mockNavigation} />
      </AppSettingsContext.Provider>
    );
    const cards = await findAllByTestId("category-card");
    fireEvent.press(cards[0]);
    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      "AllCategoriesQuiz",
      expect.objectContaining({
        categoryName: "Category 1",
        categoryImage: "cat1.png",
        categoryId: 1,
        quizSets: expect.any(Array),
      })
    );
  });

  it("renders the screen title", () => {
    const { getByText } = renderScreen();
    expect(getByText("Quiz Categories")).toBeTruthy();
  });

  it("navigates back to HomeScreen when back button is pressed", async () => {
    const mockNavigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
    };
    const { getByTestId } = render(
      <AppSettingsContext.Provider
        value={{
          theme: { primaryColor: "#0D0073" },
          themeName: "EvergreenPeak",
          changeTheme: jest.fn(),
        }}
      >
        <AllCategoryScreen navigation={mockNavigation} />
      </AppSettingsContext.Provider>
    );
    fireEvent.press(getByTestId("header-back"));
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });
});