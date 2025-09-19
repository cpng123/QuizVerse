import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import Register from "../../authentication/register";
import { act } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => "Icon",
}));

jest.mock(
  "../../components/BaseScreen",
  () =>
    ({ children }) =>
      children
);

global.alert = jest.fn();

describe("Register Screen", () => {
  const mockSetScreen = jest.fn();
  const mockSignUp = jest.fn();
  const mockInsert = jest.fn();

  const mockSupabase = {
    auth: {
      signUp: mockSignUp,
    },
    from: jest.fn(() => ({
      insert: mockInsert,
    })),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderRegister = () => {
    return render(
      <Register setScreen={mockSetScreen} supabase={mockSupabase} />
    );
  };

  it("should render all registration form elements", () => {
    const { getByPlaceholderText } = renderRegister();
    expect(getByPlaceholderText("Enter your full name")).toBeTruthy();
    expect(getByPlaceholderText("Choose a username")).toBeTruthy();
    expect(getByPlaceholderText("Enter your email")).toBeTruthy();
    expect(getByPlaceholderText("Enter your password")).toBeTruthy();
    expect(getByPlaceholderText("Re-enter your password")).toBeTruthy();
  });

  it("should show error when passwords don't match", async () => {
    const { getByPlaceholderText, getByText } = renderRegister();

    fireEvent.changeText(
      getByPlaceholderText("Enter your password"),
      "password123"
    );
    fireEvent.changeText(
      getByPlaceholderText("Re-enter your password"),
      "different123"
    );

    await act(async () => {
      fireEvent.press(getByText("Register"));
    });

    expect(global.alert).toHaveBeenCalledWith("Passwords do not match");
  });

  it("should complete registration successfully", async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: "test-user-id" } },
      error: null,
    });
    mockInsert.mockResolvedValueOnce({ error: null });

    const { getByPlaceholderText, getByText } = renderRegister();

    fireEvent.changeText(
      getByPlaceholderText("Enter your full name"),
      "Test User"
    );
    fireEvent.changeText(getByPlaceholderText("Choose a username"), "testuser");
    fireEvent.changeText(
      getByPlaceholderText("Enter your email"),
      "test@example.com"
    );
    fireEvent.changeText(
      getByPlaceholderText("Enter your password"),
      "password123"
    );
    fireEvent.changeText(
      getByPlaceholderText("Re-enter your password"),
      "password123"
    );

    await act(async () => {
      fireEvent.press(getByText("Register"));
    });

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
        options: {
          emailRedirectTo: "https://login-sable-one.vercel.app/verify.html",
        },
      });
      expect(mockSupabase.from).toHaveBeenCalledWith("profiles");
      expect(mockInsert).toHaveBeenCalledWith({
        user_id: "test-user-id",
        username: "testuser",
        full_name: "Test User",
      });
      expect(global.alert).toHaveBeenCalledWith(
        "Success! Check your email for confirmation."
      );
      expect(mockSetScreen).toHaveBeenCalledWith("login");
    });
  });

  it("should handle profile creation failure", async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: "test-user-id" } },
      error: null,
    });

    mockInsert.mockResolvedValueOnce({
      error: { message: "Database error" },
    });

    const { getByPlaceholderText, getByText } = renderRegister();

    fireEvent.changeText(
      getByPlaceholderText("Enter your full name"),
      "Test User"
    );
    fireEvent.changeText(getByPlaceholderText("Choose a username"), "testuser");
    fireEvent.changeText(
      getByPlaceholderText("Enter your email"),
      "test@example.com"
    );
    fireEvent.changeText(
      getByPlaceholderText("Enter your password"),
      "password123"
    );
    fireEvent.changeText(
      getByPlaceholderText("Re-enter your password"),
      "password123"
    );

    await act(async () => {
      fireEvent.press(getByText("Register"));
    });

    await waitFor(() => {
      expect(global.alert).toHaveBeenCalledWith(
        "Profile Creation Error: Database error"
      );
    });
  });

  it("should handle auth registration failure", async () => {
    mockSignUp.mockResolvedValueOnce({
      error: { message: "Email already in use" },
    });

    const { getByPlaceholderText, getByText } = renderRegister();

    await act(async () => {
      fireEvent.press(getByText("Register"));
    });

    expect(global.alert).toHaveBeenCalledWith(
      "Registration Error: Email already in use"
    );
  });

  it("should navigate to login screen when login link is clicked", () => {
    const { getByText } = renderRegister();
    const loginLink = getByText("Login");
    fireEvent.press(loginLink);
    expect(mockSetScreen).toHaveBeenCalledWith("login");
  });
});
