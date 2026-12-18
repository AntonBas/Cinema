import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { usePayment } from "./usePayment";

vi.mock("@/features/payment/api/paymentApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { paymentApi: apiProxy("paymentApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("usePayment", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["create", [{}], "paymentApi.create"],
    ["getById", [1, {}], "paymentApi.getById"],
    ["getLiqPayData", [1], "paymentApi.getLiqPayData"],
    ["retry", [1], "paymentApi.retry"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => usePayment());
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
