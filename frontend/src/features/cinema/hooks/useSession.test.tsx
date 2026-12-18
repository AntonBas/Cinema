import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useSession } from "./useSession";

vi.mock("@/features/cinema/api/sessionApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { sessionApi: apiProxy("sessionApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useSession", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAdminSessions", [{}], "sessionApi.admin.getAll"],
    ["getSchedule", [{}], "sessionApi.public.getSchedule"],
    ["getScheduleDates", [1], "sessionApi.public.getScheduleDates"],
    ["getAdminById", [1], "sessionApi.admin.getById"],
    ["create", [{}], "sessionApi.admin.create"],
    ["update", [1, {}], "sessionApi.admin.update"],
    ["cancel", [1], "sessionApi.admin.cancel"],
    ["reactivate", [1], "sessionApi.admin.reactivate"],
    ["remove", [1], "sessionApi.admin.delete"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useSession());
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
