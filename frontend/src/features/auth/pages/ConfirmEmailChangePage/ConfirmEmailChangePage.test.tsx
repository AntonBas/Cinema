import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/api/authApi";
import { ApiErrorException } from "@/utils/apiErrorHandler";
import { ConfirmEmailChangePage } from "./ConfirmEmailChangePage";

const auth = vi.hoisted(() => ({
  isAuthenticated: true,
  refreshUser: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => auth,
}));
vi.mock("@/features/auth/api/authApi", () => ({
  authApi: { confirmEmailChange: vi.fn() },
}));
vi.mock("@/features/auth/components/AuthPageLayout/AuthPageLayout", () => ({
  AuthPageLayout: ({ children }: { children: React.ReactNode }) => children,
}));

const confirm = vi.mocked(authApi.confirmEmailChange);

const Where = () => {
  const location = useLocation();
  return (
    <p>
      at {location.pathname}
      {location.search}
    </p>
  );
};

const renderPage = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/confirm/:token" element={<ConfirmEmailChangePage />} />
        <Route path="/confirm" element={<ConfirmEmailChangePage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );

describe("ConfirmEmailChangePage", () => {
  beforeEach(() => {
    confirm.mockReset().mockResolvedValue({} as never);
    auth.refreshUser.mockReset().mockResolvedValue(undefined);
    auth.isAuthenticated = true;
  });

  it("rejects a missing token without calling the server", async () => {
    renderPage("/confirm");

    expect(await screen.findByText("Confirmation Failed")).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("confirms the change and sends a signed-in user to the account", async () => {
    renderPage("/confirm/abc");

    expect(await screen.findByText("Email Changed!")).toBeInTheDocument();
    expect(auth.refreshUser).toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Go to Account" }),
    );

    expect(screen.getByText("at /account")).toBeInTheDocument();
  });

  it("asks a guest to sign in with the new email", async () => {
    auth.isAuthenticated = false;
    renderPage("/confirm/abc");

    expect(
      await screen.findByText(/Sign in with your new email/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Go to Login" }));

    expect(
      screen.getByText("at /login?reason=email-changed"),
    ).toBeInTheDocument();
  });

  it("treats an already confirmed change as success", async () => {
    confirm.mockRejectedValue(
      new ApiErrorException({
        message: "done",
        status: "CONFLICT",
        statusCode: 409,
        timestamp: "now",
      }),
    );
    renderPage("/confirm/abc");

    expect(await screen.findByText("Already Confirmed")).toBeInTheDocument();
  });

  it("shows why the confirmation failed", async () => {
    confirm.mockRejectedValue(new Error("Token expired"));
    renderPage("/confirm/abc");

    expect(await screen.findByText("Token expired")).toBeInTheDocument();
  });
});
