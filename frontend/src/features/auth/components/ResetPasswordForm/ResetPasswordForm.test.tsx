import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/api/authApi";
import { ResetPasswordForm } from "./ResetPasswordForm";

const actions = vi.hoisted(() => ({ resetPassword: vi.fn() }));

vi.mock("@/features/auth/api/authApi", () => ({
  authApi: { validateResetToken: vi.fn() },
}));
vi.mock("@/features/auth/hooks/useAuthActions", () => ({
  useAuthActions: () => ({
    loading: false,
    error: null,
    resetPassword: actions.resetPassword,
  }),
}));

const validate = vi.mocked(authApi.validateResetToken);

const renderForm = () =>
  render(
    <MemoryRouter initialEntries={["/reset/tok"]}>
      <Routes>
        <Route path="/reset/:token" element={<ResetPasswordForm />} />
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/forgot-password" element={<p>forgot page</p>} />
      </Routes>
    </MemoryRouter>,
  );

const fill = async (password: string, confirm: string) => {
  await userEvent.type(screen.getByPlaceholderText("New password"), password);
  await userEvent.type(
    screen.getByPlaceholderText("Confirm new password"),
    confirm,
  );
};

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    validate.mockReset().mockResolvedValue({} as never);
    actions.resetPassword.mockReset().mockResolvedValue(undefined);
  });

  it("offers a new link when the token is not valid", async () => {
    validate.mockRejectedValue(new Error("nope"));
    renderForm();

    expect(await screen.findByText("Reset Link Not Valid")).toBeInTheDocument();
    expect(screen.getByText(/invalid or has expired/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Request New Link" }),
    ).toBeInTheDocument();
  });

  it("rejects a mismatching confirmation", async () => {
    renderForm();
    await screen.findByText("Create New Password");
    await fill("NewPass123!", "Other123!");

    await userEvent.click(
      screen.getByRole("button", { name: "Reset Password" }),
    );

    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(actions.resetPassword).not.toHaveBeenCalled();
  });

  it("resets the password and continues to login", async () => {
    renderForm();
    await screen.findByText("Create New Password");
    await fill("NewPass123!", "NewPass123!");

    await userEvent.click(
      screen.getByRole("button", { name: "Reset Password" }),
    );

    expect(actions.resetPassword).toHaveBeenCalledWith("tok", "NewPass123!");
    await userEvent.click(
      await screen.findByRole("button", { name: "Continue to Login" }),
    );
    expect(screen.getByText("login page")).toBeInTheDocument();
  });
});
