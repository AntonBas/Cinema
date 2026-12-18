import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useMovie } from "./useMovie";

vi.mock("@/features/movie/api/movieApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { movieApi: apiProxy("movieApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useMovie", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getAdminMovies", [{}], "movieApi.admin.getAll"],
    ["getCurrentMoviesForHome", [], "movieApi.public.getCurrentMoviesForHome"],
    [
      "getUpcomingMoviesForHome",
      [],
      "movieApi.public.getUpcomingMoviesForHome",
    ],
    ["getLeavingSoonForHome", [], "movieApi.public.getLeavingSoonForHome"],
    ["getCurrentlyShowing", [{}], "movieApi.public.getCurrentlyShowing"],
    ["getUpcoming", [{}], "movieApi.public.getUpcoming"],
    ["getBySlug", ["x"], "movieApi.public.getBySlug"],
    ["getAdminById", [1], "movieApi.admin.getById"],
    ["search", ["x", "x"], "movieApi.public.search"],
    ["create", [{}], "movieApi.admin.create"],
    ["update", [1, {}], "movieApi.admin.update"],
    ["remove", [1], "movieApi.admin.delete"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useMovie());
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
