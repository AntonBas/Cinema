import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useBooking } from "./useBooking";

vi.mock("@/features/booking/api/bookingApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { bookingApi: apiProxy("bookingApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useBooking", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["create", [{}], "bookingApi.create"],
    ["getById", [1], "bookingApi.getById"],
    ["cancel", [1], "bookingApi.cancel"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useBooking());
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
