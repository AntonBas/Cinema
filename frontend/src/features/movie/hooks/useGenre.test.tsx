import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useGenre } from "./useGenre";

vi.mock("@/features/movie/api/genreApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { genreApi: apiProxy("genreApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useGenre", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAll", [{}], "genreApi.admin.getAll"],
    ["getAllOptions", [], "genreApi.admin.getAllOptions"],
    ["create", [{}], "genreApi.admin.create"],
    ["update", [1, {}], "genreApi.admin.update"],
    ["remove", [1], "genreApi.admin.delete"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useGenre());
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
