import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./LoginForm";

const actions = vi.hoisted(() => ({
  login: vi.fn(),
  loginWithGoogle: vi.fn(),
  error: null as Error | null,
}));

vi.mock("@/features/auth/hooks/useAuthActions", () => ({
  useAuthActions: () => ({
    loading: false,
    error: actions.error,
    login: actions.login,
    loginWithGoogle: actions.loginWithGoogle,
  }),
}));

const renderForm = (url = "/login") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <LoginForm />
    </MemoryRouter>,
  );

describe("LoginForm", () => {
  beforeEach(() => {
    actions.login.mockReset().mockResolvedValue(undefined);
    actions.loginWithGoogle.mockReset();
    actions.error = null;
  });

  it("asks for both fields before submitting", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(actions.login).not.toHaveBeenCalled();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("submits the entered credentials", async () => {
    renderForm();

    await userEvent.type(screen.getByLabelText("Email"), "user@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(actions.login).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "secret123",
    });
  });

  it("starts the Google flow", async () => {
    renderForm();

    await userEvent.click(
      screen.getByRole("button", { name: /Continue with Google/ }),
    );

    expect(actions.loginWithGoogle).toHaveBeenCalled();
  });

  it("explains why the user was sent back", () => {
    renderForm("/login?error=oauth2_failed");

    expect(screen.getByText(/Google sign-in failed/)).toBeInTheDocument();
  });

  it("shows the server error", () => {
    actions.error = new Error("Invalid email or password");
    renderForm();

    expect(screen.getByText("Invalid email or password")).toBeInTheDocument();
  });
});
