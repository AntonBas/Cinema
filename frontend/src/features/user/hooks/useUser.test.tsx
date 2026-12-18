import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useUser } from "./useUser";

vi.mock("@/features/user/api/userApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { userApi: apiProxy("userApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useUser", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getProfile", [], "userApi.public.getProfile"],
    ["updateProfile", [{}], "userApi.public.updateProfile"],
    ["updatePassword", [{}], "userApi.public.updatePassword"],
    ["requestEmailChange", ["x", "x"], "userApi.public.requestEmailChange"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useUser());
    let value: unknown;

    await act(async () => {
      value = await (result.current as unknown as Record<string, Action>)[
        action
      ](...args);
    });

    expect(apiCalls.mock.calls[0][0]).toBe(apiName);
    expect(value).toBe(`result:${apiName}`);
  });
});
