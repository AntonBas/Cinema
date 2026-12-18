import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useAdminUsers } from "./useAdminUsers";

vi.mock("@/features/user/api/userApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { userApi: apiProxy("userApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useAdminUsers", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAll", [{}], "userApi.admin.getAll"],
    ["updateRole", [1, "x", "x"], "userApi.admin.updateRole"],
    ["updateStatus", [1, "x", "x"], "userApi.admin.updateStatus"],
    [
      "updateBirthDateVerification",
      [1, "x", "x"],
      "userApi.admin.updateBirthDateVerification",
    ],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useAdminUsers());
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
