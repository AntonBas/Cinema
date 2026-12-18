import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useTicket } from "./useTicket";

vi.mock("@/features/ticket/api/ticketApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { ticketApi: apiProxy("ticketApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useTicket", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getMine", [{}], "ticketApi.public.getMine"],
    ["getByCode", ["x"], "ticketApi.public.getByCode"],
    ["getQRCode", ["x"], "ticketApi.public.getQRCode"],
    ["getAdminByCode", ["x"], "ticketApi.admin.getByCode"],
    ["validate", ["x"], "ticketApi.admin.validate"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useTicket());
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
