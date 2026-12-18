import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/api/authApi";
import { ApiErrorException } from "@/utils/apiErrorHandler";
import { EmailVerificationPage } from "./EmailVerificationPage";

vi.mock("@/features/auth/api/authApi", () => ({
  authApi: { verifyEmail: vi.fn() },
}));
vi.mock("@/features/auth/hooks/useResendVerification", () => ({
  useResendVerification: () => ({
    resend: vi.fn(),
    cooldown: 0,
    sending: false,
    message: null,
    messageType: null,
  }),
}));
vi.mock("@/features/auth/components/AuthPageLayout/AuthPageLayout", () => ({
  AuthPageLayout: ({ children }: { children: React.ReactNode }) => children,
}));

const verifyEmail = vi.mocked(authApi.verifyEmail);

const Login = () => {
  const location = useLocation();
  return <p>login {JSON.stringify(location.state)}</p>;
};

const renderPage = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/verify/:token" element={<EmailVerificationPage />} />
        <Route path="/verify" element={<EmailVerificationPage />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </MemoryRouter>,
  );

describe("EmailVerificationPage", () => {
  beforeEach(() => {
    verifyEmail.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports a missing token", async () => {
    renderPage("/verify");

    expect(await screen.findByText("Verification Failed")).toBeInTheDocument();
    expect(verifyEmail).not.toHaveBeenCalled();
  });

  it("confirms the email and offers to log in", async () => {
    verifyEmail.mockResolvedValue({
      data: { email: "a@example.com" },
    } as never);
    renderPage("/verify/abc");

    expect(
      await screen.findByText("Email Verified Successfully!"),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Go to Login Now" }),
    );

    expect(screen.getByText(/a@example.com/)).toBeInTheDocument();
  });

  it("treats an already confirmed email as success", async () => {
    verifyEmail.mockRejectedValue(
      new ApiErrorException({
        message: "done",
        status: "CONFLICT",
        statusCode: 409,
        timestamp: "now",
      }),
    );
    renderPage("/verify/abc");

    expect(
      await screen.findByText("Email Already Verified"),
    ).toBeInTheDocument();
  });

  it("shows the server message when the token is bad", async () => {
    verifyEmail.mockRejectedValue(new Error("Token expired"));
    renderPage("/verify/abc");

    expect(await screen.findByText("Token expired")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Resend verification email" }),
    ).toBeDisabled();
  });

  it("goes to login by itself after five seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    verifyEmail.mockResolvedValue({
      data: { email: "a@example.com" },
    } as never);
    renderPage("/verify/abc");
    await screen.findByText("Email Verified Successfully!");

    await act(() => vi.advanceTimersByTimeAsync(5100));

    expect(screen.getByText(/login/)).toBeInTheDocument();
  });
});
