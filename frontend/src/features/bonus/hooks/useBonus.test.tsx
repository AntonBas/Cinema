import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useBonus } from "./useBonus";

vi.mock("@/features/bonus/api/bonusApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { bonusApi: apiProxy("bonusApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useBonus", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getBalance", [{}], "bonusApi.public.getBalance"],
    ["getTransactions", [{}], "bonusApi.public.getTransactions"],
    ["getRules", [], "bonusApi.admin.getRules"],
    ["updateRule", ["x", {}], "bonusApi.admin.updateRule"],
    ["resetRule", ["x"], "bonusApi.admin.resetRule"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useBonus());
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
