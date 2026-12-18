import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/api/authApi";
import { ApiErrorException } from "@/utils/apiErrorHandler";
import { useResendVerification } from "./useResendVerification";

vi.mock("@/features/auth/api/authApi", () => ({
  authApi: {
    resendVerification: vi.fn(),
    getResendVerificationStatus: vi.fn(),
  },
}));

const resendVerification = vi.mocked(authApi.resendVerification);
const getStatus = vi.mocked(authApi.getResendVerificationStatus);

const tooMany = () =>
  new ApiErrorException({
    message: "Wait a bit",
    status: "TOO_MANY_REQUESTS",
    statusCode: 429,
    timestamp: "now",
  });

describe("useResendVerification", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    resendVerification.mockReset();
    getStatus.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends the email and starts the cooldown", async () => {
    resendVerification.mockResolvedValue({
      data: { cooldownSeconds: 30 },
    } as never);
    const { result } = renderHook(() => useResendVerification());

    await act(() => result.current.resend("a@example.com"));

    expect(result.current.message).toMatch(/Verification email sent/);
    expect(result.current.messageType).toBe("success");
    expect(result.current.cooldown).toBe(30);
  });

  it("counts the cooldown down", async () => {
    resendVerification.mockResolvedValue({
      data: { cooldownSeconds: 3 },
    } as never);
    const { result } = renderHook(() => useResendVerification());
    await act(() => result.current.resend("a@example.com"));

    await act(() => vi.advanceTimersByTimeAsync(2100));

    expect(result.current.cooldown).toBe(1);
  });

  it("ignores a request during the cooldown or without an email", async () => {
    const { result } = renderHook(() => useResendVerification(10));

    await act(() => result.current.resend("a@example.com"));
    await act(() => result.current.resend(""));

    expect(resendVerification).not.toHaveBeenCalled();
  });

  it("takes the cooldown from the server after a rate limit", async () => {
    resendVerification.mockRejectedValue(tooMany());
    getStatus.mockResolvedValue({ data: { cooldownSeconds: 45 } } as never);
    const { result } = renderHook(() => useResendVerification());

    await act(() => result.current.resend("a@example.com"));

    expect(result.current.messageType).toBe("error");
    expect(result.current.message).toBe("Wait a bit");
    expect(result.current.cooldown).toBe(45);
  });

  it("falls back to a minute when the status is unavailable", async () => {
    resendVerification.mockRejectedValue(tooMany());
    getStatus.mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useResendVerification());

    await act(() => result.current.resend("a@example.com"));

    expect(result.current.cooldown).toBe(60);
  });

  it("shows other failures", async () => {
    resendVerification.mockRejectedValue(new Error("Mail server down"));
    const { result } = renderHook(() => useResendVerification());

    await act(() => result.current.resend("a@example.com"));

    expect(result.current.message).toBe("Mail server down");
    expect(result.current.cooldown).toBe(0);
  });

  it("syncs the cooldown from the server", async () => {
    getStatus.mockResolvedValue({ data: { cooldownSeconds: 20 } } as never);
    const { result } = renderHook(() => useResendVerification());

    await act(() => result.current.syncStatus("a@example.com"));

    expect(result.current.cooldown).toBe(20);
  });
});
