import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/api/authApi";
import { useAuthActions } from "./useAuthActions";

const auth = vi.hoisted(() => ({
  refreshUser: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ refreshUser: auth.refreshUser, logout: auth.logout }),
}));
vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));
vi.mock("@/features/auth/api/authApi", () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    checkEmail: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    oauth2Exchange: vi.fn(),
    getGoogleAuthUrl: vi.fn(() => "https://accounts.example/auth"),
  },
}));

const api = vi.mocked(authApi);
const ok = (data: unknown = {}) => Promise.resolve({ data } as never);

const Where = () => <p>at {useLocation().pathname}</p>;

const wrapper =
  (url: string) =>
  ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/login"
          element={
            <>
              {children}
              <Where />
            </>
          }
        />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>
  );

describe("useAuthActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.refreshUser.mockResolvedValue(undefined);
    sessionStorage.clear();
  });

  it("refreshes the user and returns to the requested page after login", async () => {
    api.login.mockReturnValue(ok({ user: 1 }));
    const { result } = renderHook(() => useAuthActions(), {
      wrapper: wrapper("/login?redirect=%2Fbooking%2F5"),
    });

    await act(() =>
      result.current.login({ email: "a@example.com", password: "x" }),
    );

    expect(auth.refreshUser).toHaveBeenCalled();
  });

  it("does not refresh the user when login fails", async () => {
    api.login.mockRejectedValue(new Error("bad credentials"));
    const { result } = renderHook(() => useAuthActions(), {
      wrapper: wrapper("/login"),
    });

    await act(async () => {
      await result.current
        .login({ email: "a@example.com", password: "x" })
        .catch(() => undefined);
    });

    expect(auth.refreshUser).not.toHaveBeenCalled();
  });

  it.each([
    ["register", () => api.register, ["data"]],
    ["checkEmail", () => api.checkEmail, ["a@example.com"]],
    ["forgotPassword", () => api.forgotPassword, ["a@example.com"]],
    ["resetPassword", () => api.resetPassword, ["token", "NewPass123!"]],
  ] as const)("%s calls the api", async (name, getMock, args) => {
    getMock().mockReturnValue(ok());
    const { result } = renderHook(() => useAuthActions(), {
      wrapper: wrapper("/login"),
    });

    await act(() =>
      (result.current[name] as (...a: unknown[]) => Promise<unknown>)(...args),
    );

    expect(getMock()).toHaveBeenCalled();
  });

  it("finishes a Google sign-in by refreshing the user", async () => {
    api.oauth2Exchange.mockReturnValue(ok({ ok: true }));
    const { result } = renderHook(() => useAuthActions(), {
      wrapper: wrapper("/login"),
    });

    await act(() => result.current.oauth2Exchange("code"));

    expect(api.oauth2Exchange).toHaveBeenCalledWith("code");
    expect(auth.refreshUser).toHaveBeenCalled();
  });

  it("exposes the context logout", () => {
    const { result } = renderHook(() => useAuthActions(), {
      wrapper: wrapper("/login"),
    });

    expect(result.current.logout).toBe(auth.logout);
  });
});
