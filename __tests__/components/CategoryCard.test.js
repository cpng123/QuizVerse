import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import CategoryCard from "../../components/CategoryCard";

jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");
  return {
    LinearGradient: View,
  };
});

describe("CategoryCard", () => {
  const mockItem = {
    name: "Science",
    image: { uri: "science-image" },
  };

  const mockPress = jest.fn();

  it("renders category label and background image", () => {
    const { getByText, getByRole } = render(
      <CategoryCard item={mockItem} onPress={mockPress} />
    );

    const label = getByText("Science");
    expect(label).toBeTruthy();

    const touchable = getByRole("button");
    expect(touchable).toBeTruthy();
  });

  it("triggers onPress when card is tapped", () => {
    const { getByRole } = render(
      <CategoryCard item={mockItem} onPress={mockPress} />
    );

    const card = getByRole("button");
    fireEvent.press(card);
    expect(mockPress).toHaveBeenCalled();
  });

  it("applies custom cardStyle if provided", () => {
    const { getByTestId } = render(
      <CategoryCard
        item={mockItem}
        onPress={mockPress}
        cardStyle={{ backgroundColor: "red" }}
      />
    );

    const card = getByTestId("category-card");
    expect(card.props.style).toMatchObject({
      backgroundColor: "red",
    });
  });
});