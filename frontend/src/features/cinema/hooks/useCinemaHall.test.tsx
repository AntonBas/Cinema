import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useCinemaHall } from "./useCinemaHall";

vi.mock("@/features/cinema/api/cinemaHallApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { cinemaHallApi: apiProxy("cinemaHallApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useCinemaHall", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAll", [], "cinemaHallApi.admin.getAll"],
    ["getById", [1], "cinemaHallApi.admin.getById"],
    ["getLayout", [1], "cinemaHallApi.admin.getLayout"],
    ["updateLayout", [1, {}], "cinemaHallApi.admin.updateLayout"],
    ["create", [{}], "cinemaHallApi.admin.create"],
    ["update", [1, {}], "cinemaHallApi.admin.update"],
    ["remove", [1], "cinemaHallApi.admin.delete"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useCinemaHall());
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
