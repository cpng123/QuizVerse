import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import ForgetPass from "../../authentication/forgetPass";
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

describe("ForgetPass Screen", () => {
  const mockSetScreen = jest.fn();
  const mockResetPassword = jest.fn();

  const mockSupabase = {
    auth: {
      resetPasswordForEmail: mockResetPassword,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderForgetPass = () => {
    return render(
      <ForgetPass setScreen={mockSetScreen} supabase={mockSupabase} />
    );
  };

  it("should render all forget password form elements", () => {
    const { getByPlaceholderText, getByText } = renderForgetPass();
    
    expect(getByText("Reset Password")).toBeTruthy();
    expect(getByText("We’ll help you recover access!")).toBeTruthy();
    expect(getByText("Forgot Password")).toBeTruthy();
    expect(getByPlaceholderText("Enter your email")).toBeTruthy();
    expect(getByText("Send Reset Link")).toBeTruthy();
    expect(getByText("Back to Login")).toBeTruthy();
  });

  it("should handle successful password reset request", async () => {
    mockResetPassword.mockResolvedValueOnce({ error: null });

    const { getByPlaceholderText, getByTestId } = renderForgetPass();

    fireEvent.changeText(
      getByPlaceholderText("Enter your email"),
      "test@example.com"
    );

    await act(async () => {
      fireEvent.press(getByTestId("reset-button"));
    });

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith(
        "test@example.com",
        {
          redirectTo: "https://login-sable-one.vercel.app/forgetPass.html"
        }
      );
      expect(global.alert).toHaveBeenCalledWith(
        "Success! Password reset link sent to your email."
      );
      expect(mockSetScreen).toHaveBeenCalledWith("login");
    });
  });

  it("should show error when password reset fails", async () => {
    mockResetPassword.mockResolvedValueOnce({
      error: { message: "User not found" }
    });

    const { getByPlaceholderText, getByTestId } = renderForgetPass();

    fireEvent.changeText(
      getByPlaceholderText("Enter your email"),
      "nonexistent@example.com"
    );

    await act(async () => {
      fireEvent.press(getByTestId("reset-button"));
    });

    expect(global.alert).toHaveBeenCalledWith(
      "Error: User not found"
    );
  });

  it("should navigate to login screen when back link is clicked", () => {
    const { getByText } = renderForgetPass();
    
    fireEvent.press(getByText("Back to Login"));
    
    expect(mockSetScreen).toHaveBeenCalledWith("login");
  });

  it("should show loading indicator during password reset request", async () => {
    mockResetPassword.mockImplementationOnce(
      () => new Promise(resolve => setTimeout(() => resolve({ error: null }), 100)
    ));

    const { getByPlaceholderText, getByTestId } = renderForgetPass();

    fireEvent.changeText(
      getByPlaceholderText("Enter your email"),
      "test@example.com"
    );
    fireEvent.press(getByTestId("reset-button"));

    expect(getByTestId("loading-indicator")).toBeTruthy();

    await waitFor(() => {
      expect(getByTestId("loading-indicator")).toBeTruthy();
    });
  });
});