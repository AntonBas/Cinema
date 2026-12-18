import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useTicketType } from "./useTicketType";

vi.mock("@/features/ticket/api/ticketTypeApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { ticketTypeApi: apiProxy("ticketTypeApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useTicketType", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAll", [{}], "ticketTypeApi.admin.getAll"],
    ["create", [{}], "ticketTypeApi.admin.create"],
    ["update", [1, {}], "ticketTypeApi.admin.update"],
    ["remove", [1], "ticketTypeApi.admin.delete"],
    ["toggleActive", [1], "ticketTypeApi.admin.toggleActive"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useTicketType());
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
