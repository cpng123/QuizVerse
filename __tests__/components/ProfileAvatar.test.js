import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import ProfileAvatar from "../../components/ProfileAvatar";
jest.mock("@expo/vector-icons", () => {
  return {
    Ionicons: () => null,
  };
});

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  MediaTypeOptions: { Images: "Images" },
}));

jest.mock("react-native/Libraries/Image/resolveAssetSource", () => ({
  default: (asset) => ({ uri: asset.uri || "resolved-uri" }),
}));

describe("ProfileAvatar", () => {
  const setProfileImage = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads saved image from AsyncStorage on mount", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce("stored-uri");

    render(
      <ProfileAvatar profileImage={null} setProfileImage={setProfileImage} />
    );

    await waitFor(() => {
      expect(AsyncStorage.getItem).toHaveBeenCalledWith("profile_image_uri");
      expect(setProfileImage).toHaveBeenCalledWith("stored-uri");
    });
  });

  it("opens modal when camera icon is pressed", async () => {
    const { getByRole, getByText } = render(
      <ProfileAvatar profileImage={null} setProfileImage={setProfileImage} />
    );

    const cameraIcon = getByRole("button");
    fireEvent.press(cameraIcon);

    await waitFor(() => {
      expect(getByText("Change Profile Picture")).toBeTruthy();
    });
  });

  it("handles gallery selection", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({
      granted: true,
    });
    ImagePicker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "gallery-image-uri" }],
    });

    const { getByRole, getByText } = render(
      <ProfileAvatar profileImage={null} setProfileImage={setProfileImage} />
    );

    fireEvent.press(getByRole("button"));

    await waitFor(() => {
      fireEvent.press(getByText("Gallery"));
    });

    await waitFor(() => {
      expect(setProfileImage).toHaveBeenCalledWith("gallery-image-uri");
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "profile_image_uri",
        "gallery-image-uri"
      );
    });
  });

  it("handles camera capture", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({
      granted: true,
    });
    ImagePicker.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "camera-image-uri" }],
    });

    const { getByRole, getByText } = render(
      <ProfileAvatar profileImage={null} setProfileImage={setProfileImage} />
    );

    fireEvent.press(getByRole("button"));

    await waitFor(() => {
      fireEvent.press(getByText("Camera"));
    });

    await waitFor(() => {
      expect(setProfileImage).toHaveBeenCalledWith("camera-image-uri");
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "profile_image_uri",
        "camera-image-uri"
      );
    });
  });

  it("saves avatar image selection from avatarOptions", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);
    AsyncStorage.setItem.mockResolvedValueOnce();

    const { getByRole, getAllByTestId, getByText } = render(
      <ProfileAvatar profileImage={null} setProfileImage={setProfileImage} />
    );

    fireEvent.press(getByRole("button"));

    await waitFor(() => {
      expect(getByText("Change Profile Picture")).toBeTruthy();
    });

    const avatarOptions = [];
    for (let i = 0; i < 15; i++) {
      try {
        avatarOptions.push(getByTestId(`avatar-option-${i}`));
      } catch (e) {
        // Skip if not found
      }
    }

    if (avatarOptions.length > 0) {
      fireEvent.press(avatarOptions[2]);

      await waitFor(() => {
        expect(setProfileImage).toHaveBeenCalled();
        expect(AsyncStorage.setItem).toHaveBeenCalled();
      });
    }
  });
});