import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { usePerson } from "./usePerson";

vi.mock("@/features/movie/api/personApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { personApi: apiProxy("personApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("usePerson", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAll", [{}], "personApi.admin.getAll"],
    ["create", [{}], "personApi.admin.create"],
    ["update", [1, {}], "personApi.admin.update"],
    ["remove", [1], "personApi.admin.delete"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => usePerson());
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
