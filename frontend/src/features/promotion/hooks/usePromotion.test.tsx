import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { usePromotion } from "./usePromotion";

vi.mock("@/features/promotion/api/promotionApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { promotionApi: apiProxy("promotionApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("usePromotion", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAvailable", [], "promotionApi.public.getAvailable"],
    ["getClaimed", [], "promotionApi.public.getClaimed"],
    ["claim", [{}], "promotionApi.public.claim"],
    ["getAdminById", [1], "promotionApi.admin.getById"],
    ["getAdminPromotions", [{}], "promotionApi.admin.getAll"],
    ["create", [{}], "promotionApi.admin.create"],
    ["update", [1, {}], "promotionApi.admin.update"],
    ["remove", [1], "promotionApi.admin.delete"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => usePromotion());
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
