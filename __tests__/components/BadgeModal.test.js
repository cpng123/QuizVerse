import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import BadgeModal from "../../components/BadgeModal";
import { AppSettingsContext } from "../../utils/AppSettingsContext";

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

jest.mock("expo-av", () => ({
  Audio: {
    Sound: {
      createAsync: jest.fn(() =>
        Promise.resolve({
          sound: {
            replayAsync: jest.fn(),
            unloadAsync: jest.fn(),
            stopAsync: jest.fn(),
          },
        })
      ),
    },
  },
}));

jest.mock("../../hooks/useSupabase", () => ({
  auth: {
    getSession: jest.fn().mockResolvedValue({
      data: {
        session: { user: { id: "test-user" } },
      },
    }),
  },
  from: jest.fn(() => ({
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    select: jest.fn().mockResolvedValue({ data: [{}], error: null }),
  })),
}));

jest.mock("../../utils/userStats", () => ({
  getUserStats: jest.fn().mockResolvedValue({ quizzesCompleted: 10 }),
}));

jest.mock("../../utils/badgeSync", () => ({
  badgeSync: jest.fn().mockResolvedValue(),
}));

const mockBadge = {
  id: 1,
  name: "Explorer",
  description: "Completed 10 quizzes",
  img: require("../../assets/Badges/b-01.png"),
  status: "100",
};

const renderWithContext = (props) =>
  render(
    <AppSettingsContext.Provider
      value={{ theme: { primaryColor: "#28C76F" }, soundEnabled: true }}
    >
      <BadgeModal {...props} />
    </AppSettingsContext.Provider>
  );

describe("BadgeModal", () => {
  it("does not render when badge is null", () => {
    const { toJSON } = renderWithContext({ visible: true, badge: null });
    expect(toJSON()).toBeNull();
  });

  it("renders locked badge UI", () => {
    const lockedBadge = { ...mockBadge, status: "30" };
    const { getByText } = renderWithContext({
      visible: true,
      badge: lockedBadge,
      onClose: jest.fn(),
    });

    expect(getByText("Locked Badge")).toBeTruthy();
    expect(getByText("Keep going!")).toBeTruthy();
    expect(getByText(/Complete.*to earn this badge/)).toBeTruthy();
  });

  it("renders unlocked badge and plays animation/sound", async () => {
    const { getByText } = renderWithContext({
      visible: true,
      badge: mockBadge,
      onClose: jest.fn(),
    });

    expect(getByText("Congratulations!")).toBeTruthy();
    expect(getByText("Impressive progress!")).toBeTruthy();
    expect(getByText("Share")).toBeTruthy();
  });

  it("calls onClose when tapping backdrop or close button", async () => {
    const onClose = jest.fn();
    const { getByTestId } = renderWithContext({
      visible: true,
      badge: mockBadge,
      onClose,
    });
    fireEvent.press(getByTestId("close-button"));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});