import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useRefund } from "./useRefund";

vi.mock("@/features/refund/api/refundApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { refundApi: apiProxy("refundApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useRefund", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["create", [{}], "refundApi.create"],
    ["getPolicy", [], "refundApi.getPolicy"],
    ["getPreview", [{}], "refundApi.preview"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useRefund());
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
