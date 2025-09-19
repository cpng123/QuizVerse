import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import Login from "../../authentication/login";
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
const mockSetScreen = jest.fn();
const mockSignIn = jest.fn();
const mockSupabase = {
  auth: {
    signInWithPassword: mockSignIn,
  },
};

describe("Login Screen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  const renderLogin = () => {
    return render(<Login setScreen={mockSetScreen} supabase={mockSupabase} />);
  };

  it("should render login form", () => {
    const { getByTestId } = renderLogin();
    expect(getByTestId("welcome-text")).toBeTruthy();
    expect(getByTestId("email-input")).toBeTruthy();
    expect(getByTestId("password-input")).toBeTruthy();
    expect(getByTestId("signin-button")).toBeTruthy();
  });

  it("should handle successful login", async () => {
    mockSignIn.mockResolvedValueOnce({ error: null });
    const { getByTestId } = renderLogin();
    fireEvent.changeText(getByTestId("email-input"), "test@example.com");
    fireEvent.changeText(getByTestId("password-input"), "password123");
    await act(async () => {
      fireEvent.press(getByTestId("signin-button"));
    });
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
      });
      expect(mockSetScreen).toHaveBeenCalledWith("home");
    });
  });

  it("should show error when login fails with wrong credentials", async () => {
    mockSignIn.mockResolvedValueOnce({
      error: {
        message: "Invalid login credentials",
      },
    });
    global.alert = jest.fn();
    const { getByTestId } = renderLogin();
    fireEvent.changeText(getByTestId("email-input"), "wrong@example.com");
    fireEvent.changeText(getByTestId("password-input"), "wrongpassword");
    await act(async () => {
      fireEvent.press(getByTestId("signin-button"));
    });
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith({
        email: "wrong@example.com",
        password: "wrongpassword",
      });
      expect(global.alert).toHaveBeenCalledWith(
        "Login Error: Invalid login credentials"
      );
      expect(mockSetScreen).not.toHaveBeenCalled();
    });
  });

  it("should toggle password visibility", async () => {
    const { getByTestId } = renderLogin();
    const passwordInput = getByTestId("password-input");
    expect(passwordInput.props.secureTextEntry).toBe(true);
    const toggleButton = getByTestId("password-toggle");
    fireEvent.press(toggleButton);
    expect(passwordInput.props.secureTextEntry).toBe(false);
  });

  it("should show loading indicator during login", async () => {
    mockSignIn.mockImplementationOnce(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ error: null }), 1000)
        )
    );
    const { getByTestId } = renderLogin();
    fireEvent.changeText(getByTestId("email-input"), "test@example.com");
    fireEvent.changeText(getByTestId("password-input"), "password123");
    fireEvent.press(getByTestId("signin-button"));
    expect(getByTestId("loading-indicator")).toBeTruthy();
  });

  it("should navigate to register screen when sign up link is clicked", () => {
    const { getByText } = renderLogin();
    fireEvent.press(getByText("Sign up"));
    expect(mockSetScreen).toHaveBeenCalledWith("register");
  });

  it("should navigate to forgot password screen when link is clicked", () => {
    const { getByText } = renderLogin();
    fireEvent.press(getByText("Forgot Password?"));
    expect(mockSetScreen).toHaveBeenCalledWith("forgetPass");
  });
});
